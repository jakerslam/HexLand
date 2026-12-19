#include "HexLandRuntimeWorld.h"
#include "HexLandExplorer.h"
#include "UnrealClient.h"
#include "TimerManager.h"
#include "Misc/Paths.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "HAL/PlatformMisc.h"
#include "Materials/MaterialInterface.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Interfaces/IHttpResponse.h"
#include "HttpModule.h"
#include "ProceduralMeshComponent.h"
#include "KismetProceduralMeshLibrary.h"
#include "Components/BoxComponent.h"
#include "Components/HierarchicalInstancedStaticMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMeshActor.h"
#include "Engine/StaticMesh.h"
#include "Engine/DirectionalLight.h"
#include "Engine/SkyLight.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Engine/ExponentialHeightFog.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"

namespace {
FVector Point(const TArray<TSharedPtr<FJsonValue>>& V)
{
    return FVector(V[0]->AsNumber()*1000, -V[1]->AsNumber()*1000, V[2]->AsNumber()*1000);
}
FVector PointObject(const TSharedPtr<FJsonObject>& O)
{
    return FVector(O->GetNumberField(TEXT("x"))*1000, -O->GetNumberField(TEXT("y"))*1000, O->GetNumberField(TEXT("z"))*1000);
}
}
AHexLandRuntimeWorld::AHexLandRuntimeWorld()
{
    Floor=CreateDefaultSubobject<UBoxComponent>(TEXT("Temporary floor"));
    SetRootComponent(Floor);
    Floor->SetBoxExtent(FVector(20000,20000,25));
    Floor->SetRelativeLocation(FVector(0,0,-30));
    Floor->SetVisibility(false);
}
void AHexLandRuntimeWorld::BeginPlay()
{
    Super::BeginPlay();
    auto* Sun=GetWorld()->SpawnActor<ADirectionalLight>(FVector(0,0,10000),FRotator(-45,-35,0));
    if(Sun)
    {
        Sun->GetLightComponent()->SetIntensity(10);
        if(auto* Light=Cast<UDirectionalLightComponent>(Sun->GetLightComponent())) Light->SetAtmosphereSunLight(true);
    }
    GetWorld()->SpawnActor<ASkyAtmosphere>();
    if(auto* Sky=GetWorld()->SpawnActor<ASkyLight>())
    {
        Sky->GetLightComponent()->SetIntensity(1);
        Sky->GetLightComponent()->SetRealTimeCaptureEnabled(true);
    }
    if(auto* Fog=GetWorld()->SpawnActor<AExponentialHeightFog>())
        Fog->GetComponent()->SetFogDensity(0.002f);
    if(auto* Ocean=GetWorld()->SpawnActor<AStaticMeshActor>(FVector(0,0,-185),FRotator::ZeroRotator))
    {
        Ocean->GetStaticMeshComponent()->SetMobility(EComponentMobility::Movable);
        Ocean->GetStaticMeshComponent()->SetStaticMesh(LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Plane")));
        Ocean->SetActorScale3D(FVector(2000,2000,1));
        UMaterialInterface* Mat=nullptr;
        FString GeographyName;
        if(FParse::Value(FCommandLine::Get(),TEXT("HexGeography="),GeographyName))
            Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Ground/M_water"));
        if(!Mat) Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Surfaces/M_ocean"));
        if(Mat) Ocean->GetStaticMeshComponent()->SetMaterial(0,Mat);
        Ocean->SetActorEnableCollision(false);
    }
    auto Body=MakeShared<FJsonObject>();
    int32 Seed=42851, Radius=3;
    FParse::Value(FCommandLine::Get(), TEXT("HexSeed="), Seed);
    FParse::Value(FCommandLine::Get(), TEXT("HexRadius="), Radius);
    Body->SetNumberField(TEXT("seed"),Seed);
    Body->SetNumberField(TEXT("radius"),Radius);
    Body->SetBoolField(TEXT("terrain"),true);
    Body->SetBoolField(TEXT("spherical"),FParse::Param(FCommandLine::Get(),TEXT("HexSphere")));
    FString Geography;
    if (FParse::Value(FCommandLine::Get(), TEXT("HexGeography="), Geography))
        Body->SetStringField(TEXT("geographyPreset"), Geography);
    Request(TEXT("/session"),Body,true);
}
void AHexLandRuntimeWorld::Request(const FString& Route,const TSharedPtr<FJsonObject>& Body,bool bWorld)
{
    if(bBusy) return;
    bBusy=true;
    FString Json;
    FJsonSerializer::Serialize(Body.ToSharedRef(),TJsonWriterFactory<>::Create(&Json));
    auto Http=FHttpModule::Get().CreateRequest();
    int32 BridgePort=47933;
    FParse::Value(FCommandLine::Get(),TEXT("HexBridgePort="),BridgePort);
    Http->SetURL(FString::Printf(TEXT("http://127.0.0.1:%d"),BridgePort)+Route);
    Http->SetVerb(TEXT("POST"));
    Http->SetHeader(TEXT("Content-Type"),TEXT("application/json"));
    Http->SetContentAsString(Json);
    Http->SetTimeout(30);
    Http->OnProcessRequestComplete().BindWeakLambda(this,[this,bWorld](FHttpRequestPtr R,FHttpResponsePtr S,bool Ok){Receive(R,S,Ok,bWorld);});
    if(!Http->ProcessRequest()) bBusy=false;
}
void AHexLandRuntimeWorld::Receive(FHttpRequestPtr Request,FHttpResponsePtr Response,bool bSuccess,bool bWorld)
{
    bBusy=false;
    TSharedPtr<FJsonObject> Data;
    if(!bSuccess||!Response.IsValid()||Response->GetResponseCode()!=200||
       !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Response->GetContentAsString()),Data)||!Data.IsValid())
    {
        UE_LOG(LogTemp,Warning,TEXT("HexLand bridge request failed. Start run-bridge.sh on loopback."));
        return;
    }
    if(bWorld)
    {
        FString Schema;
        if(!Data->TryGetStringField(TEXT("schema"),Schema)||Schema!=TEXT("hexland-runtime-v1"))
        {
            UE_LOG(LogTemp,Error,TEXT("Unsupported HexLand runtime contract"));
            return;
        }
        Session=Data->GetStringField(TEXT("id"));
        GenerateTerrain(Data);
    }
    Reconcile(Data);
    UE_LOG(LogTemp,Display,TEXT("HexLand runtime reconciled %d legal targets"),Targets.Num());
    if(FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeTest"))) AdvanceTest();
    if(bWorld&&FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeCapture")))
    {
        const bool Ground=FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeGround"));
        TWeakObjectPtr<AHexLandRuntimeWorld> Weak(this);
        FTimerHandle Handle;
        GetWorldTimerManager().SetTimer(Handle,FTimerDelegate::CreateLambda([Weak,Ground]()
        {
            if(!Weak.IsValid()) return;
            if(Ground)
                if(auto* Pawn=Cast<AHexLandExplorer>(UGameplayStatics::GetPlayerPawn(Weak->GetWorld(),0)))
                {
                    AActor* Landmark=nullptr;
                    double Best=MAX_dbl;
                    for(const auto& Entry:Weak->Construction)
                        if(Entry.Key.StartsWith(TEXT("structure:")) && Entry.Value)
                        {
                            const double D=FVector::Dist2D(Entry.Value->GetActorLocation(),FVector::ZeroVector);
                            if(D<Best){Best=D;Landmark=Entry.Value;}
                        }
                    Pawn->CycleView();Pawn->CycleView();
                    if(Landmark)
                    {
                        FVector Target=Landmark->GetActorLocation();
                        FVector Spot=Target+FVector(-1800,-1200,120);
                        double BestScore=-MAX_dbl;
                        FCollisionQueryParams Params;
                        Params.AddIgnoredActor(Pawn);
                        for(int32 I=0;I<16;I++)
                        {
                            const double Angle=I*2*PI/16;
                            FVector Candidate=Target+FVector(1800*FMath::Cos(Angle),1800*FMath::Sin(Angle),0);
                            TArray<FHitResult> GroundHits;
                            Weak->GetWorld()->LineTraceMultiByChannel(GroundHits,Candidate+FVector(0,0,6000),Candidate-FVector(0,0,6000),ECC_Visibility,Params);
                            bool Found=false;
                            for(const auto& Hit:GroundHits)
                                if(Cast<UProceduralMeshComponent>(Hit.GetComponent()))
                                {Candidate.Z=Hit.ImpactPoint.Z+115;Found=true;break;}
                            if(!Found) continue;
                            TArray<FHitResult> Sight;
                            Weak->GetWorld()->LineTraceMultiByChannel(Sight,Candidate+FVector(0,0,64),Target+FVector(0,0,300),ECC_Visibility,Params);
                            bool Blocked=false;
                            for(const auto& Hit:Sight)
                                if(Cast<UProceduralMeshComponent>(Hit.GetComponent())) {Blocked=true;break;}
                            const double Score=(Blocked?-100000.0:0.0)-FMath::Abs(Candidate.Z-Target.Z-115);
                            if(Score>BestScore){BestScore=Score;Spot=Candidate;}
                        }
                        Pawn->SetActorLocation(Spot,false,nullptr,ETeleportType::TeleportPhysics);
                        if(Pawn->GetController())
                        {
                            FRotator Aim=(Target+FVector(0,0,220)-Spot-FVector(0,0,64)).Rotation();
                            Pawn->GetController()->SetControlRotation(Aim);
                        }
                    }
                }
            FTimerHandle Capture;
            Weak->GetWorldTimerManager().SetTimer(Capture,FTimerDelegate::CreateLambda([Weak,Ground]()
            {
                if(!Weak.IsValid()) return;
                const FString Name=FPaths::ProjectSavedDir()/ (Ground?TEXT("HexRuntimeGround.png"):TEXT("HexRuntimeStrategic.png"));
                FScreenshotRequest::RequestScreenshot(Name,false,false);
            }),2,false);
        }),2,false);
    }
}
void AHexLandRuntimeWorld::GenerateTerrain(const TSharedPtr<FJsonObject>& Data)
{
    const TArray<TSharedPtr<FJsonValue>>* Tiles;
    if(!Data->TryGetArrayField(TEXT("terrain"),Tiles)) return;
    for(const auto& Value:*Tiles)
    {
        auto Tile=Value->AsObject();
        TArray<FVector> Vertices,Normals;
        TArray<int32> Triangles;
        TArray<FVector2D> UV;
        for(const auto& V:Tile->GetArrayField(TEXT("vertices")))
        {
            FVector P=Point(V->AsArray());
            Vertices.Add(P);
            UV.Add(FVector2D(P.X/1000,P.Y/1000));
        }
        for(const auto& T:Tile->GetArrayField(TEXT("triangles")))
        {
            const auto& A=T->AsArray();
            // Reflection into Unreal coordinates reverses the source winding.
            Triangles.Add(A[0]->AsNumber());
            Triangles.Add(A[1]->AsNumber());
            Triangles.Add(A[2]->AsNumber());
        }
        TArray<FProcMeshTangent> Tangents;
        UKismetProceduralMeshLibrary::CalculateTangentsForMesh(Vertices,Triangles,UV,Normals,Tangents);
        AActor* Actor=GetWorld()->SpawnActor<AActor>();
        if(!Actor) continue;
        auto* Mesh=NewObject<UProceduralMeshComponent>(Actor);
        Actor->SetRootComponent(Mesh);
        Actor->AddInstanceComponent(Mesh);
        Mesh->RegisterComponent();
        Mesh->SetCollisionProfileName(TEXT("BlockAll"));
        const TArray<TSharedPtr<FJsonValue>>* Pigments=nullptr;
        TArray<FLinearColor> Colors;
        if(Tile->TryGetArrayField(TEXT("pigments"),Pigments)&&Pigments->Num()==Vertices.Num())
        {
            for(const auto& Color:*Pigments)
            {
                const auto& C=Color->AsArray();
                Colors.Add(FLinearColor(C[0]->AsNumber(),C[1]->AsNumber(),C[2]->AsNumber(),1));
            }
        }
        Mesh->CreateMeshSection_LinearColor(0,Vertices,Triangles,Normals,UV,Colors,Tangents,true,false);
        FString Biome=Tile->GetStringField(TEXT("biome"));
        UMaterialInterface* Mat=nullptr;
        if(Colors.Num()) Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Ground/M_layered"));
        if(!Mat) Mat=LoadObject<UMaterialInterface>(nullptr,*(TEXT("/Game/Generated/Ground/M_")+Biome));
        if(!Mat) Mat=LoadObject<UMaterialInterface>(nullptr,*(TEXT("/Game/Generated/Surfaces/M_")+Biome));
        if(Mat) Mesh->SetMaterial(0,Mat);
        Managed.Add(Actor);
    }
    const TArray<TSharedPtr<FJsonValue>>* Rivers;
    if(Data->TryGetArrayField(TEXT("rivers"),Rivers))
    {
        for(const auto& Value:*Rivers)
        {
            auto River=Value->AsObject();
            TArray<FVector> Vertices,Normals;
            TArray<FVector2D> UV;
            TArray<FProcMeshTangent> Tangents;
            for(const auto& V:River->GetArrayField(TEXT("vertices")))
            {
                FVector P=Point(V->AsArray());Vertices.Add(P);UV.Add(FVector2D(P.X/1000,P.Y/1000));
            }
            auto Indices=[&](const FString& Name)
            {
                TArray<int32> Out;
                for(const auto& V:River->GetArrayField(Name))
                    for(const auto& I:V->AsArray()) Out.Add(I->AsNumber());
                return Out;
            };
            auto Water=Indices(TEXT("water")),Banks=Indices(TEXT("banks"));
            UKismetProceduralMeshLibrary::CalculateTangentsForMesh(Vertices,Water,UV,Normals,Tangents);
            auto* Actor=GetWorld()->SpawnActor<AActor>();
            if(!Actor) continue;
            auto* Mesh=NewObject<UProceduralMeshComponent>(Actor);
            Actor->SetRootComponent(Mesh);Actor->AddInstanceComponent(Mesh);Mesh->RegisterComponent();
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Mesh->CreateMeshSection(0,Vertices,Water,Normals,UV,TArray<FColor>(),Tangents,false);
            Mesh->CreateMeshSection(1,Vertices,Banks,Normals,UV,TArray<FColor>(),Tangents,false);
            if(auto* Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Surfaces/M_river"))) Mesh->SetMaterial(0,Mat);
            if(auto* Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Ground/M_clay"))) Mesh->SetMaterial(1,Mat);
            Managed.Add(Actor);
        }
    }
    const TArray<TSharedPtr<FJsonValue>>* Trees;
    if(Data->TryGetArrayField(TEXT("vegetation"),Trees))
    {
        for(const FString Species:{FString(TEXT("oak")),FString(TEXT("pine")),FString(TEXT("birch"))})
        {
            auto* Asset=LoadObject<UStaticMesh>(nullptr,*(TEXT("/Game/Generated/Woodland/")+Species));
            if(!Asset) continue;
            auto* Component=NewObject<UHierarchicalInstancedStaticMeshComponent>(this);
            AddInstanceComponent(Component);
            Component->SetupAttachment(RootComponent);
            Component->RegisterComponent();
            Component->SetStaticMesh(Asset);
            if(auto* Wood=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Ground/M_bark")))
                Component->SetMaterial(0,Wood);
            if(auto* Leaf=LoadObject<UMaterialInterface>(nullptr,Species==TEXT("pine")?TEXT("/Game/Generated/Ground/M_pine"):TEXT("/Game/Generated/Ground/M_leaves")))
                Component->SetMaterial(1,Leaf);
            const double Height=FMath::Max(1.0,2.0*Asset->GetBounds().BoxExtent.Z);
            for(const auto& V:*Trees)
            {
                auto O=V->AsObject();
                if(O->GetStringField(TEXT("species"))!=Species) continue;
                const float Scale=O->GetNumberField(TEXT("height"))*1000/Height;
                FTransform Transform(FRotator(0,-FMath::RadiansToDegrees(O->GetNumberField(TEXT("rotation"))),0),PointObject(O),FVector(Scale));
                Component->AddInstance(Transform);
            }
        }
    }
    Floor->SetCollisionEnabled(ECollisionEnabled::NoCollision);
}
void AHexLandRuntimeWorld::Reconcile(const TSharedPtr<FJsonObject>& Data)
{
    // Preserve unaffected actors and terrain across authoritative updates.
    TSet<FString> Wanted;
    auto Place=[this,&Wanted](const FString& Key,UStaticMesh* Mesh,FVector Position,FVector Scale,FRotator Rotation)
    {
        if(!Mesh) return;
        Wanted.Add(Key);
        AStaticMeshActor* A=Cast<AStaticMeshActor>(Construction.FindRef(Key));
        if(!A)
        {
            A=GetWorld()->SpawnActor<AStaticMeshActor>(Position,Rotation);
            if(!A) return;
            A->GetStaticMeshComponent()->SetMobility(EComponentMobility::Movable);
            Construction.Add(Key,A);
        }
        if(A->GetStaticMeshComponent()->GetStaticMesh()!=Mesh) A->GetStaticMeshComponent()->SetStaticMesh(Mesh);
        A->SetActorLocationAndRotation(Position,Rotation);
        A->SetActorScale3D(Scale);
    };
    for(const auto& V:Data->GetArrayField(TEXT("structures")))
    {
        auto O=V->AsObject();
        bool City=O->GetNumberField(TEXT("level"))>1;
        auto* Mesh=LoadObject<UStaticMesh>(nullptr,City?TEXT("/Game/Generated/Preview/city"):TEXT("/Game/Generated/Preview/village"));
        if(!Mesh) continue;
        const float Scale=(City?1050.f:720.f)/FMath::Max(1.f,Mesh->GetBounds().BoxExtent.GetMax()*2);
        const FString Key=TEXT("structure:")+O->GetStringField(TEXT("nodeId"));
        Place(Key,Mesh,PointObject(O),FVector(Scale),FRotator::ZeroRotator);
        if(O->HasField(TEXT("foundation")))
        {
            auto* Cube=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cube"));
            Place(Key+TEXT(":foundation"),Cube,PointObject(O)-FVector(0,0,35),
                FVector(Scale*Mesh->GetBounds().BoxExtent.X*2/100,Scale*Mesh->GetBounds().BoxExtent.Y*2/100,.7),FRotator::ZeroRotator);
        }
    }
    for(const auto& V:Data->GetArrayField(TEXT("roads")))
    {
        auto O=V->AsObject();
        FVector A=Point(O->GetArrayField(TEXT("from"))),B=Point(O->GetArrayField(TEXT("to")));
        FVector Delta=B-A;
        const FString Key=TEXT("road:")+O->GetStringField(TEXT("connectionId"));
        auto* Cube=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cube"));
        const TArray<TSharedPtr<FJsonValue>>* Path=nullptr;
        bool Bridge=false;
        O->TryGetBoolField(TEXT("bridge"),Bridge);
        if(!Bridge&&O->TryGetArrayField(TEXT("path"),Path)&&Path->Num()>1)
        {
            for(int32 I=1;I<Path->Num();I++)
            {
                FVector Start=Point((*Path)[I-1]->AsArray()),End=Point((*Path)[I]->AsArray()),D=End-Start;
                Place(Key+FString::Printf(TEXT(":segment:%d"),I),Cube,(Start+End)/2+FVector(0,0,30),
                    FVector(D.Size()/100,1.3,.4),D.Rotation());
            }
        }
        else Place(Key,Cube,(A+B)/2+FVector(0,0,30),FVector(Delta.Size()/100,1.3,.4),Delta.Rotation());
        if(Bridge)
        {
            FVector Side=FVector::CrossProduct(Delta.GetSafeNormal2D(),FVector::UpVector);
            for(int32 S=-1;S<=1;S+=2)
            {
                FVector Offset=Side*(S*65);
                Place(Key+FString::Printf(TEXT(":rail:%d"),S),Cube,(A+B)/2+Offset+FVector(0,0,135),
                    FVector(Delta.Size()/100,.16,.16),Delta.Rotation());
                for(int32 J=0;J<=4;J++)
                    Place(Key+FString::Printf(TEXT(":post:%d:%d"),S,J),Cube,FMath::Lerp(A,B,J/4.0)+Offset+FVector(0,0,85),
                        FVector(.18,.18,1.3),FRotator::ZeroRotator);
            }
        }
    }
    for(auto It=Construction.CreateIterator();It;++It)
        if(!Wanted.Contains(It.Key())){if(It.Value()) It.Value()->Destroy();It.RemoveCurrent();}
    Targets.Reset();
    if(const TArray<TSharedPtr<FJsonValue>>* Items;Data->TryGetArrayField(TEXT("targets"),Items))
        for(const auto& V:*Items)
        {
            auto O=V->AsObject();
            FHexLandTarget T;
            T.Command=O->GetObjectField(TEXT("command"));
            T.Type=T.Command->GetStringField(TEXT("type"));
            T.Position=PointObject(O);
            Targets.Add(T);
        }
}
void AHexLandRuntimeWorld::SelectAt(const FVector& Position)
{
    Selection=Position;
    bSelected=true;
    UE_LOG(LogTemp,Display,TEXT("HexLand selected %s. B settlement, U upgrade, R road."),*Position.ToString());
}
void AHexLandRuntimeWorld::BuildSelected(const FString& Type)
{
    if(!bSelected||Session.IsEmpty()||bBusy) return;
    const FHexLandTarget* Best=nullptr;
    double Distance=650;
    for(const auto& T:Targets) if(T.Type==Type)
    {
        double D=FVector::Dist2D(T.Position,Selection);
        if(D<Distance){Distance=D;Best=&T;}
    }
    if(!Best){UE_LOG(LogTemp,Display,TEXT("No legal %s near selection"),*Type);return;}
    auto Body=MakeShared<FJsonObject>();
    Body->SetStringField(TEXT("id"),Session);
    Body->SetObjectField(TEXT("command"),Best->Command);
    Request(TEXT("/command"),Body,false);
}

void AHexLandRuntimeWorld::AdvanceTest()
{
    const FString Types[]={TEXT("buildSettlement"),TEXT("buildRoad"),TEXT("upgrade")};
    if(TestStep==3)
    {
        UE_LOG(LogTemp,Display,TEXT("HEX_RUNTIME_TEST passed settlement, road, upgrade and reconciliation"));
        FPlatformMisc::RequestExit(false);
        return;
    }
    const FString Type=Types[TestStep];
    for(const auto& T:Targets) if(T.Type==Type)
    {
        Selection=T.Position;
        bSelected=true;
        ++TestStep;
        BuildSelected(Type);
        return;
    }
    UE_LOG(LogTemp,Error,TEXT("HEX_RUNTIME_TEST no target for %s"),*Type);
    FPlatformMisc::RequestExit(false);
}
