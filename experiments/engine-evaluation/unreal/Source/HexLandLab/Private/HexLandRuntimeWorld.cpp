#include "HexLandRuntimeWorld.h"
#include "HAL/IConsoleManager.h"
#include "HexLandExplorer.h"
#include "UnrealClient.h"
#include "Engine/Canvas.h"
#include "CanvasItem.h"
#include "TimerManager.h"
#include "Misc/Paths.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "HAL/PlatformMisc.h"
#include "Materials/MaterialInterface.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/SkeletalMesh.h"
#include "Animation/AnimSequence.h"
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
#include "Components/SceneComponent.h"
#include "Engine/StaticMeshActor.h"
#include "GameFramework/HUD.h"
#include "GameFramework/PlayerController.h"
#include "Camera/PlayerCameraManager.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Misc/FileHelper.h"
#include "Engine/StaticMesh.h"
#include "Engine/DirectionalLight.h"
#include "Engine/SkyLight.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Engine/ExponentialHeightFog.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"

namespace {
FVector Point(const TArray<TSharedPtr<FJsonValue>>& V);
// A single mesh per road keeps the paving and its terrain-following foundation together.
AActor* MakePavedRoad(UWorld* World,const TArray<TSharedPtr<FJsonValue>>& Sections)
{
    if(!World||Sections.Num()<2)return nullptr;
    TArray<FVector> Rows[3];
    for(const auto& Section:Sections)
    {
        const auto& Cross=Section->AsArray();
        if(Cross.Num()!=3)return nullptr;
        for(int32 J=0;J<3;J++)Rows[J].Add(Point(Cross[J]->AsArray()));
    }
    const FVector Origin=Rows[1][0];
    TArray<FVector> Vertices,Normals;
    TArray<int32> Indices;
    TArray<FVector2D> UV;
    TArray<FLinearColor> Colors;
    TArray<FProcMeshTangent> Tangents;
    auto Vertex=[&](FVector P,FLinearColor Color)
    {
        int32 I=Vertices.Add(P-Origin);
        UV.Add(FVector2D(P.X/1000,P.Y/1000));Colors.Add(Color);return I;
    };
    auto Tri=[&](int32 A,int32 B,int32 C)
    {
        if(FVector::CrossProduct(Vertices[B]-Vertices[A],Vertices[C]-Vertices[A]).Z>0)
            Indices.Append({A,C,B});
        else Indices.Append({A,B,C});
    };
    auto Quad=[&](int32 A,int32 B,int32 C,int32 D){Tri(A,B,C);Tri(A,C,D);};
    const FLinearColor Mortar(.22,.145,.085);
    for(int32 I=0;I<Sections.Num();I++)
        for(int32 J=0;J<3;J++)
            Vertex(Rows[J][I]+FVector(0,0,J==1?19:11),Mortar);
    for(int32 I=0;I<Sections.Num()-1;I++)
        for(int32 J=0;J<2;J++){int32 A=I*3+J;Quad(A,A+3,A+4,A+1);}
    auto Sample=[&](double T,double W)
    {
        T=FMath::Clamp(T,0.,double(Sections.Num()-1));
        int32 I=FMath::Min(int32(T),Sections.Num()-2);
        double F=T-I;
        auto At=[&](int32 R){return W<0?FMath::Lerp(Rows[1][R],Rows[0][R],-W):FMath::Lerp(Rows[1][R],Rows[2][R],W);};
        return FMath::Lerp(At(I),At(I+1),F);
    };
    const FVector2D Outline[]={{.15,0},{.85,0},{1,.18},{1,.82},{.85,1},{.15,1},{0,.82},{0,.18}};
    for(int32 I=0;I<Sections.Num()-1;I++)
    {
        // Offset the middle course to break up continuous joints.
        for(int32 J=0;J<3;J++)
        {
            const double W0=-.94+J*(1.88/3),W1=W0+1.88/3;
            const double Shift=J==1?.28:0.;
            const double T0=FMath::Max(0.,double(I)-Shift)+.055;
            const double T1=FMath::Min(double(Sections.Num()-1),double(I+1)-Shift)-.055;
            const float Tone=.82f+.32f*float((I*17+J*31)%13)/12.f;
            FLinearColor Stone=FLinearColor(.47,.33,.20)*Tone;
            int32 Bottom[8],Top[8];
            for(int32 K=0;K<8;K++)
            {
                FVector2D Q=Outline[K];
                double T=FMath::Lerp(T0,T1,Q.X),W=FMath::Lerp(W0+.026,W1-.026,Q.Y);
                Bottom[K]=Vertex(Sample(T,W)+FVector(0,0,18),Stone*.76f);
                T=FMath::Lerp(T,(T0+T1)/2,.12);
                W=FMath::Lerp(W,(W0+W1)/2,.10);
                Top[K]=Vertex(Sample(T,W)+FVector(0,0,29),Stone);
            }
            for(int32 K=0;K<8;K++)
            {
                int32 N=(K+1)%8;Quad(Bottom[K],Bottom[N],Top[N],Top[K]);
            }
            for(int32 K=1;K<7;K++)Tri(Top[0],Top[K],Top[K+1]);
        }
    }
    UKismetProceduralMeshLibrary::CalculateTangentsForMesh(Vertices,Indices,UV,Normals,Tangents);
    auto* Actor=World->SpawnActor<AActor>(Origin,FRotator::ZeroRotator);
    if(!Actor)return nullptr;
    auto* Mesh=NewObject<UProceduralMeshComponent>(Actor);
    Actor->SetRootComponent(Mesh);Actor->AddInstanceComponent(Mesh);Mesh->RegisterComponent();
    Actor->SetActorLocation(Origin);
    Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Mesh->CreateMeshSection_LinearColor(0,Vertices,Indices,Normals,UV,Colors,Tangents,false,false);
    if(auto* Material=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Ground/M_layered")))
        Mesh->SetMaterial(0,Material);
    return Actor;
}
void TintOwnership(UMeshComponent* Component,int32 Owner,const FLinearColor& Color)
{
    if(!Component||Owner<0)return;
    const TArray<FName> Slots=Component->GetMaterialSlotNames();
    for(int32 I=0;I<Slots.Num();I++)
    {
        const FString Slot=Slots[I].ToString().ToLower();
        if(FParse::Param(FCommandLine::Get(),TEXT("HexMaterialTest")))
        {
            static TSet<FString> Seen;
            const FString Key=GetNameSafe(Component->GetMaterial(I))+TEXT(":")+Slot;
            if(!Seen.Contains(Key))
            {Seen.Add(Key);UE_LOG(LogTemp,Display,TEXT("HexMaterial slot %s"),*Key);}
        }
        if(!Slot.Contains(TEXT("owner"))&&!Slot.Contains(TEXT("ownership")))continue;
        auto* Material=Cast<UMaterialInstanceDynamic>(Component->GetMaterial(I));
        if(!Material)Material=Component->CreateDynamicMaterialInstance(I);
        if(Material)
        {
            // Interchange glTF materials use BaseColorFactor, while the
            // Blender/FBX character materials use DiffuseColor.
            Material->SetVectorParameterValue(TEXT("BaseColorFactor"),Color);
            Material->SetVectorParameterValue(TEXT("DiffuseColor"),Color);
            if(FParse::Param(FCommandLine::Get(),TEXT("HexMaterialTest")))
            {
                FLinearColor Actual;
                const bool Found=Material->GetVectorParameterValue(FMaterialParameterInfo(TEXT("BaseColorFactor")),Actual);
                UE_LOG(LogTemp,Display,TEXT("HexMaterial ownership %s base=%d matches=%d"),*Slot,Found,Found&&Actual.Equals(Color,.001f));
            }
        }
    }
}
FVector Point(const TArray<TSharedPtr<FJsonValue>>& V)
{
    return FVector(V[0]->AsNumber()*1000, -V[1]->AsNumber()*1000, V[2]->AsNumber()*1000);
}
FVector PointObject(const TSharedPtr<FJsonObject>& O)
{
    return FVector(O->GetNumberField(TEXT("x"))*1000, -O->GetNumberField(TEXT("y"))*1000, O->GetNumberField(TEXT("z"))*1000);
 }
FRotator SurfaceRotation(const TSharedPtr<FJsonObject>& O)
{
    const TArray<TSharedPtr<FJsonValue>>* Normal=nullptr;
    if(!O->TryGetArrayField(TEXT("normal"),Normal)||Normal->Num()!=3)return FRotator::ZeroRotator;
    const FVector N((*Normal)[0]->AsNumber(),-(*Normal)[1]->AsNumber(),(*Normal)[2]->AsNumber());
    return FQuat::FindBetweenNormals(FVector::UpVector,N.GetSafeNormal()).Rotator();
}
static FString ChoiceGroup(const TSharedPtr<FJsonObject>& Command)
{
    const FString Type=Command->GetStringField(TEXT("type"));
    FString Card;
    if((Type==TEXT("playProgress")||Type==TEXT("playDevelopmentCard"))&&Command->TryGetStringField(TEXT("cardId"),Card))
        return Type+TEXT(":")+Card;
    return Type;
}
}
AHexLandRuntimeWorld::AHexLandRuntimeWorld()
{
    PrimaryActorTick.bCanEverTick=true;
    PrimaryActorTick.bStartWithTickEnabled=false;
    Floor=CreateDefaultSubobject<UBoxComponent>(TEXT("Temporary floor"));
    SetRootComponent(Floor);
    Floor->SetBoxExtent(FVector(20000,20000,25));
    Floor->SetRelativeLocation(FVector(0,0,-30));
    Floor->SetVisibility(false);
}
void AHexLandRuntimeWorld::BeginPlay()
{
    Super::BeginPlay();
    if(FParse::Param(FCommandLine::Get(),TEXT("HexStrategicLighting")))
    {
        // Opt-in GPU study. Preserve direct light, skylight and contact shadows.
        if(auto* GI=IConsoleManager::Get().FindConsoleVariable(TEXT("r.Lumen.DiffuseIndirect.Allow")))
            GI->Set(0,ECVF_SetByCode);
        if(auto* Reflections=IConsoleManager::Get().FindConsoleVariable(TEXT("r.Lumen.Reflections.Allow")))
            Reflections->Set(0,ECVF_SetByCode);
        UE_LOG(LogTemp,Display,TEXT("HEX_STRATEGIC_LIGHTING enabled"));
    }
    bCachedSky=FParse::Param(FCommandLine::Get(),TEXT("HexCachedSky"));
    auto* Sun=GetWorld()->SpawnActor<ADirectionalLight>(FVector(0,0,10000),FRotator(-45,-35,0));
    if(Sun)
    {
        SunActor=Sun;
        Sun->GetLightComponent()->SetMobility(EComponentMobility::Movable);
        Sun->GetLightComponent()->SetIntensity(10);
        if(auto* Light=Cast<UDirectionalLightComponent>(Sun->GetLightComponent())) Light->SetAtmosphereSunLight(true);
    }
    GetWorld()->SpawnActor<ASkyAtmosphere>();
    if(auto* Sky=GetWorld()->SpawnActor<ASkyLight>())
    {
        SkyActor=Sky;
        Sky->GetLightComponent()->SetMobility(EComponentMobility::Movable);
        Sky->GetLightComponent()->SetIntensity(1);
        Sky->GetLightComponent()->SetRealTimeCaptureEnabled(!bCachedSky);
    }
    if(auto* Fog=GetWorld()->SpawnActor<AExponentialHeightFog>())
    {
        FogActor=Fog;
        Fog->GetComponent()->SetFogDensity(0.002f);
    }
    if(auto* Ocean=GetWorld()->SpawnActor<AStaticMeshActor>(FVector(0,0,-185),FRotator::ZeroRotator))
    {
        OceanActor=Ocean;
        Ocean->GetStaticMeshComponent()->SetMobility(EComponentMobility::Movable);
        Ocean->GetStaticMeshComponent()->SetStaticMesh(LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Plane")));
        Ocean->SetActorScale3D(FVector(2000,2000,1));
        UMaterialInterface* Mat=nullptr;
        if(!FParse::Param(FCommandLine::Get(),TEXT("HexLegacyWater")) && !FParse::Param(FCommandLine::Get(),TEXT("HexOceanStudy")))
            Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/HexLand/WaterStudy/M_ocean_coastal"));
        if(FParse::Param(FCommandLine::Get(),TEXT("HexOceanStudy")))
            if(!Mat)Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/HexLand/WaterStudy/M_ocean_study"));
        if(!Mat) Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Ground/M_water"));
        if(!Mat) Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Surfaces/M_ocean"));
        if(Mat) Ocean->GetStaticMeshComponent()->SetMaterial(0,Mat);
        Ocean->SetActorEnableCollision(false);
    }
    bAtmosphereEnabled=FParse::Param(FCommandLine::Get(),TEXT("HexAtmosphere"));
    if(FParse::Param(FCommandLine::Get(),TEXT("HexNight")))SetNight(true);
    if(bCachedSky)RefreshCachedSky();
    auto Body=MakeShared<FJsonObject>();
    int32 Seed=42851, Radius=3;
    FParse::Value(FCommandLine::Get(), TEXT("HexSeed="), Seed);
    FParse::Value(FCommandLine::Get(), TEXT("HexRadius="), Radius);
    Body->SetNumberField(TEXT("seed"),Seed);
    Body->SetNumberField(TEXT("radius"),Radius);
    if(!FParse::Param(FCommandLine::Get(),TEXT("HexFixture")))
    {
        FString Mode=TEXT("classic"),Scenario=TEXT("standard");
        FParse::Value(FCommandLine::Get(),TEXT("HexMode="),Mode);
        FParse::Value(FCommandLine::Get(),TEXT("HexScenario="),Scenario);
        Body->SetStringField(TEXT("mode"),Mode);
        Body->SetStringField(TEXT("scenario"),Scenario);
    }
    Body->SetBoolField(TEXT("terrain"),true);
    Body->SetBoolField(TEXT("referenceWheat"),FParse::Param(FCommandLine::Get(),TEXT("HexReferenceWheat")));
    Body->SetBoolField(TEXT("cropStudy"),FParse::Param(FCommandLine::Get(),TEXT("HexCropStudy")));
    Body->SetBoolField(TEXT("mountainStudy"),FParse::Param(FCommandLine::Get(),TEXT("HexMountainStudy")));
    Body->SetBoolField(TEXT("coastalWaterStudy"),!FParse::Param(FCommandLine::Get(),TEXT("HexLegacyWater")));
    Body->SetBoolField(TEXT("interactiveSetup"),true);
    Body->SetBoolField(TEXT("nativeAutoplay"),FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeFullMatchTest"))||
        FParse::Param(FCommandLine::Get(),TEXT("HexShipMotionTest")));
    Body->SetBoolField(TEXT("nativePairFixture"),FParse::Param(FCommandLine::Get(),TEXT("HexPairTest")));
    Body->SetBoolField(TEXT("loadProfileFixture"),FParse::Param(FCommandLine::Get(),TEXT("HexProfileFixture")));
    Body->SetBoolField(TEXT("spherical"),FParse::Param(FCommandLine::Get(),TEXT("HexSphere")));
    Body->SetBoolField(TEXT("continuousGlobe"),FParse::Param(FCommandLine::Get(),TEXT("HexContinuousGlobe")));
    FString Geography;
    if (FParse::Value(FCommandLine::Get(), TEXT("HexGeography="), Geography))
        Body->SetStringField(TEXT("geographyPreset"), Geography);
    Request(TEXT("/session"),Body,true);
}
void AHexLandRuntimeWorld::RefreshCachedSky()
{
    if(!bCachedSky||!SkyActor)return;
    TWeakObjectPtr<AHexLandRuntimeWorld> Weak(this);
    // Capture once after the atmosphere settles. Lighting changes replace the
    // pending capture rather than triggering one every frame.
    GetWorldTimerManager().SetTimer(SkyCaptureTimer,FTimerDelegate::CreateLambda([Weak]()
    {
        if(Weak.IsValid()&&Weak->SkyActor)
        {
            Weak->SkyActor->GetLightComponent()->RecaptureSky();
            UE_LOG(LogTemp,Display,TEXT("HEX_CACHED_SKY captured"));
        }
    }),1.5f,false);
}
void AHexLandRuntimeWorld::SetNight(bool Enabled)
{
    bNight=Enabled;
    if(SunActor)
    {
        // Keep the atmospheric sun below the horizon while a separate moon
        // lights the scene. This avoids a bright sunset in the night preset.
        SunActor->SetActorRotation(Enabled?FRotator(12,-35,0):FRotator(-45,-35,0));
        if(Enabled&&!MoonActor)
        {
            MoonActor=GetWorld()->SpawnActor<ADirectionalLight>(FVector(0,0,10000),FRotator(-40,-110,0));
            if(MoonActor)
            {
                auto* Light=MoonActor->GetLightComponent();
                Light->SetMobility(EComponentMobility::Movable);
                Light->SetIntensity(3.f);
                Light->SetLightColor(FLinearColor(.46f,.60f,1.f));
            }
        }
        if(MoonActor)MoonActor->GetLightComponent()->SetVisibility(Enabled);
    }
    if(SkyActor)
    {
        SkyActor->GetLightComponent()->SetIntensity(Enabled?1.2f:1.f);
        SkyActor->GetLightComponent()->SetLightColor(Enabled?FLinearColor(.45f,.58f,.95f):FLinearColor::White);
    }
    RefreshCachedSky();
    UE_LOG(LogTemp,Display,TEXT("HEX_ENVIRONMENT night=%d"),Enabled);
}
void AHexLandRuntimeWorld::SetAtmosphere(bool Enabled)
{
    bAtmosphereEnabled=Enabled;
    if(CloudBounds.IsValid())CreateClouds(CloudBounds,CloudSeed);
}
void AHexLandRuntimeWorld::SetWindLevel(int32 Level)
{
    WindLevel=FMath::Clamp(Level,0,3);
}
void AHexLandRuntimeWorld::SetPlanetView(bool Enabled)
{
    bPlanetView=Enabled;
    if(FogActor&&GlobeRadius>0&&Enabled)FogActor->SetActorHiddenInGame(true);
    for(auto& Cloud:Clouds)if(Cloud)Cloud->SetActorHiddenInGame(Enabled);
}
void AHexLandRuntimeWorld::RestoreRegionalFog()
{
    if(FogActor)FogActor->SetActorHiddenInGame(false);
}
void AHexLandRuntimeWorld::CreateClouds(const TSharedPtr<FJsonObject>& Bounds,int32 Seed)
{
    CloudBounds=Bounds;CloudSeed=Seed;
    for(auto& Cloud:Clouds)if(Cloud)Cloud->Destroy();
    Clouds.Reset();CloudOrigins.Reset();CloudTime=0;
    if(!bAtmosphereEnabled)return;
    const FVector Center(Bounds->GetNumberField(TEXT("x"))*1000,-Bounds->GetNumberField(TEXT("y"))*1000,1600);
    CloudCenterX=Center.X;
    const float X=Bounds->GetNumberField(TEXT("extentX"))*1000;
    const float Y=Bounds->GetNumberField(TEXT("extentY"))*1000;
    CloudSpan=FMath::Max(X*1.5f,3000.f);
    FRandomStream Random(Seed);
    auto* Plane=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Plane"));
    if(!Plane)return;
    for(int32 I=0;I<8;I++)
    {
        const FVector Origin=Center+FVector(Random.FRandRange(-CloudSpan,CloudSpan),
            Random.FRandRange(-Y*1.3f,Y*1.3f),Random.FRandRange(0,350));
        const int32 Variants[]={13,47,89};
        const FString Path=FString::Printf(TEXT("/Game/HexLand/Atmosphere/M_cloud_%d"),Variants[I%3]);
        auto* Material=LoadObject<UMaterialInterface>(nullptr,*Path);
        if(!Material)continue;
        auto* Cloud=GetWorld()->SpawnActor<AStaticMeshActor>(Origin,FRotator::ZeroRotator);
        if(!Cloud)continue;
        auto* Component=Cloud->GetStaticMeshComponent();
        Component->SetMobility(EComponentMobility::Movable);
        Component->SetStaticMesh(Plane);Component->SetMaterial(0,Material);
        Component->SetCastShadow(false);
        Cloud->SetActorEnableCollision(false);
        const float Width=Random.FRandRange(1800,3200);
        Cloud->SetActorScale3D(FVector(Width/100,Width*.68f/100,1));
        Cloud->SetActorHiddenInGame(bPlanetView);
        Clouds.Add(Cloud);CloudOrigins.Add(Origin);
    }
    if(Clouds.Num())SetActorTickEnabled(true);
}
void AHexLandRuntimeWorld::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    for(auto It=UnitMotions.CreateIterator();It;++It)
    {
        auto& Motion=It.Value();
        AActor* Actor=Motion.Actor.Get();
        if(!Actor||Motion.Points.Num()<2){It.RemoveCurrent();continue;}
        if(Motion.bSettling)
        {
            Motion.SettleElapsed+=DeltaSeconds;
            float T=FMath::Clamp(Motion.SettleElapsed/.4f,0.f,1.f);
            T=T*T*(3-2*T);
            Actor->SetActorLocation(FMath::Lerp(Motion.Points.Last(),Motion.SettlePosition,T));
            if(T>=1){Actor->SetActorRotation(Motion.FinalRotation);It.RemoveCurrent();}
            continue;
        }
        Motion.Elapsed+=DeltaSeconds;
        float Alpha=FMath::Clamp(Motion.Elapsed/FMath::Max(Motion.Duration,.01f),0.f,1.f);
        Alpha=Alpha*Alpha*(3-2*Alpha);
        float Total=0;
        for(int32 I=1;I<Motion.Points.Num();I++)Total+=FVector::Dist(Motion.Points[I-1],Motion.Points[I]);
        float Distance=Alpha*Total;
        int32 Segment=1;
        while(Segment<Motion.Points.Num()-1&&Distance>FVector::Dist(Motion.Points[Segment-1],Motion.Points[Segment]))
        {Distance-=FVector::Dist(Motion.Points[Segment-1],Motion.Points[Segment]);Segment++;}
        const FVector A=Motion.Points[Segment-1],B=Motion.Points[Segment];
        const float T=FMath::Clamp(Distance/FMath::Max(1.f,float(FVector::Dist(A,B))),0.f,1.f);
        Actor->SetActorLocation(FMath::Lerp(A,B,T));
        const FRotator Facing=FRotator(0,(B-A).Rotation().Yaw+Motion.YawOffset,0);
        Actor->SetActorRotation(FMath::RInterpTo(Actor->GetActorRotation(),Facing,DeltaSeconds,6));
        UnitHeadings.Add(It.Key(),Actor->GetActorRotation().Yaw);
        if(Motion.Elapsed>=Motion.Duration)
        {
            if(Motion.bHasSettle)
            {
                Actor->SetActorLocation(Motion.Points.Last());
                Motion.bSettling=true;
                if(!Motion.IdleAnimation.IsEmpty())
                    if(auto* Component=Cast<USkeletalMeshComponent>(Actor->GetRootComponent()))
                        if(auto* Anim=LoadObject<UAnimSequence>(nullptr,*Motion.IdleAnimation))
                        {Component->PlayAnimation(Anim,true);UnitClips.Add(It.Key(),Motion.IdleAnimation);}
                continue;
            }
            Actor->SetActorLocation(Motion.Points.Last());
            if(Motion.bRestoreRotation)Actor->SetActorRotation(Motion.FinalRotation);
            if(!Motion.IdleAnimation.IsEmpty())
            if(auto* Component=Cast<USkeletalMeshComponent>(Actor->GetRootComponent()))
                if(auto* Anim=LoadObject<UAnimSequence>(nullptr,*Motion.IdleAnimation))
                {Component->PlayAnimation(Anim,true);UnitClips.Add(It.Key(),Motion.IdleAnimation);}
            It.RemoveCurrent();
        }
    }
    UpdateShipWakes(DeltaSeconds);
    if(Clouds.Num())
    {
        CloudTime+=DeltaSeconds*WindLevel;
        for(int32 I=0;I<Clouds.Num();I++)if(Clouds[I])
        {
            FVector Position=CloudOrigins[I];
            // Periodic drift crosses the board without accumulating numerical error.
            Position.X=CloudCenterX+FMath::Fmod(Position.X-CloudCenterX+CloudTime*(18.f+I*1.5f)+CloudSpan,2*CloudSpan)-CloudSpan;
            Clouds[I]->SetActorLocation(Position);
        }
    }
    AActor* Actor=TravelingRobber.Get();
    if(!Actor){SetActorTickEnabled(Clouds.Num()>0||UnitMotions.Num()>0||ShipWakes.Num()>0);return;}
    TravelElapsed+=DeltaSeconds;
    const float T=FMath::Clamp(TravelElapsed/FMath::Max(TravelDuration,.01f),0.f,1.f);
    const float Eased=T*T*(3-2*T);
    FVector Position=FMath::Lerp(TravelStart,TravelEnd,Eased);
    FCollisionQueryParams Params;Params.AddIgnoredActor(Actor);
    TArray<FHitResult> Hits;
    GetWorld()->LineTraceMultiByChannel(Hits,Position+FVector(0,0,6000),Position-FVector(0,0,6000),ECC_Visibility,Params);
    for(const auto& Hit:Hits)
        if(Cast<UProceduralMeshComponent>(Hit.GetComponent()))
        {Position.Z=FMath::Max(Position.Z,Hit.ImpactPoint.Z+5);break;}
    Actor->SetActorLocation(T>=1?TravelEnd:Position);
    const FRotator Facing(0,(TravelEnd-TravelStart).Rotation().Yaw,0);
    Actor->SetActorRotation(FMath::RInterpTo(Actor->GetActorRotation(),Facing,DeltaSeconds,7));
    RobberHeading=Actor->GetActorRotation().Yaw;bHasRobberHeading=true;
    if(T>=1)
    {
        if(auto* C=Cast<USkeletalMeshComponent>(Actor->GetRootComponent()))
            if(!TravelIdle.IsEmpty())if(auto* Idle=LoadObject<UAnimSequence>(nullptr,*TravelIdle))C->PlayAnimation(Idle,true);
        TravelingRobber.Reset();SetActorTickEnabled(Clouds.Num()>0||UnitMotions.Num()>0||ShipWakes.Num()>0);
    }
}
void AHexLandRuntimeWorld::ClearShipWakes()
{
    for(auto& Entry:ShipWakes)if(AActor* Actor=Entry.Value.Actor.Get())Actor->Destroy();
    ShipWakes.Reset();
}
void AHexLandRuntimeWorld::UpdateShipWakes(float DeltaSeconds)
{
    if(ShipWakes.IsEmpty())return;
    constexpr float Lifetime=1.15f,Interval=.075f;
    for(auto It=ShipWakes.CreateIterator();It;++It)
    {
        FHexShipWake& Wake=It.Value();
        AActor* Actor=Wake.Actor.Get();
        auto* Mesh=Actor?Cast<UProceduralMeshComponent>(Actor->GetRootComponent()):nullptr;
        if(!Mesh){It.RemoveCurrent();continue;}
        for(auto& Sample:Wake.Samples)Sample.Age+=DeltaSeconds;
        Wake.Samples.RemoveAll([](const FHexWakeSample& S){return S.Age>Lifetime;});
        const FHexUnitMotion* Motion=UnitMotions.Find(It.Key());
        Wake.SampleClock+=DeltaSeconds;
        if(Motion&&!Motion->bSettling&&Motion->Actor.IsValid()&&Wake.SampleClock>=Interval)
        {
            Wake.SampleClock=0;
            const FVector Position=Motion->Actor->GetActorLocation();
            FVector Heading=Wake.Samples.Num()?Position-Wake.Samples.Last().Position:
                Motion->Points[1]-Motion->Points[0];
            Heading.Z=0;
            if(Heading.Normalize())Wake.Samples.Add({Position,Heading,0});
        }
        if(!Motion&&Wake.Samples.IsEmpty())
        {Actor->Destroy();It.RemoveCurrent();continue;}
        TArray<FVector> Vertices,Normals;
        TArray<int32> Indices;
        TArray<FVector2D> UV;
        // Two tapered arms widen behind each sampled hull position.
        for(int32 Side:{-1,1})
        {
            const int32 Base=Vertices.Num();
            for(const auto& S:Wake.Samples)
            {
                const float Age=FMath::Clamp(S.Age/Lifetime,0.f,1.f);
                const FVector Right=FVector::CrossProduct(FVector::UpVector,S.Heading).GetSafeNormal();
                const FVector Center=S.Position-S.Heading*(85+Age*115)+Right*Side*(28+Age*165)-FVector(0,0,35);
                const float Width=FMath::Max(.25f,7.f*(1-Age));
                Vertices.Add(Center-Right*Width);Vertices.Add(Center+Right*Width);
                Normals.Add(FVector::UpVector);Normals.Add(FVector::UpVector);
                UV.Add(FVector2D(0,Age));UV.Add(FVector2D(1,Age));
            }
            for(int32 I=0;I<Wake.Samples.Num()-1;I++)
            {
                const int32 A=Base+2*I;
                Indices.Append({A,A+2,A+1,A+1,A+2,A+3});
            }
        }
        if(Indices.Num())
        {
            Mesh->CreateMeshSection(0,Vertices,Indices,Normals,UV,TArray<FColor>(),TArray<FProcMeshTangent>(),false);
            if(!Wake.bHasGeometry)
            {
                Wake.bHasGeometry=true;
                UE_LOG(LogTemp,Display,TEXT("HEX_SHIP_WAKE geometry created for %s"),*It.Key());
            }
        }
        else Mesh->ClearMeshSection(0);
    }
}
void AHexLandRuntimeWorld::BeginUnitMotions(const TSharedPtr<FJsonObject>& Data)
{
    const TArray<TSharedPtr<FJsonValue>>* Paths=nullptr;
    if(!Data->TryGetArrayField(TEXT("motionPaths"),Paths))return;
    for(const auto& V:*Paths)
    {
        auto O=V->AsObject();
        const FString Key=TEXT("unit:")+O->GetStringField(TEXT("id"));
        AActor* Actor=Construction.FindRef(Key);
        const TArray<TSharedPtr<FJsonValue>>* Points=nullptr;
        if(!Actor||!O->TryGetArrayField(TEXT("points"),Points)||Points->Num()<2)continue;
        FHexUnitMotion Motion;Motion.Actor=Actor;
        Motion.FinalRotation=Actor->GetActorRotation();
        Motion.bRestoreRotation=O->HasField(TEXT("yawOffset"));
        double YawOffset=0;O->TryGetNumberField(TEXT("yawOffset"),YawOffset);Motion.YawOffset=YawOffset;
        O->TryGetStringField(TEXT("idleAnimation"),Motion.IdleAnimation);
        const TSharedPtr<FJsonObject>* Settle=nullptr;
        if(O->TryGetObjectField(TEXT("settlePosition"),Settle))
        {Motion.bHasSettle=true;Motion.SettlePosition=PointObject(*Settle);}
        FString TravelAnimation;O->TryGetStringField(TEXT("travelAnimation"),TravelAnimation);
        if(!TravelAnimation.IsEmpty())
            if(auto* Component=Cast<USkeletalMeshComponent>(Actor->GetRootComponent()))
                if(auto* Anim=LoadObject<UAnimSequence>(nullptr,*TravelAnimation))
                {Component->PlayAnimation(Anim,true);UnitClips.Add(Key,TravelAnimation);}
        for(const auto& P:*Points)Motion.Points.Add(PointObject(P->AsObject()));
        if(UnitMotions.Contains(Key))Motion.Points[0]=Actor->GetActorLocation();
        float Distance=0;
        for(int32 I=1;I<Motion.Points.Num();I++)Distance+=FVector::Dist(Motion.Points[I-1],Motion.Points[I]);
        Motion.Duration=FMath::Clamp(Distance/4000.f,.75f,2.f);
        double RequestedDuration=0;
        if(O->TryGetNumberField(TEXT("duration"),RequestedDuration)&&RequestedDuration>0)
            Motion.Duration=FMath::Clamp(float(RequestedDuration),.1f,3.f);
        Actor->SetActorLocation(Motion.Points[0]);
        bool Vessel=false;O->TryGetBoolField(TEXT("vessel"),Vessel);
        if(Vessel&&FParse::Param(FCommandLine::Get(),TEXT("HexShipWakes")))
        {
            if(FHexShipWake* Existing=ShipWakes.Find(Key))
                if(AActor* Previous=Existing->Actor.Get())Previous->Destroy();
            ShipWakes.Remove(Key);
            if(AActor* WakeActor=GetWorld()->SpawnActor<AActor>())
            {
                auto* Mesh=NewObject<UProceduralMeshComponent>(WakeActor);
                WakeActor->SetRootComponent(Mesh);WakeActor->AddInstanceComponent(Mesh);Mesh->RegisterComponent();
                Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);Mesh->SetCastShadow(false);
                if(auto* Base=LoadObject<UMaterialInterface>(nullptr,TEXT("/Engine/BasicShapes/BasicShapeMaterial")))
                {
                    auto* Foam=UMaterialInstanceDynamic::Create(Base,Mesh);
                    Foam->SetVectorParameterValue(TEXT("Color"),FLinearColor(.35f,.77f,.80f));
                    Mesh->SetMaterial(0,Foam);
                }
                FHexShipWake Wake;Wake.Actor=WakeActor;Wake.SampleClock=1;
                ShipWakes.Add(Key,MoveTemp(Wake));
            }
        }
        UnitMotions.Add(Key,MoveTemp(Motion));SetActorTickEnabled(true);
    }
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
    Http->OnProcessRequestComplete().BindWeakLambda(this,[this,bWorld,Route](FHttpRequestPtr R,FHttpResponsePtr S,bool Ok)
    {
        if(Route==TEXT("/planet")){bBusy=false;ReceivePlanet(S,Ok);}
        else Receive(R,S,Ok,bWorld);
    });
    if(!Http->ProcessRequest()){bBusy=false;SetFeedback(TEXT("Could not contact the game engine."));}
}
void AHexLandRuntimeWorld::SetFeedback(const FString& Text)
{
    Feedback=Text;
    FeedbackUntil=GetWorld()?GetWorld()->GetTimeSeconds()+5.0:0;
}
FString AHexLandRuntimeWorld::GetFeedback() const
{
    return GetWorld()&&GetWorld()->GetTimeSeconds()<FeedbackUntil?Feedback:FString();
}
void AHexLandRuntimeWorld::Receive(FHttpRequestPtr Request,FHttpResponsePtr Response,bool bSuccess,bool bWorld)
{
    bBusy=false;
    TSharedPtr<FJsonObject> Data;
    if(!bSuccess||!Response.IsValid()||Response->GetResponseCode()!=200||
       !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Response->GetContentAsString()),Data)||!Data.IsValid())
    {
        FString Reason=TEXT("Bridge unavailable. Check the local game engine.");
        TSharedPtr<FJsonObject> ErrorData;
        if(Response.IsValid()&&FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Response->GetContentAsString()),ErrorData)&&ErrorData.IsValid())
            ErrorData->TryGetStringField(TEXT("error"),Reason);
        SetFeedback(Reason);
        UE_LOG(LogTemp,Warning,TEXT("HexLand bridge request failed: %s"),Response.IsValid()?*Response->GetContentAsString():TEXT("No response"));
        if(FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeFullMatchTest")))FPlatformMisc::RequestExit(false);
        return;
    }
    FeedbackUntil=0;
    CancelTargeting();
    if(bWorld)
    {
        FString Schema;
        if(!Data->TryGetStringField(TEXT("schema"),Schema)||Schema!=TEXT("hexland-runtime-v1"))
        {
            UE_LOG(LogTemp,Error,TEXT("Unsupported HexLand runtime contract"));
            return;
        }
        // Only replace the old scene after the new map has been accepted.
        for(auto& Actor:Managed)if(Actor)Actor->Destroy();
        Managed.Reset();
        for(auto& Entry:TerrainTiles)if(Entry.Value)Entry.Value->Destroy();
        TerrainTiles.Reset();
        TravelingRobber.Reset();bHasRobberHeading=false;UnitMotions.Reset();ClearShipWakes();UnitHeadings.Reset();UnitClips.Reset();SetActorTickEnabled(false);
        if(PlanetActor){PlanetActor->Destroy();PlanetActor=nullptr;}
        for(auto& Entry:Construction)if(Entry.Value)Entry.Value->Destroy();
        Construction.Reset();
        for(auto& Component:Vegetation)if(Component)Component->DestroyComponent();
        Vegetation.Reset();
        ProductionLabels.Reset();
        PortLabels.Reset();
        bSelected=false;
        Session=Data->GetStringField(TEXT("id"));
        const TSharedPtr<FJsonObject>* Anchor=nullptr;
        GlobeRadius=Data->TryGetObjectField(TEXT("globeAnchor"),Anchor)?
            (*Anchor)->GetNumberField(TEXT("radius")):0;
        GenerateTerrain(Data);
        const TSharedPtr<FJsonObject>* Bounds=nullptr;
        if(Data->TryGetObjectField(TEXT("cameraBounds"),Bounds))
        {
            CreateClouds(*Bounds,int32(Data->GetNumberField(TEXT("seed"))));
            if(auto* Pawn=Cast<AHexLandExplorer>(UGameplayStatics::GetPlayerPawn(GetWorld(),0)))
                Pawn->FitBoard(FVector((*Bounds)->GetNumberField(TEXT("x"))*1000,-(*Bounds)->GetNumberField(TEXT("y"))*1000,250),
                    FVector((*Bounds)->GetNumberField(TEXT("extentX"))*1000,(*Bounds)->GetNumberField(TEXT("extentY"))*1000,0));
        }
    }
    if(const TArray<TSharedPtr<FJsonValue>>* Revealed;Data->TryGetArrayField(TEXT("revealedTerrain"),Revealed))
        UpdateTerrainTiles(*Revealed);
    Reconcile(Data);
    BeginUnitMotions(Data);
    if(!bMissionCaptureRequested&&FParse::Param(FCommandLine::Get(),TEXT("HexMissionCapture")))
    {
        if(const TArray<TSharedPtr<FJsonValue>>* Units;Data->TryGetArrayField(TEXT("units"),Units))
            for(const auto& Unit:*Units)
                if(Unit->AsObject()->GetStringField(TEXT("id")).StartsWith(TEXT("mission:")))
                {
                    bMissionCaptureRequested=true;
                    if(FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeFullMatchTest")))
                    {
                        if(auto* Pawn=Cast<AHexLandExplorer>(UGameplayStatics::GetPlayerPawn(GetWorld(),0)))
                            Pawn->FocusReview(PointObject(Unit->AsObject()));
                        TWeakObjectPtr<AHexLandRuntimeWorld> Weak(this);
                        FTimerHandle Capture,Resume;
                        GetWorldTimerManager().SetTimer(Capture,FTimerDelegate::CreateLambda([]()
                        {FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/TEXT("HexMissionVisual.png"),false,false);}),1,false);
                        GetWorldTimerManager().SetTimer(Resume,FTimerDelegate::CreateLambda([Weak]()
                        {if(Weak.IsValid())Weak->AdvanceTest();}),2,false);
                        return;
                    }
                    break;
                }
    }
    bool bSaved=false;
    if(Data->TryGetBoolField(TEXT("saved"),bSaved)&&bSaved)StatusLine=TEXT("Quick save complete  |  ")+StatusLine;
    UE_LOG(LogTemp,Display,TEXT("HexLand runtime reconciled %d legal targets"),Targets.Num());
    if(FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeTest"))||
       FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeMatchTest"))||
       FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeFullMatchTest"))||
       FParse::Param(FCommandLine::Get(),TEXT("HexShipMotionTest"))||
       FParse::Param(FCommandLine::Get(),TEXT("HexKnightMotionTest"))||
       FParse::Param(FCommandLine::Get(),TEXT("HexPairTest"))||
       FParse::Param(FCommandLine::Get(),TEXT("HexTargetingTest"))) AdvanceTest();
    if(bWorld&&FParse::Param(FCommandLine::Get(),TEXT("HexPlanetCapture")))
    {
        TWeakObjectPtr<AHexLandRuntimeWorld> Weak(this);
        FTimerHandle Handle;
        GetWorldTimerManager().SetTimer(Handle,FTimerDelegate::CreateLambda([Weak]()
        {
            if(!Weak.IsValid())return;
            if(auto* Pawn=Cast<AHexLandExplorer>(UGameplayStatics::GetPlayerPawn(Weak->GetWorld(),0)))
                for(int32 I=0;I<4;I++)Pawn->CycleView();
        }),2,false);
    }
    if(bWorld&&FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeCapture")))
    {
        const bool Ground=FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeGround"));
        FVector CaptureCenter=FVector::ZeroVector,CaptureExtent=FVector::ZeroVector;
        const TSharedPtr<FJsonObject>* CaptureBounds=nullptr;
        if(Data->TryGetObjectField(TEXT("cameraBounds"),CaptureBounds))
        {
            CaptureCenter=FVector((*CaptureBounds)->GetNumberField(TEXT("x"))*1000,-(*CaptureBounds)->GetNumberField(TEXT("y"))*1000,250);
            CaptureExtent=FVector((*CaptureBounds)->GetNumberField(TEXT("extentX"))*1000,(*CaptureBounds)->GetNumberField(TEXT("extentY"))*1000,0);
        }
        TWeakObjectPtr<AHexLandRuntimeWorld> Weak(this);
        FTimerHandle Handle;
        GetWorldTimerManager().SetTimer(Handle,FTimerDelegate::CreateLambda([Weak,Ground,CaptureCenter,CaptureExtent]()
        {
            if(!Weak.IsValid()) return;
            // The bridge can respond before possession. Lock the comparison
            // camera after the world and pawn exist, before taking the image.
            if(!Ground && CaptureExtent.SizeSquared()>0)
                if(auto* Pawn=Cast<AHexLandExplorer>(UGameplayStatics::GetPlayerPawn(Weak->GetWorld(),0)))
                    Pawn->FitBoard(CaptureCenter,CaptureExtent);
            if(Ground&&FParse::Param(FCommandLine::Get(),TEXT("HexRiverBankFocus")))
            {
                // Seed-123 rivers fixture only: lock the near-bank material diagnostic
                // rather than interactively moving the player into a crop field.
                const FVector Location(-1950,-150,459),Target(-1360,-640,125);
                if(APlayerController* PC=Weak->GetWorld()->GetFirstPlayerController())
                    if(auto* Camera=Weak->GetWorld()->SpawnActor<ACameraActor>(Location,(Target-Location).Rotation()))
                    {
                        Camera->GetCameraComponent()->SetFieldOfView(57.2f);
                        PC->SetViewTarget(Camera);
                    }
            }
            else if(Ground)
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
                if(APlayerController* PC=Weak->GetWorld()->GetFirstPlayerController())
                    if(APlayerCameraManager* Camera=PC->PlayerCameraManager)
                    {
                        const FMinimalViewInfo& View=Camera->GetCameraCacheView();
                        const FVector L=Camera->GetCameraLocation();
                        const FRotator R=Camera->GetCameraRotation();
                        auto Json=MakeShared<FJsonObject>();
                        auto Triple=[](double A,double B,double C)
                        {
                            TArray<TSharedPtr<FJsonValue>> V;
                            V.Add(MakeShared<FJsonValueNumber>(A)); V.Add(MakeShared<FJsonValueNumber>(B)); V.Add(MakeShared<FJsonValueNumber>(C));
                            return V;
                        };
                        Json->SetArrayField(TEXT("position"),Triple(L.X,L.Y,L.Z));
                        Json->SetArrayField(TEXT("rotationPitchYawRoll"),Triple(R.Pitch,R.Yaw,R.Roll));
                        Json->SetStringField(TEXT("projection"),View.ProjectionMode==ECameraProjectionMode::Orthographic?TEXT("orthographic"):TEXT("perspective"));
                        Json->SetNumberField(TEXT("fov"),View.FOV);
                        Json->SetNumberField(TEXT("orthoWidth"),View.OrthoWidth);
                        if(GEngine && GEngine->GameViewport && GEngine->GameViewport->Viewport)
                        {
                            const FIntPoint Size=GEngine->GameViewport->Viewport->GetSizeXY();
                            TArray<TSharedPtr<FJsonValue>> V;
                            V.Add(MakeShared<FJsonValueNumber>(Size.X)); V.Add(MakeShared<FJsonValueNumber>(Size.Y));
                            Json->SetArrayField(TEXT("viewport"),V);
                        }
                        FString Output;
                        auto Writer=TJsonWriterFactory<>::Create(&Output);
                        FJsonSerializer::Serialize(Json,Writer);
                        FFileHelper::SaveStringToFile(Output,*FPaths::ChangeExtension(Name,TEXT("camera.json")));
                    }
                FScreenshotRequest::RequestScreenshot(Name,false,false);
            }),2,false);
        }),2,false);
    }
}
// The study is opt-in until matched visual review approves it.
static UMaterialInterface* LayeredGroundMaterial()
{
    if(FParse::Param(FCommandLine::Get(),TEXT("HexGroundStudy")))
        if(auto* Study=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/HexLand/GroundStudy/M_ground_study")))
            return Study;
    return LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Ground/M_layered"));
}
void AHexLandRuntimeWorld::GenerateTerrain(const TSharedPtr<FJsonObject>& Data)
{
    ++TerrainBuildCount;
    const TSharedPtr<FJsonObject>* WaterSurfaceData=nullptr;
    const bool CurvedWater=Data->TryGetObjectField(TEXT("waterSurface"),WaterSurfaceData);
    const bool HasWater=CurvedWater||Data->TryGetObjectField(TEXT("coastalWaterSurface"),WaterSurfaceData);
    if(OceanActor)OceanActor->SetActorHiddenInGame(CurvedWater);
    if(HasWater)
    {
        TArray<FVector> Vertices,Normals;
        TArray<int32> Triangles;
        TArray<FVector2D> UV;
        TArray<FProcMeshTangent> Tangents;
        for(const auto& V:(*WaterSurfaceData)->GetArrayField(TEXT("vertices")))
        {
            FVector P=Point(V->AsArray());Vertices.Add(P);UV.Add(FVector2D(P.X/1000,P.Y/1000));
        }
        for(const auto& V:(*WaterSurfaceData)->GetArrayField(TEXT("triangles")))
        {
            const auto& T=V->AsArray();
            // Board-to-Unreal reflection already reverses the winding, as for terrain.
            Triangles.Append({int32(T[0]->AsNumber()),int32(T[1]->AsNumber()),int32(T[2]->AsNumber())});
        }
        UKismetProceduralMeshLibrary::CalculateTangentsForMesh(Vertices,Triangles,UV,Normals,Tangents);
        if(auto* Actor=GetWorld()->SpawnActor<AActor>())
        {
            auto* Mesh=NewObject<UProceduralMeshComponent>(Actor);
            Actor->SetRootComponent(Mesh);Actor->AddInstanceComponent(Mesh);Mesh->RegisterComponent();
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            TArray<FLinearColor> Colors;
            if(const TArray<TSharedPtr<FJsonValue>>* Tint;(*WaterSurfaceData)->TryGetArrayField(TEXT("colors"),Tint))
                for(const auto& V:*Tint)
                {
                    const auto& C=V->AsArray();
                    if(C.Num()>=3)Colors.Add(FLinearColor(C[0]->AsNumber(),C[1]->AsNumber(),C[2]->AsNumber(),1));
                }
            Mesh->CreateMeshSection_LinearColor(0,Vertices,Triangles,Normals,UV,Colors,Tangents,false,false);
            UMaterialInterface* Mat=nullptr;
            if(Colors.Num()==Vertices.Num()&&!FParse::Param(FCommandLine::Get(),TEXT("HexLegacyWater")))
                if(auto* Base=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/HexLand/WaterStudy/M_ocean_coastal")))
                {
                    auto* Instance=UMaterialInstanceDynamic::Create(Base,Mesh);
                    Instance->SetScalarParameterValue(TEXT("VertexTint"),1);
                    Mat=Instance;
                }
            if(FParse::Param(FCommandLine::Get(),TEXT("HexOceanStudy")))
                if(!Mat)Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/HexLand/WaterStudy/M_ocean_study"));
            if(!Mat)Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Ground/M_water"));
            if(Mat)Mesh->SetMaterial(0,Mat);
            Managed.Add(Actor);
        }
    }
    const TArray<TSharedPtr<FJsonValue>>* Tiles;
    if(!Data->TryGetArrayField(TEXT("terrain"),Tiles)) return;
    UpdateTerrainTiles(*Tiles);
    // Reuse the canonical continuous coast ribbon, including rounded corners.
    for(const FString& ShoreName:{FString(TEXT("shoreline")),FString(TEXT("shoreLand"))})
    {
        const TSharedPtr<FJsonObject>* Shore=nullptr;
        if(!Data->TryGetObjectField(ShoreName,Shore))continue;
        TArray<FVector> Vertices,Normals;
        TArray<FVector2D> UV;
        TArray<FLinearColor> Colors;
        TArray<int32> Triangles;
        TArray<FProcMeshTangent> Tangents;
        for(const auto& V:(*Shore)->GetArrayField(TEXT("vertices")))
        {
            FVector P=Point(V->AsArray());Vertices.Add(P);UV.Add(FVector2D(P.X/1000,P.Y/1000));
        }
        for(const auto& V:(*Shore)->GetArrayField(TEXT("colors")))
        {
            const auto& C=V->AsArray();
            Colors.Add(FLinearColor(C[0]->AsNumber(),C[1]->AsNumber(),C[2]->AsNumber(),1));
        }
        const auto& ShoreIndices=(*Shore)->GetArrayField(TEXT("indices"));
        for(int32 I=0;I+2<ShoreIndices.Num();I+=3)
        {
            Triangles.Add(int32(ShoreIndices[I]->AsNumber()));
            Triangles.Add(int32(ShoreIndices[I+2]->AsNumber()));
            Triangles.Add(int32(ShoreIndices[I+1]->AsNumber()));
        }
        UKismetProceduralMeshLibrary::CalculateTangentsForMesh(Vertices,Triangles,UV,Normals,Tangents);
        if(auto* Actor=GetWorld()->SpawnActor<AActor>())
        {
            auto* Mesh=NewObject<UProceduralMeshComponent>(Actor);
            Actor->SetRootComponent(Mesh);Actor->AddInstanceComponent(Mesh);Mesh->RegisterComponent();
            Mesh->CreateMeshSection_LinearColor(0,Vertices,Triangles,Normals,UV,Colors,Tangents,false,false);
            Mesh->SetMaterial(0,LayeredGroundMaterial());
            Managed.Add(Actor);
        }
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
            // Leave the historical branch exactly as-is unless an acquired material
            // is explicitly selected and resolves; banks contain vertices absent
            // from Water, so their tangent frame must be evaluated independently.
            const bool StoneStudy=FParse::Param(FCommandLine::Get(),TEXT("HexRiverBankStone"));
            const bool MudStudy=FParse::Param(FCommandLine::Get(),TEXT("HexRiverBankMud"));
            UMaterialInterface* BankCandidate=nullptr;
            if(StoneStudy!=MudStudy)
            {
                const TCHAR* Path=StoneStudy?
                    TEXT("/Game/HexLand/RiverBankStudy/river_small_rocks/M_bank"):
                    TEXT("/Game/HexLand/RiverBankStudy/brown_mud_rocks_01/M_bank");
                BankCandidate=LoadObject<UMaterialInterface>(nullptr,Path);
                UE_LOG(LogTemp,Display,TEXT("Hex river bank candidate %s resolved=%d"),Path,BankCandidate!=nullptr);
            }
            if(BankCandidate)
            {
                TArray<FVector> BankNormals;
                TArray<FProcMeshTangent> BankTangents;
                UKismetProceduralMeshLibrary::CalculateTangentsForMesh(Vertices,Banks,UV,BankNormals,BankTangents);
                Mesh->CreateMeshSection(1,Vertices,Banks,BankNormals,UV,TArray<FColor>(),BankTangents,false);
                Mesh->SetMaterial(1,BankCandidate);
            }
            else
            {
                Mesh->CreateMeshSection(1,Vertices,Banks,Normals,UV,TArray<FColor>(),Tangents,false);
                if(auto* Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Ground/M_clay"))) Mesh->SetMaterial(1,Mat);
            }
            if(auto* Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Surfaces/M_river"))) Mesh->SetMaterial(0,Mat);
            Managed.Add(Actor);
        }
    }
    const TArray<TSharedPtr<FJsonValue>>* Trees;
    if(Data->TryGetArrayField(TEXT("vegetation"),Trees))
    {
        for(const FString Species:{FString(TEXT("oak")),FString(TEXT("pine")),FString(TEXT("birch"))})
        {
            const bool GroveStudy=!FParse::Param(FCommandLine::Get(),TEXT("HexLegacyWoodland")) && !FParse::Param(FCommandLine::Get(),TEXT("HexWoodlandStudy"));
            const bool RequestedStudy=GroveStudy||FParse::Param(FCommandLine::Get(),TEXT("HexWoodlandStudy"));
            UMaterialInterface* StudyMaterial=RequestedStudy?
                LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/HexLand/GroveStudy/M_woodland_parity")):nullptr;
            UStaticMesh* Asset=StudyMaterial&&GroveStudy?
                LoadObject<UStaticMesh>(nullptr,*(TEXT("/Game/HexLand/GroveStudy/")+Species+TEXT("_parity"))):nullptr;
            if(!Asset&&StudyMaterial)
                Asset=LoadObject<UStaticMesh>(nullptr,*(TEXT("/Game/HexLand/WoodlandStudy/")+Species+TEXT("_study")));
            const bool UsingStudy=Asset!=nullptr;
            if(!Asset)Asset=LoadObject<UStaticMesh>(nullptr,*(TEXT("/Game/Generated/Woodland/")+Species));
            if(!Asset)continue;
            auto* Component=NewObject<UHierarchicalInstancedStaticMeshComponent>(this);
            AddInstanceComponent(Component);
            Component->SetupAttachment(RootComponent);
            Component->RegisterComponent();
            Vegetation.Add(Component);
            Component->SetStaticMesh(Asset);
            if(UsingStudy)Component->SetMaterial(0,StudyMaterial);
            else
            {
                if(auto* Wood=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Ground/M_bark")))
                    Component->SetMaterial(0,Wood);
                if(auto* Leaf=LoadObject<UMaterialInterface>(nullptr,Species==TEXT("pine")?TEXT("/Game/Generated/Ground/M_pine"):TEXT("/Game/Generated/Ground/M_leaves")))
                    Component->SetMaterial(1,Leaf);
            }
            const double Height=FMath::Max(1.0,2.0*Asset->GetBounds().BoxExtent.Z);
            const double Radius=FMath::Max(1.0,FMath::Max(Asset->GetBounds().BoxExtent.X,Asset->GetBounds().BoxExtent.Y));
            for(const auto& V:*Trees)
            {
                auto O=V->AsObject();
                if(O->GetStringField(TEXT("species"))!=Species) continue;
                const float Scale=O->GetNumberField(TEXT("height"))*1000/Height;
                const FQuat Rotation=SurfaceRotation(O).Quaternion()*FRotator(0,-FMath::RadiansToDegrees(O->GetNumberField(TEXT("rotation"))),0).Quaternion();
                const float Width=O->HasField(TEXT("radius"))?O->GetNumberField(TEXT("radius"))*1000/Radius:Scale;
                FTransform Transform(Rotation,PointObject(O),FVector(Width,Width,Scale));
                Component->AddInstance(Transform);
            }
        }
    }
    // Batch the production crop and grass geometry into two non-colliding meshes.
    const TSharedPtr<FJsonObject>* Prototypes=nullptr;
    const TArray<TSharedPtr<FJsonValue>>* Decorations=nullptr;
    if(Data->TryGetObjectField(TEXT("prototypes"),Prototypes)&&Data->TryGetArrayField(TEXT("decorations"),Decorations))
    {
        const bool CropStudy=FParse::Param(FCommandLine::Get(),TEXT("HexCropStudy"));
        for(const FString Kind:{FString(TEXT("wheat")),FString(TEXT("grass")),FString(TEXT("rock"))})
        {
            auto Prototype=(*Prototypes)->GetObjectField(Kind);
            const auto& PV=Prototype->GetArrayField(TEXT("vertices"));
            const auto& PC=Prototype->GetArrayField(TEXT("colors"));
            const auto& PrototypeIndices=Prototype->GetArrayField(TEXT("indices"));
            TArray<FVector> Vertices,Normals;
            TArray<FVector2D> UV;
            TArray<FLinearColor> Colors;
            TArray<int32> Indices;
            TArray<FProcMeshTangent> Tangents;
            for(const auto& Value:*Decorations)
            {
                auto O=Value->AsObject();
                if(O->GetStringField(TEXT("kind"))!=Kind)continue;
                const double Angle=O->GetNumberField(TEXT("rotation")),Scale=O->GetNumberField(TEXT("scale"));
                const double Height=O->GetNumberField(TEXT("height"))*(CropStudy&&Kind==TEXT("wheat")?.45:1.0);
                const double C=FMath::Cos(Angle),S=FMath::Sin(Angle);
                const FVector Origin=PointObject(O);
                const int32 Offset=Vertices.Num();
                for(int32 I=0;I<PV.Num();I++)
                {
                    const auto& P=PV[I]->AsArray();
                    const double X=P[0]->AsNumber()*Scale,Y=P[1]->AsNumber()*Scale;
                    FVector V=Origin+FVector((X*C-Y*S)*1000,-(X*S+Y*C)*1000,P[2]->AsNumber()*Height*1000);
                    Vertices.Add(V);UV.Add(FVector2D(V.X/1000,V.Y/1000));
                    const auto& Col=PC[I]->AsArray();
                    const TArray<TSharedPtr<FJsonValue>>* Tint=nullptr;
                    if(O->TryGetArrayField(TEXT("tint"),Tint)&&Tint->Num()>=3)
                        Colors.Add(FLinearColor((*Tint)[0]->AsNumber(),(*Tint)[1]->AsNumber(),(*Tint)[2]->AsNumber(),1));
                    else Colors.Add(FLinearColor(Col[0]->AsNumber()*.60f,Col[1]->AsNumber()*.60f,Col[2]->AsNumber()*.60f,1));
                }
                for(int32 I=0;I+2<PrototypeIndices.Num();I+=3)
                {
                    int32 A=Offset+PrototypeIndices[I]->AsNumber(),B=Offset+PrototypeIndices[I+1]->AsNumber(),CIndex=Offset+PrototypeIndices[I+2]->AsNumber();
                    // The two-sided foliage material handles back faces without
                    // cancelling the vertex normals with reversed triangles.
                    Indices.Append({A,CIndex,B});
                }
            }
            if(Vertices.Num()==0)continue;
            UKismetProceduralMeshLibrary::CalculateTangentsForMesh(Vertices,Indices,UV,Normals,Tangents);
            auto* Actor=GetWorld()->SpawnActor<AActor>();
            if(!Actor)continue;
            auto* Mesh=NewObject<UProceduralMeshComponent>(Actor);
            Actor->SetRootComponent(Mesh);Actor->AddInstanceComponent(Mesh);Mesh->RegisterComponent();
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Mesh->CreateMeshSection_LinearColor(0,Vertices,Indices,Normals,UV,Colors,Tangents,false,false);
            UMaterialInterface* CropMaterial=nullptr;
            if(Kind!=TEXT("rock"))
                CropMaterial=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/HexLand/VegetationStudy/M_crop_study"));
            if(!CropMaterial)CropMaterial=LayeredGroundMaterial();
            if(CropMaterial)Mesh->SetMaterial(0,CropMaterial);
            Managed.Add(Actor);
        }
    }
    Floor->SetCollisionEnabled(ECollisionEnabled::NoCollision);
}
void AHexLandRuntimeWorld::UpdateTerrainTiles(const TArray<TSharedPtr<FJsonValue>>& Tiles)
{
    for(const auto& Value:Tiles)
    {
        auto Tile=Value->AsObject();
        const FString TileId=Tile->GetStringField(TEXT("id"));
        if(auto* Previous=TerrainTiles.Find(TileId))
        {if(*Previous)(*Previous)->Destroy();TerrainTiles.Remove(TileId);}
        const FString Biome=Tile->GetStringField(TEXT("biome"));
        if(Biome==TEXT("fog"))
        {
            // Unknown cells expose only their public footprint. Cloud layers
            // have no collision and never reveal the concealed terrain.
            const FVector Center=Point(Tile->GetArrayField(TEXT("vertices"))[0]->AsArray());
            auto* Actor=GetWorld()->SpawnActor<AActor>();
            if(!Actor)continue;
            auto* Root=NewObject<USceneComponent>(Actor);
            Actor->SetRootComponent(Root);Actor->AddInstanceComponent(Root);Root->RegisterComponent();
            Actor->SetActorLocation(Center);
            auto* Plane=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Plane"));
            const int32 Variants[]={13,47,89};
            for(int32 I=0;I<3&&Plane;I++)
            {
                const FString Path=FString::Printf(TEXT("/Game/HexLand/Atmosphere/M_cloud_%d"),Variants[I]);
                auto* Material=LoadObject<UMaterialInterface>(nullptr,*Path);
                if(!Material)continue;
                auto* Puff=NewObject<UStaticMeshComponent>(Actor);
                Puff->SetMobility(EComponentMobility::Movable);
                Puff->SetupAttachment(Root);Actor->AddInstanceComponent(Puff);Puff->RegisterComponent();
                Puff->SetStaticMesh(Plane);Puff->SetMaterial(0,Material);
                Puff->SetCollisionEnabled(ECollisionEnabled::NoCollision);Puff->SetCastShadow(false);
                const FVector Offsets[]={FVector(-230,100,70),FVector(260,-100,110),FVector(0,190,150)};
                Puff->SetRelativeLocation(Offsets[I]);
                Puff->SetRelativeRotation(FRotator(0,I*23-15,0));
                Puff->SetRelativeScale3D(FVector(17,13,1));
            }
            TerrainTiles.Add(TileId,Actor);
            continue;
        }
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
        // Production mountain normals blend the analytic slope with each face.
        // Preserve them across the coordinate-system conversion.
        if(const TArray<TSharedPtr<FJsonValue>>* SourceNormals;
           Tile->TryGetArrayField(TEXT("normals"),SourceNormals)&&SourceNormals->Num()==Vertices.Num())
        {
            Normals.Reset();
            for(const auto& NormalValue:*SourceNormals)
            {
                const auto& N=NormalValue->AsArray();
                Normals.Add(FVector(N[0]->AsNumber(),-N[1]->AsNumber(),N[2]->AsNumber()));
            }
        }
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
        if(Biome==TEXT("mountain")&&Colors.Num()==Vertices.Num()&&
           FParse::Param(FCommandLine::Get(),TEXT("HexMountainStudy")))
        {
            // Blend each triangle's plane into the smooth terrain normals to
            // retain the faceted, eroded rock faces of the source artwork.
            TArray<FVector> FacetedVertices,FacetedNormals;
            TArray<FVector2D> FacetedUV;
            TArray<FLinearColor> FacetedColors;
            TArray<int32> FacetedIndices;
            TArray<FProcMeshTangent> FacetedTangents;
            for(int32 I=0;I+2<Triangles.Num();I+=3)
            {
                const int32 A=Triangles[I],B=Triangles[I+1],C=Triangles[I+2];
                FVector Face=FVector::CrossProduct(Vertices[B]-Vertices[A],Vertices[C]-Vertices[A]).GetSafeNormal();
                if(FVector::DotProduct(Face,Normals[A])<0)Face=-Face;
                for(const int32 Index:{A,B,C})
                {
                    FacetedIndices.Add(FacetedVertices.Num());
                    FacetedVertices.Add(Vertices[Index]);FacetedUV.Add(UV[Index]);FacetedColors.Add(Colors[Index]);
                    FacetedNormals.Add(FMath::Lerp(Normals[Index],Face,.42).GetSafeNormal());
                    FacetedTangents.Add(Tangents[Index]);
                }
            }
            Vertices=MoveTemp(FacetedVertices);Normals=MoveTemp(FacetedNormals);UV=MoveTemp(FacetedUV);
            Colors=MoveTemp(FacetedColors);Triangles=MoveTemp(FacetedIndices);Tangents=MoveTemp(FacetedTangents);
        }
        Mesh->CreateMeshSection_LinearColor(0,Vertices,Triangles,Normals,UV,Colors,Tangents,true,false);
        if(Biome==TEXT("lake"))
        {
            // The continuous ocean surface supplies the water appearance.
            // Keep the invisible tile collision for selection.
            Mesh->SetVisibility(false);
            TerrainTiles.Add(TileId,Actor);
            continue;
        }
        double Number=0;
        if(Tile->TryGetNumberField(TEXT("number"),Number))
            ProductionLabels.Emplace(Vertices[0]+FVector(0,0,30),int32(Number));
        UMaterialInterface* Mat=nullptr;
        // The web material registry's original SVG texture and influence
        // are shared by biome, with the native vertex pigments underneath.
        if(Colors.Num())
            Mat=LoadObject<UMaterialInterface>(nullptr,*(TEXT("/Game/HexLand/WebGround/MI_")+Biome));
        if(!Mat&&Colors.Num()) Mat=LayeredGroundMaterial();
        if(!Mat) Mat=LoadObject<UMaterialInterface>(nullptr,*(TEXT("/Game/Generated/Ground/M_")+Biome));
        if(!Mat) Mat=LoadObject<UMaterialInterface>(nullptr,*(TEXT("/Game/Generated/Surfaces/M_")+Biome));
        if(Mat) Mesh->SetMaterial(0,Mat);
        TerrainTiles.Add(TileId,Actor);
    }
}
void AHexLandRuntimeWorld::Reconcile(const TSharedPtr<FJsonObject>& Data)
{
    // Preserve unaffected actors and terrain across authoritative updates.
    TArray<FLinearColor> OwnerColors={FLinearColor(.06,.24,.8),FLinearColor(.8,.32,.04),
        FLinearColor(.65,.08,.17),FLinearColor(.36,.12,.65)};
    const TArray<TSharedPtr<FJsonValue>>* PlayerColors=nullptr;
    if(Data->TryGetArrayField(TEXT("playerColors"),PlayerColors)&&PlayerColors->Num())
    {
        OwnerColors.Reset();
        for(const auto& Color:*PlayerColors)
            OwnerColors.Add(FLinearColor(FColor::FromHex(Color->AsString())));
    }
    const auto OwnerColor=[&OwnerColors](int32 Index){return OwnerColors[Index%OwnerColors.Num()];};
    TSet<FString> Wanted;
    auto Place=[this,&Wanted](const FString& Key,UStaticMesh* Mesh,FVector Position,FVector Scale,FRotator Rotation)
    {
        if(!Mesh) return;
        Wanted.Add(Key);
        AStaticMeshActor* A=Cast<AStaticMeshActor>(Construction.FindRef(Key));
        if(!A)
        {
            if(AActor* Previous=Construction.FindRef(Key)){Previous->Destroy();Construction.Remove(Key);}
            A=GetWorld()->SpawnActor<AStaticMeshActor>(Position,Rotation);
            if(!A) return;
            A->GetStaticMeshComponent()->SetMobility(EComponentMobility::Movable);
            Construction.Add(Key,A);
        }
        if(A->GetStaticMeshComponent()->GetStaticMesh()!=Mesh)
        {
            A->GetStaticMeshComponent()->EmptyOverrideMaterials();
            A->GetStaticMeshComponent()->SetStaticMesh(Mesh);
        }
        A->SetActorLocationAndRotation(Position,Rotation);
        A->SetActorScale3D(Scale);
        if(Key.StartsWith(TEXT("road:")))
            if(auto* Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Ground/M_clay")))
                A->GetStaticMeshComponent()->SetMaterial(0,Mat);
    };
    for(const auto& V:Data->GetArrayField(TEXT("structures")))
    {
        auto O=V->AsObject();
        bool City=O->GetNumberField(TEXT("level"))>1;
        const FString Key=TEXT("structure:")+O->GetStringField(TEXT("nodeId"));
        double Owner=0;
        if(O->TryGetNumberField(TEXT("ownerIndex"),Owner)&&Owner>=0)
        {
            const FVector Pos=PointObject(O)+FVector(0,0,8);
            const FString MarkerKey=Key+TEXT(":ownership");
            Place(MarkerKey,LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cylinder")),Pos,FVector(5.7,5.7,.10),FRotator::ZeroRotator);
            if(auto* Marker=Cast<AStaticMeshActor>(Construction.FindRef(MarkerKey)))
            {
                auto* Component=Marker->GetStaticMeshComponent();
                if(!Component->GetMaterial(0)||!Component->GetMaterial(0)->IsA<UMaterialInstanceDynamic>())
                    if(auto* Base=LoadObject<UMaterialInterface>(nullptr,TEXT("/Engine/BasicShapes/BasicShapeMaterial")))
                        Component->SetMaterial(0,UMaterialInstanceDynamic::Create(Base,Component));
                if(auto* Material=Cast<UMaterialInstanceDynamic>(Component->GetMaterial(0)))
                    Material->SetVectorParameterValue(TEXT("Color"),OwnerColor(int32(Owner)));
            }
        }

        FString AssetPath;
        O->TryGetStringField(TEXT("asset"),AssetPath);
        UObject* AssetObject=AssetPath.IsEmpty()?nullptr:LoadObject<UObject>(nullptr,*AssetPath);
        if(FParse::Param(FCommandLine::Get(),TEXT("HexMaterialTest")))
            UE_LOG(LogTemp,Display,TEXT("HexMaterial asset requested=%s loaded=%s"),*AssetPath,*GetPathNameSafe(AssetObject));
        if(auto* Skeletal=Cast<USkeletalMesh>(AssetObject))
        {
            Wanted.Add(Key);
            AActor* A=Construction.FindRef(Key);
            USkeletalMeshComponent* Component=A?Cast<USkeletalMeshComponent>(A->GetRootComponent()):nullptr;
            if(!Component)
            {
                if(A){A->Destroy();Construction.Remove(Key);}
                A=GetWorld()->SpawnActor<AActor>();
                if(!A)continue;
                Component=NewObject<USkeletalMeshComponent>(A);
                A->SetRootComponent(Component);A->AddInstanceComponent(Component);Component->RegisterComponent();
                Construction.Add(Key,A);
            }
            if(Component->GetSkeletalMeshAsset()!=Skeletal)
            {
                Component->EmptyOverrideMaterials();
                Component->SetSkeletalMesh(Skeletal);
                FString Clip;O->TryGetStringField(TEXT("animation"),Clip);
                if(!Clip.IsEmpty())if(auto* Anim=LoadObject<UAnimSequence>(nullptr,*Clip))Component->PlayAnimation(Anim,true);
            }
            if(Owner>=0)TintOwnership(Component,int32(Owner),OwnerColor(int32(Owner)));
            const float Scale=(City?1050.f:720.f)/FMath::Max(1.f,Skeletal->GetBounds().BoxExtent.GetMax()*2);
            A->SetActorLocationAndRotation(PointObject(O),SurfaceRotation(O));A->SetActorScale3D(FVector(Scale));
            continue;
        }
        auto* Mesh=Cast<UStaticMesh>(AssetObject);
        if(!Mesh)Mesh=LoadObject<UStaticMesh>(nullptr,City?TEXT("/Game/Generated/Preview/city"):TEXT("/Game/Generated/Preview/village"));
        if(!Mesh) continue;
        const float Scale=(City?1050.f:720.f)/FMath::Max(1.f,Mesh->GetBounds().BoxExtent.GetMax()*2);
        Place(Key,Mesh,PointObject(O),FVector(Scale),SurfaceRotation(O));
        // Preserve imported textures and material response on ownership slots.
        if(auto* Building=Cast<AStaticMeshActor>(Construction.FindRef(Key)))
            if(Owner>=0)
            {
                auto* Component=Building->GetStaticMeshComponent();
                if(FParse::Param(FCommandLine::Get(),TEXT("HexLegacyOwnership")))
                {
                    const auto& Slots=Mesh->GetStaticMaterials();
                    for(int32 I=0;I<Slots.Num();I++)
                    {
                        if(!Slots[I].MaterialSlotName.ToString().ToLower().Contains(TEXT("owner")))continue;
                        auto* Material=Cast<UMaterialInstanceDynamic>(Component->GetMaterial(I));
                        if(!Material)
                            if(auto* Base=LoadObject<UMaterialInterface>(nullptr,TEXT("/Engine/BasicShapes/BasicShapeMaterial")))
                            {
                                Material=UMaterialInstanceDynamic::Create(Base,Component);
                                Component->SetMaterial(I,Material);
                            }
                        if(Material)Material->SetVectorParameterValue(TEXT("Color"),OwnerColor(int32(Owner)));
                    }
                }
                else TintOwnership(Component,int32(Owner),OwnerColor(int32(Owner)));
            }
        if(O->HasField(TEXT("foundation")))
        {
            auto* Cube=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cube"));
            Place(Key+TEXT(":foundation"),Cube,PointObject(O)-FVector(0,0,35),
                FVector(Scale*Mesh->GetBounds().BoxExtent.X*2/100,Scale*Mesh->GetBounds().BoxExtent.Y*2/100,.7),FRotator::ZeroRotator);
        }
    }
    bHasRoadFocus=false;
    double RoadFocusDistance=MAX_dbl;
    for(const auto& V:Data->GetArrayField(TEXT("roads")))
    {
        auto O=V->AsObject();
        FVector A=Point(O->GetArrayField(TEXT("from"))),B=Point(O->GetArrayField(TEXT("to")));
        FVector Delta=B-A;
        const FVector Center=(A+B)/2;
        FVector FocusCenter=Center;
        double Relief=0;
        if(const TArray<TSharedPtr<FJsonValue>>* CrossSections=nullptr;
            O->TryGetArrayField(TEXT("sections"),CrossSections)&&CrossSections->Num()>1)
        {
            const auto& Mid=(*CrossSections)[CrossSections->Num()/2]->AsArray();
            if(Mid.Num()==3)FocusCenter=Point(Mid[1]->AsArray());
            for(const auto& Cross:*CrossSections)
                if(Cross->AsArray().Num()==3)
                    Relief=FMath::Max(Relief,Point(Cross->AsArray()[1]->AsArray()).Z-Center.Z);
        }
        const double Distance=Center.SizeSquared2D()+FMath::Square(FMath::Max(0.,Relief))*100;
        if(Distance<RoadFocusDistance){RoadFocusDistance=Distance;RoadFocus=FocusCenter;bHasRoadFocus=true;}
        const FString Key=TEXT("road:")+O->GetStringField(TEXT("connectionId"));
        auto* Cube=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cube"));
        const TArray<TSharedPtr<FJsonValue>>* Path=nullptr;
        bool Bridge=false;
        O->TryGetBoolField(TEXT("bridge"),Bridge);
        const TArray<TSharedPtr<FJsonValue>>* Sections=nullptr;
        if(!Bridge&&!FParse::Param(FCommandLine::Get(),TEXT("HexLegacyRoad"))&&O->TryGetArrayField(TEXT("sections"),Sections)&&Sections->Num()>1)
        {
            Wanted.Add(Key);
            AActor* Existing=Construction.FindRef(Key);
            if(Existing&&!Cast<UProceduralMeshComponent>(Existing->GetRootComponent()))
            {Existing->Destroy();Construction.Remove(Key);Existing=nullptr;}
            if(!Existing)
                if(auto* Road=MakePavedRoad(GetWorld(),*Sections))Construction.Add(Key,Road);
        }
        else if(!Bridge&&O->TryGetArrayField(TEXT("path"),Path)&&Path->Num()>1)
        {
            for(int32 I=1;I<Path->Num();I++)
            {
                FVector Start=Point((*Path)[I-1]->AsArray()),End=Point((*Path)[I]->AsArray()),D=End-Start;
                Place(Key+FString::Printf(TEXT(":segment:%d"),I),Cube,(Start+End)/2+FVector(0,0,30),
                    FVector(D.Size()/100,1.3,.15),D.Rotation());
            }
        }
        else Place(Key,Cube,(A+B)/2+FVector(0,0,30),FVector(Delta.Size()/100,1.3,.15),Delta.Rotation());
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
    PortLabels.Reset();
    if(const TArray<TSharedPtr<FJsonValue>>* Ports;Data->TryGetArrayField(TEXT("ports"),Ports))
        for(const auto& V:*Ports)
        {
            auto O=V->AsObject();
            PortLabels.Emplace(PointObject(O)+FVector(0,0,100),O->GetStringField(TEXT("label")));
        }
    TurnCommand.Reset();
    Choices.Reset();
    if(const TArray<TSharedPtr<FJsonValue>>* Values;Data->TryGetArrayField(TEXT("choices"),Values))
        for(const auto& Value:*Values)Choices.Add(Value->AsObject());
    MenuChoices.Reset();
    TradePlayerId.Empty();TradeMode.Empty();TradePlayerIds.Reset();TradePlayerNames.Reset();bTradeGold=false;
    const TSharedPtr<FJsonObject>* Trade=nullptr;
    if(Data->TryGetObjectField(TEXT("tradeInfo"),Trade))
    {
        (*Trade)->TryGetStringField(TEXT("playerId"),TradePlayerId);
        (*Trade)->TryGetStringField(TEXT("mode"),TradeMode);
        (*Trade)->TryGetBoolField(TEXT("gold"),bTradeGold);
        const TArray<TSharedPtr<FJsonValue>>* Players=nullptr;
        if((*Trade)->TryGetArrayField(TEXT("players"),Players))
            for(const auto& Value:*Players)
            {
                const auto P=Value->AsObject();
                TradePlayerIds.Add(P->GetStringField(TEXT("id")));
                TradePlayerNames.Add(P->GetStringField(TEXT("name")));
            }
    }
    TSet<FString> TargetGroups;
    for(int32 I=0;I<Choices.Num();I++)
    {
        const TSharedPtr<FJsonObject>* Target=nullptr;
        if(Choices[I]->TryGetObjectField(TEXT("target"),Target))
        {
            const FString Type=ChoiceGroup(Choices[I]->GetObjectField(TEXT("command")));
            if(TargetGroups.Contains(Type))continue;
            TargetGroups.Add(Type);
        }
        MenuChoices.Add(I);
    }
    const TSharedPtr<FJsonObject>* Turn=nullptr;
    TurnCommand.Reset();
    if(Data->TryGetObjectField(TEXT("turnCommand"),Turn))TurnCommand=*Turn;
    SuggestedCommand.Reset();
    if(const TSharedPtr<FJsonObject>* Suggestion;Data->TryGetObjectField(TEXT("suggestedCommand"),Suggestion))
        SuggestedCommand=*Suggestion;
    StatusLine.Empty();
    PlayerSummary.Empty();
    InventorySummary.Empty();
    ExpansionSummary.Empty();
    const TSharedPtr<FJsonObject>* Status=nullptr;
    if(Data->TryGetObjectField(TEXT("status"),Status))
    {
        const auto Resources=(*Status)->GetObjectField(TEXT("resources"));
        StatusLine=FString::Printf(TEXT("%s  |  %s  |  %s  |  VP %.0f  |  Wood %.0f  Brick %.0f  Ore %.0f  Wheat %.0f  Wool %.0f"),
            *(*Status)->GetStringField(TEXT("phase")),*(*Status)->GetStringField(TEXT("step")),
            *(*Status)->GetStringField(TEXT("active")),(*Status)->GetNumberField(TEXT("victoryPoints")),
            Resources->GetNumberField(TEXT("wood")),Resources->GetNumberField(TEXT("brick")),
            Resources->GetNumberField(TEXT("ore")),Resources->GetNumberField(TEXT("wheat")),Resources->GetNumberField(TEXT("wool")));
        double Gold=0;
        if((*Status)->TryGetNumberField(TEXT("gold"),Gold))
            StatusLine+=FString::Printf(TEXT("  Gold %.0f"),Gold);
        PlayerSummary=FString::Printf(TEXT("%s  /  %s  /  %s     ·     VP %.0f"),
            *(*Status)->GetStringField(TEXT("active")),*(*Status)->GetStringField(TEXT("phase")),
            *(*Status)->GetStringField(TEXT("step")),(*Status)->GetNumberField(TEXT("victoryPoints")));
        InventorySummary=FString::Printf(TEXT("Wood %.0f    Brick %.0f    Ore %.0f    Wheat %.0f    Wool %.0f"),
            Resources->GetNumberField(TEXT("wood")),Resources->GetNumberField(TEXT("brick")),
            Resources->GetNumberField(TEXT("ore")),Resources->GetNumberField(TEXT("wheat")),Resources->GetNumberField(TEXT("wool")));
        if((*Status)->HasField(TEXT("gold")))InventorySummary+=FString::Printf(TEXT("    Gold %.0f"),Gold);
        double Cards=0;
        if((*Status)->TryGetNumberField(TEXT("developmentCards"),Cards))InventorySummary+=FString::Printf(TEXT("    Cards %.0f"),Cards);
        FString Winner;
        if((*Status)->TryGetStringField(TEXT("winner"),Winner))
        {
            PlayerSummary=TEXT("Game complete  /  Winner: ")+Winner;
            StatusLine+=TEXT("  |  Winner ")+Winner;
        }
        const TSharedPtr<FJsonObject> *Goods=nullptr,*Tracks=nullptr;
        if((*Status)->TryGetObjectField(TEXT("commodities"),Goods)&&(*Status)->TryGetObjectField(TEXT("improvements"),Tracks))
        {
            ExpansionSummary=FString::Printf(TEXT("Paper %.0f   Cloth %.0f   Coin %.0f     |     Trade %.0f   Politics %.0f   Science %.0f"),
                (*Goods)->GetNumberField(TEXT("paper")),(*Goods)->GetNumberField(TEXT("cloth")),(*Goods)->GetNumberField(TEXT("coin")),
                (*Tracks)->GetNumberField(TEXT("trade")),(*Tracks)->GetNumberField(TEXT("politics")),(*Tracks)->GetNumberField(TEXT("science")));
            double Position=0,Progress=0;
            (*Status)->TryGetNumberField(TEXT("barbarianPosition"),Position);
            (*Status)->TryGetNumberField(TEXT("progressCards"),Progress);
            ExpansionSummary+=FString::Printf(TEXT("    |    Barbarians %.0f/7    Progress cards %.0f"),Position,Progress);
        }
    }
    if(const TArray<TSharedPtr<FJsonValue>>* Items;Data->TryGetArrayField(TEXT("units"),Items))
        for(const auto& V:*Items)
        {
            auto O=V->AsObject();
            FString Path=O->GetStringField(TEXT("asset"));
            if(Path.IsEmpty())continue;
            const FString Key=TEXT("unit:")+O->GetStringField(TEXT("id"));
            double Size=450;
            O->TryGetNumberField(TEXT("size"),Size);
            auto* Object=LoadObject<UObject>(nullptr,*Path);
            if(auto* Skeletal=Cast<USkeletalMesh>(Object))
            {
                Wanted.Add(Key);
                AActor* A=Construction.FindRef(Key);
                if(!A)
                {
                    A=GetWorld()->SpawnActor<AActor>();
                    if(!A)continue;
                    auto* Component=NewObject<USkeletalMeshComponent>(A);
                    A->SetRootComponent(Component);A->AddInstanceComponent(Component);Component->RegisterComponent();
                    Component->SetSkeletalMesh(Skeletal);
                    Construction.Add(Key,A);
                }
                auto* Component=Cast<USkeletalMeshComponent>(A->GetRootComponent());
                if(Component&&Component->GetSkeletalMeshAsset()!=Skeletal)
                {Component->EmptyOverrideMaterials();Component->SetSkeletalMesh(Skeletal);UnitClips.Remove(Key);}
                double Owner=-1;O->TryGetNumberField(TEXT("ownerIndex"),Owner);
                if(Owner>=0)TintOwnership(Component,int32(Owner),OwnerColor(int32(Owner)));
                if(UnitMotions.Contains(Key))continue;
                FString Clip;O->TryGetStringField(TEXT("animation"),Clip);
                if(Component&&UnitClips.FindRef(Key)!=Clip&&!Clip.IsEmpty())
                    if(auto* Anim=LoadObject<UAnimSequence>(nullptr,*Clip))
                    {Component->PlayAnimation(Anim,true);UnitClips.Add(Key,Clip);}
                double Reference=0;O->TryGetNumberField(TEXT("scaleReference"),Reference);
                const float Scale=float(Size)/FMath::Max(1.f,Reference>0?float(Reference):Skeletal->GetBounds().BoxExtent.GetMax()*2);
                const FVector Destination=PointObject(O);
                if(Key==TEXT("unit:robber")&&TravelingRobber.Get()==A&&TravelEnd.Equals(Destination,1))
                {A->SetActorScale3D(FVector(Scale));continue;}
                if(Key==TEXT("unit:robber")&&FVector::Dist(A->GetActorLocation(),Destination)>100&&
                   !A->GetActorLocation().IsNearlyZero()&&O->HasField(TEXT("runAnimation")))
                {
                    FString Run;O->TryGetStringField(TEXT("runAnimation"),Run);
                    auto* RunClip=Run.IsEmpty()?nullptr:LoadObject<UAnimSequence>(nullptr,*Run);
                    if(RunClip)
                    {
                        TravelingRobber=A;TravelStart=A->GetActorLocation();TravelEnd=Destination;
                        TravelElapsed=0;TravelDuration=FMath::Clamp(FVector::Dist(TravelStart,TravelEnd)/7000.f,.3f,1.4f);
                        O->TryGetStringField(TEXT("animation"),TravelIdle);
                        if(auto* C=Cast<USkeletalMeshComponent>(A->GetRootComponent()))C->PlayAnimation(RunClip,true);
                        SetActorTickEnabled(true);
                        A->SetActorScale3D(FVector(Scale));continue;
                    }
                }
                FQuat Rotation=SurfaceRotation(O).Quaternion();
                if(Key==TEXT("unit:robber")&&bHasRobberHeading)
                    Rotation=Rotation*FRotator(0,RobberHeading,0).Quaternion();
                A->SetActorLocationAndRotation(Destination,Rotation);A->SetActorScale3D(FVector(Scale));
                continue;
            }
            if(auto* Mesh=Cast<UStaticMesh>(Object))
            {
                const float Scale=float(Size)/FMath::Max(1.f,Mesh->GetBounds().BoxExtent.GetMax()*2);
                if(UnitMotions.Contains(Key)){Wanted.Add(Key);continue;}
                FRotator Rotation=SurfaceRotation(O);
                if(const float* Heading=UnitHeadings.Find(Key))Rotation.Yaw=*Heading;
                Place(Key,Mesh,PointObject(O),FVector(Scale),Rotation);
            }
        }
    for(auto It=Construction.CreateIterator();It;++It)
        if(!Wanted.Contains(It.Key())){UnitClips.Remove(It.Key());if(It.Value()) It.Value()->Destroy();It.RemoveCurrent();}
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
bool AHexLandRuntimeWorld::GetRoadFocus(FVector& Position) const
{
    Position=RoadFocus;
    return bHasRoadFocus;
}

bool AHexLandRuntimeWorld::GetCavalryFocus(FVector& Position) const
{
    for(const auto& Entry:Construction)
        if(Entry.Key.StartsWith(TEXT("unit:knight:"))&&Entry.Key.EndsWith(TEXT(":mount"))&&Entry.Value)
        {Position=Entry.Value->GetActorLocation();return true;}
    return false;
}

bool AHexLandRuntimeWorld::GetSettlementFocus(FVector& Position) const
{
    const FVector Reference=bSelected?Selection:FVector::ZeroVector;
    double Best=MAX_dbl;
    bool Found=false;
    for(const auto& Entry:Construction)
        if(Entry.Key.StartsWith(TEXT("structure:")) && Entry.Value)
        {
            const double Distance=FVector::DistSquared2D(Entry.Value->GetActorLocation(),Reference);
            if(Distance<Best){Best=Distance;Position=Entry.Value->GetActorLocation();Found=true;}
        }
    return Found;
}

void AHexLandRuntimeWorld::SelectAt(const FVector& Position)
{
    Selection=Position;
    bSelected=true;
    if(IsTargeting())
    {
        // Once the first card location is selected, its second locations
        // are independently selectable on the map.
        int32 Second=INDEX_NONE;double SecondDistance=160;
        for(const int32 I:TargetOptions)
        {
            const TSharedPtr<FJsonObject>* Target=nullptr;
            if(Choices.IsValidIndex(I)&&Choices[I]->TryGetObjectField(TEXT("secondaryTarget"),Target))
            {
                const double D=FVector::Dist2D(PointObject(*Target),Position);
                if(D<SecondDistance){SecondDistance=D;Second=I;}
            }
        }
        if(Second!=INDEX_NONE){SubmitChoice(Second);return;}
        int32 Best=INDEX_NONE;
        double Distance=300;
        FVector BestPosition=FVector::ZeroVector;
        for(int32 I=0;I<Choices.Num();I++)
        {
            const auto& Choice=Choices[I];
            const TSharedPtr<FJsonObject>* Target=nullptr;
            if(ChoiceGroup(Choice->GetObjectField(TEXT("command")))!=TargetingType||
               !Choice->TryGetObjectField(TEXT("target"),Target))continue;
            const FVector P=PointObject(*Target);
            const double D=FVector::Dist2D(P,Position);
            if(D<Distance){Distance=D;Best=I;BestPosition=P;}
        }
        if(Best==INDEX_NONE){SetFeedback(TEXT("Select a highlighted destination or cancel."));return;}
        TargetOptions.Reset();
        for(int32 I=0;I<Choices.Num();I++)
        {
            const TSharedPtr<FJsonObject>* Target=nullptr;
            if(ChoiceGroup(Choices[I]->GetObjectField(TEXT("command")))==TargetingType&&
               Choices[I]->TryGetObjectField(TEXT("target"),Target)&&
               FVector::Dist2D(PointObject(*Target),BestPosition)<20)TargetOptions.Add(I);
        }
        if(TargetOptions.Num()==1&&!Choices[Best]->HasField(TEXT("secondaryTarget")))SubmitChoice(Best);
        return;
    }
    const FHexLandTarget* Closest=nullptr;
    double Distance=160;
    for(const auto& Target:Targets)
    {
        const double D=FVector::Dist2D(Target.Position,Position);
        if(D<Distance){Distance=D;Closest=&Target;}
    }
    if(Closest&&!bBusy&&!Session.IsEmpty())
    {
        auto Body=MakeShared<FJsonObject>();
        Body->SetStringField(TEXT("id"),Session);
        Body->SetObjectField(TEXT("command"),Closest->Command);
        Request(TEXT("/command"),Body,false);
        return;
    }
    UE_LOG(LogTemp,Display,TEXT("HexLand selected %s. B settlement, U upgrade, R road."),*Position.ToString());
}

bool AHexLandRuntimeWorld::BeginTargeting(int32 Index)
{
    const TSharedPtr<FJsonObject>* Target=nullptr;
    if(bBusy||!Choices.IsValidIndex(Index)||!Choices[Index]->TryGetObjectField(TEXT("target"),Target))return false;
    TargetingType=ChoiceGroup(Choices[Index]->GetObjectField(TEXT("command")));
    TargetOptions.Reset();
    return true;
}
void AHexLandRuntimeWorld::CancelTargeting()
{
    TargetingType.Empty();
    TargetOptions.Reset();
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
    if(!Best){SetFeedback(TEXT("No legal placement for this action near the selection."));return;}
    auto Body=MakeShared<FJsonObject>();
    Body->SetStringField(TEXT("id"),Session);
    Body->SetObjectField(TEXT("command"),Best->Command);
    Request(TEXT("/command"),Body,false);
}

void AHexLandRuntimeWorld::AdvanceTest()
{
    if(FParse::Param(FCommandLine::Get(),TEXT("HexPairTest")))
    {
        if(bPairTestIssued)
        {
            UE_LOG(LogTemp,Display,TEXT("HEX_PAIR_TEST submitted two locations and reconciled"));
            FPlatformMisc::RequestExit(false);return;
        }
        for(int32 I=0;I<Choices.Num();I++)
        {
            const TSharedPtr<FJsonObject> *First=nullptr,*Second=nullptr;
            if(!Choices[I]->TryGetObjectField(TEXT("target"),First)||
               !Choices[I]->TryGetObjectField(TEXT("secondaryTarget"),Second))continue;
            if(!BeginTargeting(I))continue;
            SelectAt(PointObject(*First));
            if(!bBusy)SelectAt(PointObject(*Second));
            if(bBusy){bPairTestIssued=true;return;}
        }
        UE_LOG(LogTemp,Error,TEXT("HEX_PAIR_TEST no selectable pair"));
        FPlatformMisc::RequestExit(false);return;
    }
    const bool MatchTest=FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeMatchTest"));
    const bool FullTest=FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeFullMatchTest"));
    const bool ShipTest=FParse::Param(FCommandLine::Get(),TEXT("HexShipMotionTest"));
    const bool KnightTest=FParse::Param(FCommandLine::Get(),TEXT("HexKnightMotionTest"));
    const bool TargetTest=FParse::Param(FCommandLine::Get(),TEXT("HexTargetingTest"));
    if(KnightTest&&!bKnightTestReady)
    {
        bKnightTestReady=true;
        TWeakObjectPtr<AHexLandRuntimeWorld> Weak(this);
        FTimerHandle Ready;
        GetWorldTimerManager().SetTimer(Ready,FTimerDelegate::CreateLambda([Weak]()
        {if(Weak.IsValid())Weak->AdvanceTest();}),3,false);
        return;
    }
    if(TargetTest&&bTargetTestIssued)
    {
        UE_LOG(LogTemp,Display,TEXT("HEX_TARGET_TEST command reconciled, terrain builds %d"),TerrainBuildCount);
        FPlatformMisc::RequestExit(false);return;
    }
    if(TargetTest)
        for(int32 I=0;I<Choices.Num();I++)
        {
            const TSharedPtr<FJsonObject>* Target=nullptr;
            if(!Choices[I]->TryGetObjectField(TEXT("target"),Target))continue;
            const FVector Position=PointObject(*Target);
            if(!BeginTargeting(I))continue;
            CancelTargeting();
            if(!BeginTargeting(I))continue;
            if(FParse::Param(FCommandLine::Get(),TEXT("HexTargetingCapture")))
            {
                TWeakObjectPtr<AHexLandRuntimeWorld> Weak(this);
                FTimerHandle Capture,Select;
                GetWorldTimerManager().SetTimer(Capture,FTimerDelegate::CreateLambda([Weak]()
                {
                    if(Weak.IsValid())FScreenshotRequest::RequestScreenshot(
                        FPaths::ProjectSavedDir()/TEXT("HexTargeting.png"),false,false);
                }),1,false);
                GetWorldTimerManager().SetTimer(Select,FTimerDelegate::CreateLambda([Weak,Position]()
                {
                    if(!Weak.IsValid())return;
                    Weak->SelectAt(Position);
                    if(!Weak->bBusy&&!Weak->TargetOptions.IsEmpty())Weak->SubmitChoice(Weak->TargetOptions[0]);
                    Weak->bTargetTestIssued=Weak->bBusy;
                }),2,false);
                return;
            }
            SelectAt(Position);
            if(!bBusy&&!TargetOptions.IsEmpty())SubmitChoice(TargetOptions[0]);
            if(bBusy){bTargetTestIssued=true;return;}
        }
    if(KnightTest&&bTestMotionIssued)
    {
        UE_LOG(LogTemp,Display,TEXT("HEX_KNIGHT_TEST motion reconciled, active motions %d"),UnitMotions.Num());
        TWeakObjectPtr<AHexLandRuntimeWorld> Weak(this);
        for(int32 I=0;I<18;I++)
        {
            FTimerHandle Frame;
            GetWorldTimerManager().SetTimer(Frame,FTimerDelegate::CreateLambda([Weak,I]()
            {
                if(Weak.IsValid())FScreenshotRequest::RequestScreenshot(
                    FPaths::ProjectSavedDir()/FString::Printf(TEXT("HexKnightFrame%02d.png"),I),false,false);
            }),.10f+I*.09f,false);
        }
        FTimerHandle Done;
        GetWorldTimerManager().SetTimer(Done,FTimerDelegate::CreateLambda([Weak]()
        {if(Weak.IsValid()){UE_LOG(LogTemp,Display,TEXT("HEX_KNIGHT_TEST finished"));FPlatformMisc::RequestExit(false);}}),2.5f,false);
        return;
    }
    if(ShipTest&&bTestMotionIssued)
    {
        UE_LOG(LogTemp,Display,TEXT("HEX_SHIP_TEST motion reconciled, active motions %d"),UnitMotions.Num());
        TWeakObjectPtr<AHexLandRuntimeWorld> Weak(this);
        if(FParse::Param(FCommandLine::Get(),TEXT("HexShipWakeCapture")))
        {
            FTimerHandle Capture;
            GetWorldTimerManager().SetTimer(Capture,FTimerDelegate::CreateLambda([Weak]()
            {
                if(Weak.IsValid())FScreenshotRequest::RequestScreenshot(
                    FPaths::ProjectSavedDir()/TEXT("HexShipWake.png"),false,false);
            }),.4f,false);
        }
        FTimerHandle Handle;
        GetWorldTimerManager().SetTimer(Handle,FTimerDelegate::CreateLambda([Weak]()
        {if(Weak.IsValid()){UE_LOG(LogTemp,Display,TEXT("HEX_SHIP_TEST finished"));FPlatformMisc::RequestExit(false);}}),5,false);
        return;
    }
    const int32 Limit=FullTest?5000:MatchTest?1500:40;
    if(TestStep>=Limit||StatusLine.StartsWith(TEXT("finished")))
    {
        UE_LOG(LogTemp,Display,TEXT("HEX_RUNTIME_TEST %s: %d commands, terrain builds %d, %s"),
            StatusLine.StartsWith(TEXT("finished"))?TEXT("finished"):TEXT("limit"),
            TestStep,TerrainBuildCount,*StatusLine);
        FPlatformMisc::RequestExit(false);
        return;
    }
    TSharedPtr<FJsonObject> Command;
    if(FullTest)
    {
        Command=SuggestedCommand;
        if(TestStep%50==0)UE_LOG(LogTemp,Display,TEXT("HEX_FULL_MATCH step %d: %s"),TestStep,*StatusLine);
        if(!Command.IsValid())
        {
            UE_LOG(LogTemp,Error,TEXT("HEX_FULL_MATCH stalled at %d: %s"),TestStep,*StatusLine);
            FPlatformMisc::RequestExit(false);return;
        }
    }
    if(ShipTest)
        for(const auto& Choice:Choices)
        {
            auto Candidate=Choice->GetObjectField(TEXT("command"));
            if(Candidate->GetStringField(TEXT("type"))==TEXT("move"))
            {
                Command=Candidate;bTestMotionIssued=true;
                const FString Key=TEXT("unit:")+Candidate->GetStringField(TEXT("shipId"));
                if(AActor* Ship=Construction.FindRef(Key))
                    if(auto* Pawn=Cast<AHexLandExplorer>(UGameplayStatics::GetPlayerPawn(GetWorld(),0)))
                        Pawn->FitBoard(Ship->GetActorLocation()+FVector(0,0,150),FVector(1300,1300,0));
                break;
            }
        }
    if(KnightTest)
        for(const auto& Choice:Choices)
        {
            auto Candidate=Choice->GetObjectField(TEXT("command"));
            if(Candidate->GetStringField(TEXT("type"))==TEXT("moveKnight"))
            {Command=Candidate;bTestMotionIssued=true;break;}
        }
    // Setup uses the same selected construction commands as the normal UI.
    if(!Command.IsValid()&&StatusLine.StartsWith(TEXT("setup")))
    {
        for(const auto& T:Targets)
            if(T.Type==TEXT("buildSettlement")||T.Type==TEXT("buildRoad"))
            {Command=T.Command;break;}
    }
    else if(!Command.IsValid()&&!Choices.IsEmpty())
    {
        auto First=Choices[0]->GetObjectField(TEXT("command"));
        const FString Type=First->GetStringField(TEXT("type"));
        if(Type==TEXT("discardResources")||Type==TEXT("moveRobber"))Command=First;
    }
    if(MatchTest&&!Command.IsValid()&&TurnCommand.IsValid()&&
       TurnCommand->GetStringField(TEXT("type"))==TEXT("endTurn"))
    {
        for(const FString& Type:{FString(TEXT("upgrade")),FString(TEXT("buildSettlement")),FString(TEXT("buildRoad"))})
        {
            for(const auto& T:Targets)if(T.Type==Type){Command=T.Command;break;}
            if(Command.IsValid())break;
        }
    }
    if(!Command.IsValid()&&ShipTest&&SuggestedCommand.IsValid())Command=SuggestedCommand;
    if(!Command.IsValid()&&TurnCommand.IsValid())Command=TurnCommand;
    if(!Command.IsValid())
        for(const auto& T:Targets)
            if(T.Type==TEXT("upgrade")||T.Type==TEXT("buildSettlement")||T.Type==TEXT("buildRoad"))
            {Command=T.Command;break;}
    if(!Command.IsValid())
    {
        UE_LOG(LogTemp,Error,TEXT("HEX_RUNTIME_TEST stalled at %d: %s"),TestStep,*StatusLine);
        FPlatformMisc::RequestExit(false);
        return;
    }
    auto Body=MakeShared<FJsonObject>();
    Body->SetStringField(TEXT("id"),Session);
    Body->SetObjectField(TEXT("command"),Command);
    ++TestStep;
    Request(TEXT("/command"),Body,false);
}

void AHexLandRuntimeWorld::SwitchMap(const FString& Mode,const FString& Scenario,int32 Seed,const FString& Geography,bool Spherical)
{
    auto Body=MakeShared<FJsonObject>();
    Body->SetStringField(TEXT("mode"),Mode);
    Body->SetStringField(TEXT("scenario"),Scenario);
    Body->SetNumberField(TEXT("seed"),Seed);
    Body->SetNumberField(TEXT("radius"),3);
    Body->SetStringField(TEXT("geographyPreset"),Geography);
    Body->SetBoolField(TEXT("spherical"),Spherical);
    Body->SetBoolField(TEXT("continuousGlobe"),FParse::Param(FCommandLine::Get(),TEXT("HexContinuousGlobe")));
    Body->SetBoolField(TEXT("terrain"),true);
    Body->SetBoolField(TEXT("referenceWheat"),FParse::Param(FCommandLine::Get(),TEXT("HexReferenceWheat")));
    Body->SetBoolField(TEXT("cropStudy"),FParse::Param(FCommandLine::Get(),TEXT("HexCropStudy")));
    Body->SetBoolField(TEXT("mountainStudy"),FParse::Param(FCommandLine::Get(),TEXT("HexMountainStudy")));
    Body->SetBoolField(TEXT("coastalWaterStudy"),!FParse::Param(FCommandLine::Get(),TEXT("HexLegacyWater")));
    Body->SetBoolField(TEXT("interactiveSetup"),true);
    Request(TEXT("/session"),Body,true);
}
void AHexLandRuntimeWorld::AdvanceTurn()
{
    if(!TurnCommand.IsValid()||bBusy)return;
    auto Body=MakeShared<FJsonObject>();
    Body->SetStringField(TEXT("id"),Session);
    Body->SetObjectField(TEXT("command"),TurnCommand);
    Request(TEXT("/command"),Body,false);
}
void AHexLandRuntimeWorld::ShowPlanet()
{
    if(PlanetActor||bBusy||Session.IsEmpty())return;
    auto Body=MakeShared<FJsonObject>();
    Body->SetStringField(TEXT("id"),Session);
    Body->SetBoolField(TEXT("anchored"),GlobeRadius>0);
    Request(TEXT("/planet"),Body,false);
}
void AHexLandRuntimeWorld::ReceivePlanet(FHttpResponsePtr Response,bool bSuccess)
{
    TSharedPtr<FJsonObject> Data;
    if(!bSuccess||!Response.IsValid()||Response->GetResponseCode()!=200||
       !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Response->GetContentAsString()),Data)||!Data.IsValid())
        return;
    const TArray<TSharedPtr<FJsonValue>> *Points=nullptr,*Pigments=nullptr,*Faces=nullptr;
    if(!Data->TryGetArrayField(TEXT("vertices"),Points)||!Data->TryGetArrayField(TEXT("colors"),Pigments)||
       !Data->TryGetArrayField(TEXT("triangles"),Faces)||Points->Num()!=Pigments->Num())return;
    TArray<FVector> Vertices,Normals;
    TArray<int32> Triangles;
    TArray<FVector2D> UV;
    TArray<FLinearColor> Colors;
    TArray<FProcMeshTangent> Tangents;
    for(int32 I=0;I<Points->Num();I++)
    {
        const auto& P=(*Points)[I]->AsArray();
        FVector Normal(P[0]->AsNumber(),P[1]->AsNumber(),P[2]->AsNumber());
        Vertices.Add(Normal*(GlobeRadius>0?GlobeRadius-300:5000));Normals.Add(Normal);
        UV.Add(FVector2D(Normal.X,Normal.Y));
        const auto& C=(*Pigments)[I]->AsArray();
        Colors.Add(FLinearColor(C[0]->AsNumber(),C[1]->AsNumber(),C[2]->AsNumber(),1));
    }
    for(const auto& Face:*Faces)
        for(const auto& Index:Face->AsArray())Triangles.Add(int32(Index->AsNumber()));
    const FVector PlanetCenter=GlobeRadius>0?FVector(0,0,-GlobeRadius):FVector(1000000,0,0);
    PlanetActor=GetWorld()->SpawnActor<AActor>();
    if(!PlanetActor)return;
    auto* Mesh=NewObject<UProceduralMeshComponent>(PlanetActor);
    PlanetActor->SetRootComponent(Mesh);PlanetActor->AddInstanceComponent(Mesh);Mesh->RegisterComponent();
    Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Mesh->CreateMeshSection_LinearColor(0,Vertices,Triangles,Normals,UV,Colors,Tangents,false,false);
    Mesh->SetWorldLocation(PlanetCenter);
    UE_LOG(LogTemp,Display,TEXT("HEX_PLANET radius=%.0f vertices=%d mesh=%s"),GlobeRadius,Vertices.Num(),*Mesh->GetComponentLocation().ToString());
    if(auto* Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Ground/M_planet")))Mesh->SetMaterial(0,Mat);
    if(FParse::Param(FCommandLine::Get(),TEXT("HexPlanetCapture")))
    {
        FTimerHandle Handle;
        GetWorldTimerManager().SetTimer(Handle,FTimerDelegate::CreateLambda([]()
        {FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/TEXT("HexRuntimePlanet.png"),false,false);}),2,false);
    }
}
void AHexLandRuntimeWorld::QuickSave()
{
    if(bBusy||Session.IsEmpty())return;
    auto Body=MakeShared<FJsonObject>();
    Body->SetStringField(TEXT("id"),Session);
    Request(TEXT("/save"),Body,false);
}
void AHexLandRuntimeWorld::QuickLoad()
{
    if(bBusy)return;
    auto Body=MakeShared<FJsonObject>();
    Body->SetBoolField(TEXT("loadQuickSave"),true);
    Body->SetBoolField(TEXT("continuousGlobe"),FParse::Param(FCommandLine::Get(),TEXT("HexContinuousGlobe")));
    Body->SetBoolField(TEXT("terrain"),true);
    Body->SetBoolField(TEXT("referenceWheat"),FParse::Param(FCommandLine::Get(),TEXT("HexReferenceWheat")));
    Body->SetBoolField(TEXT("cropStudy"),FParse::Param(FCommandLine::Get(),TEXT("HexCropStudy")));
    Body->SetBoolField(TEXT("mountainStudy"),FParse::Param(FCommandLine::Get(),TEXT("HexMountainStudy")));
    Body->SetBoolField(TEXT("coastalWaterStudy"),!FParse::Param(FCommandLine::Get(),TEXT("HexLegacyWater")));
    Request(TEXT("/session"),Body,true);
}
void AHexLandRuntimeWorld::SubmitDiscard(const int32* Counts)
{
    if(bBusy||Session.IsEmpty()||Choices.IsEmpty())return;
    auto First=Choices[0]->GetObjectField(TEXT("command"));
    const FString Type=First->GetStringField(TEXT("type"));
    const bool Goods=Type==TEXT("discardGoods");
    if(!Goods&&Type!=TEXT("discardResources"))return;
    auto Command=MakeShared<FJsonObject>();
    Command->SetStringField(TEXT("type"),Type);
    Command->SetStringField(TEXT("playerId"),First->GetStringField(TEXT("playerId")));
    auto Resources=MakeShared<FJsonObject>();
    const TCHAR* Names[]={TEXT("wood"),TEXT("brick"),TEXT("ore"),TEXT("wheat"),TEXT("wool"),TEXT("paper"),TEXT("cloth"),TEXT("coin")};
    for(int32 I=0;I<(Goods?8:5);I++)if(Counts[I]>0)Resources->SetNumberField(Names[I],Counts[I]);
    Command->SetObjectField(Goods?TEXT("goods"):TEXT("resources"),Resources);
    auto Body=MakeShared<FJsonObject>();
    Body->SetStringField(TEXT("id"),Session);
    Body->SetObjectField(TEXT("command"),Command);
    Request(TEXT("/command"),Body,false);
}
void AHexLandRuntimeWorld::SubmitChoice(int32 Index)
{
    if(bBusy||!Choices.IsValidIndex(Index)||Session.IsEmpty())return;
    auto Body=MakeShared<FJsonObject>();
    Body->SetStringField(TEXT("id"),Session);
    Body->SetObjectField(TEXT("command"),Choices[Index]->GetObjectField(TEXT("command")));
    Request(TEXT("/command"),Body,false);
}
void AHexLandRuntimeWorld::SubmitTrade(int32 Target,const int32* Give,const int32* Receive)
{
    if(!CanOfferTrade()||!TradePlayerIds.IsValidIndex(Target)||Session.IsEmpty())return;
    const TCHAR* Names[]={TEXT("wood"),TEXT("brick"),TEXT("ore"),TEXT("wheat"),TEXT("wool"),
        TEXT("paper"),TEXT("cloth"),TEXT("coin"),TEXT("gold")};
    auto Out=MakeShared<FJsonObject>(),In=MakeShared<FJsonObject>();
    int32 TotalOut=0,TotalIn=0;
    for(int32 I=0;I<9;I++)
    {
        if(Give[I]>0&&Receive[I]>0){SetFeedback(TEXT("A good cannot appear on both sides."));return;}
        TotalOut+=Give[I];TotalIn+=Receive[I];
        if(I==8&&TradeMode!=TEXT("expedition"))continue;
        if(Give[I]>0)Out->SetNumberField(Names[I],Give[I]);
        if(Receive[I]>0)In->SetNumberField(Names[I],Receive[I]);
    }
    if(!TotalOut||!TotalIn){SetFeedback(TEXT("Choose goods to offer and request."));return;}
    auto Command=MakeShared<FJsonObject>();
    Command->SetStringField(TEXT("playerId"),TradePlayerId);
    Command->SetObjectField(TEXT("give"),Out);Command->SetObjectField(TEXT("receive"),In);
    if(TradeMode==TEXT("expedition"))
    {
        Command->SetStringField(TEXT("type"),TEXT("offerTrade"));
        Command->SetStringField(TEXT("to"),TradePlayerIds[Target]);
    }
    else
    {
        Command->SetStringField(TEXT("type"),TradeMode==TEXT("goods")?TEXT("offerGoodsTrade"):TEXT("offerTrade"));
        Command->SetStringField(TEXT("toPlayerId"),TradePlayerIds[Target]);
        if(TradeMode!=TEXT("goods")&&bTradeGold)
        {
            Command->SetNumberField(TEXT("giveGold"),Give[8]);
            Command->SetNumberField(TEXT("receiveGold"),Receive[8]);
        }
    }
    auto Body=MakeShared<FJsonObject>();
    Body->SetStringField(TEXT("id"),Session);Body->SetObjectField(TEXT("command"),Command);
    Request(TEXT("/command"),Body,false);
}
void AHexLandRuntimeWorld::DrawProductionLabels(AHUD* HUD,UCanvas* Canvas)
{
    if(!HUD||bPlanetView)return;
    auto* PC=GetWorld()->GetFirstPlayerController();
    if(!PC)return;
    const float Scale=Canvas?FMath::Clamp(Canvas->ClipX/1280.f,.8f,1.6f):1.f;
    auto Token=[Canvas,Scale](FVector2D Center,FVector2D Radius,FLinearColor Color)
    {
        if(!Canvas)return;
        FCanvasNGonItem Shape(Center,Radius*Scale,24,Color);
        Canvas->DrawItem(Shape);
    };
    auto CenterText=[HUD,Scale](const FString& Text,FVector2D Center,FLinearColor Color,UFont* Font)
    {
        float W=0,H=0;
        HUD->GetTextSize(Text,W,H,Font,Scale);
        HUD->DrawText(Text,Color,Center.X-W/2,Center.Y-H/2,Font,Scale,false);
    };
    if(IsTargeting())
    {
        TSet<FIntPoint> Drawn;
        bool ChoosingSecond=false;
        for(const int32 I:TargetOptions)
            if(Choices.IsValidIndex(I)&&Choices[I]->HasField(TEXT("secondaryTarget")))ChoosingSecond=true;
        if(!ChoosingSecond)for(const auto& Choice:Choices)
        {
            const TSharedPtr<FJsonObject>* Target=nullptr;
            FVector2D Screen;
            if(ChoiceGroup(Choice->GetObjectField(TEXT("command")))==TargetingType&&
               Choice->TryGetObjectField(TEXT("target"),Target)&&
               PC->ProjectWorldLocationToScreen(PointObject(*Target)+FVector(0,0,45),Screen))
            {
                const FIntPoint Pixel(FMath::RoundToInt(Screen.X/4),FMath::RoundToInt(Screen.Y/4));
                if(Drawn.Contains(Pixel))continue;
                Drawn.Add(Pixel);
                HUD->DrawRect(FLinearColor(.12,.10,.04),Screen.X-8,Screen.Y-8,16,16);
                HUD->DrawRect(FLinearColor(1,.75,.18),Screen.X-5,Screen.Y-5,10,10);
            }
        }
        for(const int32 I:TargetOptions)
        {
            const TSharedPtr<FJsonObject>* Target=nullptr;FVector2D Screen;
            if(Choices.IsValidIndex(I)&&Choices[I]->TryGetObjectField(TEXT("secondaryTarget"),Target)&&
               PC->ProjectWorldLocationToScreen(PointObject(*Target)+FVector(0,0,45),Screen))
            {
                const FIntPoint Pixel(FMath::RoundToInt(Screen.X/4),FMath::RoundToInt(Screen.Y/4));
                if(Drawn.Contains(Pixel))continue;
                Drawn.Add(Pixel);
                HUD->DrawRect(FLinearColor(.12,.10,.04),Screen.X-9,Screen.Y-9,18,18);
                HUD->DrawRect(FLinearColor(.3,.85,1),Screen.X-6,Screen.Y-6,12,12);
            }
        }
    }
    else for(const auto& Target:Targets)
    {
        FVector2D Screen;
        if(!PC->ProjectWorldLocationToScreen(Target.Position+FVector(0,0,45),Screen))continue;
        const FLinearColor Color=Target.Type==TEXT("upgrade")?FLinearColor(1,.65,.15):
            Target.Type==TEXT("buildRoad")?FLinearColor(.4,.75,1):FLinearColor(.35,1,.48);
        HUD->DrawRect(Color,Screen.X-4,Screen.Y-4,8,8);
    }
    if(bSelected)
    {
        FVector2D Screen;
        if(PC->ProjectWorldLocationToScreen(Selection+FVector(0,0,60),Screen))
        {
            HUD->DrawRect(FLinearColor(1,.8,.25),Screen.X-7,Screen.Y-7,14,14);
            HUD->DrawRect(FLinearColor(.12,.13,.14),Screen.X-4,Screen.Y-4,8,8);
        }
    }
    for(const auto& Label:PortLabels)
    {
        FVector2D Screen;
        if(PC->ProjectWorldLocationToScreen(Label.Key,Screen))
        {
            Token(Screen,FVector2D(25,13),FLinearColor(.15,.10,.045));
            Token(Screen,FVector2D(23,11),FLinearColor(.83,.71,.48));
            CenterText(Label.Value,Screen,FLinearColor(.08,.055,.03),GEngine->GetSmallFont());
        }
    }
    for(const auto& Label:ProductionLabels)
    {
        FVector2D Screen;
        if(!PC->ProjectWorldLocationToScreen(Label.Key,Screen))continue;
        const FString Text=FString::FromInt(Label.Value);
        const bool Hot=Label.Value==6||Label.Value==8;
        Token(Screen,FVector2D(16,16),FLinearColor(.16,.105,.045));
        Token(Screen,FVector2D(14.5,14.5),FLinearColor(.83,.69,.41));
        Token(Screen,FVector2D(12.5,12.5),FLinearColor(.92,.81,.59));
        CenterText(Text,Screen,Hot?FLinearColor(.58,.075,.035):FLinearColor(.11,.075,.035),GEngine->GetMediumFont());
    }
}
