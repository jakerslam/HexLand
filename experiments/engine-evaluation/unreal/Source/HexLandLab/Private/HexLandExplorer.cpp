#include "HexLandExplorer.h"
#include "HexLandRuntimeWorld.h"
#include "HexLandMapHUD.h"
#include "EngineUtils.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/InputComponent.h"
#include "InputCoreTypes.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/PlayerStart.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "HAL/PlatformMisc.h"

AHexLandExplorer::AHexLandExplorer()
{
    PrimaryActorTick.bCanEverTick = true;
    GetCapsuleComponent()->InitCapsuleSize(28, 100);
    bUseControllerRotationYaw = false;
    GetCharacterMovement()->bOrientRotationToMovement = true;
    GetCharacterMovement()->RotationRate = FRotator(0, 540, 0);
    GetCharacterMovement()->MaxWalkSpeed = 180;
    Arm = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraArm"));
    Arm->SetupAttachment(RootComponent);
    Arm->TargetArmLength = 850;
    Arm->bUsePawnControlRotation = true;
    Arm->SetRelativeRotation(FRotator(-55, 0, 0));
    Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Camera"));
    Camera->SetupAttachment(Arm);
    Visual = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Visual"));
    Visual->SetupAttachment(RootComponent);
    Visual->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Visual->SetRelativeLocation(FVector(0, 0, -100));
    Visual->SetRelativeScale3D(FVector(0.85));
}
void AHexLandExplorer::BeginPlay()
{
    Super::BeginPlay();
    bMovementTest = FParse::Param(FCommandLine::Get(), TEXT("HexLandMovementTest"));
    TestStart = GetActorLocation();
    if (UStaticMesh* Mesh = LoadObject<UStaticMesh>(nullptr, TEXT("/Game/Generated/Preview/farmer.farmer")))
        Visual->SetStaticMesh(Mesh);
    if(FParse::Param(FCommandLine::Get(),TEXT("HexLandRuntime")))
    {
        Arm->TargetArmLength=StrategicDistance;
        Arm->bDoCollisionTest=false;
        GetCharacterMovement()->SetMovementMode(MOVE_Flying);
        GetCharacterMovement()->MaxWalkSpeed=450;
        Visual->SetVisibility(false);
        if(FParse::Param(FCommandLine::Get(),TEXT("HexOrthographic")))
            Camera->ProjectionMode=ECameraProjectionMode::Orthographic;
    }
    if (Controller) Controller->SetControlRotation(FRotator(-55, 0, 0));
    if (APlayerController* PC = Cast<APlayerController>(Controller))
    {
        if(FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeCapture"))||
           FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeFlyover")))PC->SetIgnoreLookInput(true);
        PC->bShowMouseCursor = true;
        PC->SetInputMode(FInputModeGameAndUI());
    }
    if (GEngine) GEngine->AddOnScreenDebugMessage(-1, 12, FColor::Yellow,
        TEXT("WASD move | mouse look | V change view | click select"));
}
void AHexLandExplorer::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    if(Camera->ProjectionMode==ECameraProjectionMode::Orthographic)
        Camera->OrthoWidth=Arm->TargetArmLength*OrthoWidthPerArm;
    if(FParse::Param(FCommandLine::Get(),TEXT("HexBuildingFocus"))&&Controller)
    {
        TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
        FVector Focus;
        if(It&&It->GetSettlementFocus(Focus))
        {
            SetActorLocation(Focus+FVector(0,0,180),false,nullptr,ETeleportType::TeleportPhysics);
            Arm->TargetArmLength=1900;
            Controller->SetControlRotation(FRotator(-38,45,0));
            return;
        }
    }
    if(FParse::Param(FCommandLine::Get(),TEXT("HexRoadFocus"))&&Controller)
    {
        TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
        FVector Focus;
        if(It&&It->GetRoadFocus(Focus))
        {
            SetActorLocation(Focus+FVector(0,0,120),false,nullptr,ETeleportType::TeleportPhysics);
            Arm->TargetArmLength=2000;
            Controller->SetControlRotation(FRotator(-80,135,0));
            return;
        }
    }
    if(FParse::Param(FCommandLine::Get(),TEXT("HexCavalryFocus"))&&Controller)
    {
        TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
        FVector Focus;
        if(It&&It->GetCavalryFocus(Focus))
        {
            SetActorLocation(Focus+FVector(0,0,180),false,nullptr,ETeleportType::TeleportPhysics);
            Arm->TargetArmLength=2600;
            Controller->SetControlRotation(FRotator(-45,180,0));
            return;
        }
    }
    if(bCameraTransition&&Controller)
    {
        Arm->TargetArmLength=FMath::FInterpTo(Arm->TargetArmLength,DesiredArmLength,DeltaSeconds,5.f);
        Controller->SetControlRotation(FMath::RInterpTo(Controller->GetControlRotation(),DesiredRotation,DeltaSeconds,5.f));
        if(FMath::Abs(Arm->TargetArmLength-DesiredArmLength)<2.f&&
           Controller->GetControlRotation().Equals(DesiredRotation,.1f))
        {Arm->TargetArmLength=DesiredArmLength;Controller->SetControlRotation(DesiredRotation);bCameraTransition=false;}
    }
    if(Controller&&(FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeCapture"))||
       FParse::Param(FCommandLine::Get(),TEXT("HexProfileCamera")))&&
       !FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeGround")))
    {
        const float FocusHeight=FParse::Param(FCommandLine::Get(),TEXT("HexComparisonView"))?0.f:250.f;
        SetActorLocation(FVector(0,0,FocusHeight),false,nullptr,ETeleportType::TeleportPhysics);
        Controller->SetControlRotation(FRotator(-55,0,0));
    }
    if(FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeFlyover"))&&Controller)
    {
        const float Time=GetWorld()->GetTimeSeconds();
        SetActorLocation(FVector(0,0,250),false,nullptr,ETeleportType::TeleportPhysics);
        Controller->SetControlRotation(FRotator(-55,FMath::Fmod(FMath::Max(0.f,Time-3.f)*45.f,360.f),0));
    }
    if (!bMovementTest) return;
    TestElapsed += DeltaSeconds;
    if (TestElapsed > 1 && TestElapsed < 3)
        AddMovementInput(FVector::ForwardVector, 1);
    if (View == 0 && TestElapsed > 3) CycleView();
    if (View == 1 && TestElapsed > 4) CycleView();
    if (TestElapsed > 5)
    {
        UE_LOG(LogTemp, Display, TEXT("HEX_MOVEMENT_TEST distance=%.2f grounded=%d view=%d"),
            FVector::Dist2D(TestStart, GetActorLocation()), GetCharacterMovement()->IsMovingOnGround(), View);
        bMovementTest = false;
        FPlatformMisc::RequestExit(false);
    }
}
void AHexLandExplorer::SetupPlayerInputComponent(UInputComponent* Input)
{
    Super::SetupPlayerInputComponent(Input);
    Input->BindAxis(TEXT("MoveForward"), this, &AHexLandExplorer::Forward);
    Input->BindAxis(TEXT("MoveRight"), this, &AHexLandExplorer::Right);
    Input->BindAxis(TEXT("Turn"), this, &APawn::AddControllerYawInput);
    Input->BindAxis(TEXT("LookUp"), this, &APawn::AddControllerPitchInput);
    Input->BindKey(EKeys::F1, IE_Pressed, this, &AHexLandExplorer::ToggleMap);
    Input->BindKey(EKeys::Enter, IE_Pressed, this, &AHexLandExplorer::AdvanceTurn);
    Input->BindKey(EKeys::V, IE_Pressed, this, &AHexLandExplorer::CycleView);
    Input->BindKey(EKeys::MouseScrollUp, IE_Pressed, this, &AHexLandExplorer::ZoomIn);
    Input->BindKey(EKeys::MouseScrollDown, IE_Pressed, this, &AHexLandExplorer::ZoomOut);
    Input->BindKey(EKeys::B, IE_Pressed, this, &AHexLandExplorer::BuildSettlement);
    Input->BindKey(EKeys::R, IE_Pressed, this, &AHexLandExplorer::BuildRoad);
    Input->BindKey(EKeys::U, IE_Pressed, this, &AHexLandExplorer::Upgrade);
    Input->BindKey(EKeys::LeftMouseButton, IE_Pressed, this, &AHexLandExplorer::Select);
}
void AHexLandExplorer::Forward(float Value)
{
    if (Controller && Value != 0)
        AddMovementInput(FRotator(0, Controller->GetControlRotation().Yaw, 0).Vector(), Value);
}
void AHexLandExplorer::Right(float Value)
{
    if (Controller && Value != 0)
        AddMovementInput(FRotationMatrix(FRotator(0, Controller->GetControlRotation().Yaw, 0)).GetUnitAxis(EAxis::Y), Value);
}
void AHexLandExplorer::ZoomIn(){AdjustZoom(.8f);}
void AHexLandExplorer::ZoomOut(){AdjustZoom(1.25f);}
void AHexLandExplorer::AdjustZoom(float Factor)
{
    if(View==2)return;
    DesiredArmLength=FMath::Clamp((bCameraTransition?DesiredArmLength:Arm->TargetArmLength)*Factor,250.f,
        FMath::Max(StrategicDistance*2.f,16000.f));
    if(Controller)DesiredRotation=Controller->GetControlRotation();
    bCameraTransition=true;
}
void AHexLandExplorer::FitBoard(FVector Center, FVector Extent)
{
    int32 W=1280,H=800;
    if(APlayerController* PC=Cast<APlayerController>(Controller))PC->GetViewportSize(W,H);
    const float Aspect=float(FMath::Max(W,1))/FMath::Max(H,1);
    const float TanHorizontal=FMath::Tan(FMath::DegreesToRadians(Camera->FieldOfView*.5f));
    const float TanVertical=TanHorizontal/Aspect;
    // At the initial -55 degree pitch, X projects vertically and Y horizontally.
    StrategicDistance=1.18f*(Extent.X*.574f+FMath::Max(Extent.Y/TanHorizontal,Extent.X*.819f/TanVertical));
    StrategicDistance=FMath::Max(StrategicDistance,3000.f);
    if(View!=0) return;
    SetActorLocation(Center,false,nullptr,ETeleportType::TeleportPhysics);
    Arm->bDoCollisionTest=false;
    const float Distance=FParse::Param(FCommandLine::Get(),TEXT("HexComparisonView"))?StrategicDistance*.78f:StrategicDistance;
    Arm->TargetArmLength=Distance;
    if(FParse::Param(FCommandLine::Get(),TEXT("HexOrthographic")))
    {
        Camera->ProjectionMode=ECameraProjectionMode::Orthographic;
        // Match the effective native viewport width used by the comparison
        // camera. Without this correction the whole-board view is too small.
        const float Width=(FParse::Param(FCommandLine::Get(),TEXT("HexComparisonView"))?
            17000.f:Distance*2*TanHorizontal)/1.76166842f;
        OrthoWidthPerArm=Width/Distance;
        Camera->OrthoWidth=Width;
    }
    DesiredArmLength=Distance;
    bCameraTransition=false;
    if(Controller)Controller->SetControlRotation(FRotator(-55,0,0));
}
void AHexLandExplorer::FocusReview(FVector Center)
{
    Camera->ProjectionMode=ECameraProjectionMode::Perspective;
    SetActorLocation(Center+FVector(0,0,180),false,nullptr,ETeleportType::TeleportPhysics);
    Arm->bDoCollisionTest=false;
    Arm->TargetArmLength=2400;
    DesiredArmLength=2400;
    bCameraTransition=false;
    if(Controller)Controller->SetControlRotation(FRotator(-48,45,0));
}
void AHexLandExplorer::CycleView()
{
    const int32 Previous=View;
    if(View==0)StrategicLocation=GetActorLocation();
    View = (View + 1) % 5;
    Camera->ProjectionMode=View==0&&FParse::Param(FCommandLine::Get(),TEXT("HexOrthographic"))?
        ECameraProjectionMode::Orthographic:ECameraProjectionMode::Perspective;
    const bool Runtime=FParse::Param(FCommandLine::Get(),TEXT("HexLandRuntime"));
    const float Lengths[] = {Runtime?StrategicDistance:850.f, Runtime?2200.f:360.f, 170.f, 950.f,16000.f};
    const float Pitches[] = {-55, -30, 0, -35, -25};
    if(Runtime)
    {
        TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
        if(It)It->SetPlanetView(View==4);
    }
    if(View==4&&Runtime)
    {
        SetActorLocation(FVector(1000000,0,0),false,nullptr,ETeleportType::TeleportPhysics);
        TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
        if(It)It->ShowPlanet();
    }
    if(View==0&&Previous==4&&Runtime)
        SetActorLocation(StrategicLocation,false,nullptr,ETeleportType::TeleportPhysics);
    if(View==2)
    {
        GetCharacterMovement()->SetMovementMode(MOVE_Walking);
        Camera->AttachToComponent(GetRootComponent(),FAttachmentTransformRules::SnapToTargetNotIncludingScale);
        Camera->SetRelativeLocation(FVector(0,0,64));
        Camera->bUsePawnControlRotation=true;
        Visual->SetVisibility(false);
        if(APlayerController* PC=Cast<APlayerController>(Controller))
        {PC->bShowMouseCursor=false;PC->SetInputMode(FInputModeGameOnly());}
    }
    else
    {
        if(View==3 && Runtime)
        {
            TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
            if(It)
            {
                FVector Focus;
                if(It->GetSettlementFocus(Focus))
                    SetActorLocation(Focus+FVector(0,0,120),false,nullptr,ETeleportType::TeleportPhysics);
            }
        }
        if(Runtime)GetCharacterMovement()->SetMovementMode(MOVE_Flying);
        Camera->bUsePawnControlRotation=false;
        Camera->AttachToComponent(Arm,FAttachmentTransformRules::SnapToTargetNotIncludingScale);
        DesiredArmLength=Lengths[View];
        Visual->SetVisibility(!Runtime);
        if(APlayerController* PC=Cast<APlayerController>(Controller))
        {PC->bShowMouseCursor=true;PC->SetInputMode(FInputModeGameAndUI());}
    }
    if(Controller)
    {
        DesiredRotation=FRotator(Pitches[View],Controller->GetControlRotation().Yaw,0);
        if(View==2||Previous==2){Controller->SetControlRotation(DesiredRotation);bCameraTransition=false;}
        else bCameraTransition=true;
    }
}
void AHexLandExplorer::Select()
{
    APlayerController* PC = Cast<APlayerController>(Controller);
    if(PC)
        if(auto* HUD=Cast<AHexLandMapHUD>(PC->GetHUD()))
        {
            float X,Y;
            if(PC->GetMousePosition(X,Y)&&HUD->HandleMapClick(X,Y))return;
        }
    FHitResult Hit;
    bool HitFound=false;
    if(PC && View==2)
    {
        FVector Eye; FRotator Rotation;
        PC->GetPlayerViewPoint(Eye,Rotation);
        HitFound=GetWorld()->LineTraceSingleByChannel(Hit,Eye,Eye+Rotation.Vector()*1500,ECC_Visibility);
    }
    else if(PC) HitFound=PC->GetHitResultUnderCursor(ECC_Visibility,false,Hit);
    if (HitFound)
    {
        for(TActorIterator<AHexLandRuntimeWorld> It(GetWorld());It;++It) It->SelectAt(Hit.ImpactPoint);
        UE_LOG(LogTemp, Display, TEXT("HexLand selection: %s at %s"), *GetNameSafe(Hit.GetActor()), *Hit.ImpactPoint.ToString());
    }
}
AHexLandDemoMode::AHexLandDemoMode()
{
    DefaultPawnClass = AHexLandExplorer::StaticClass();
    HUDClass = AHexLandMapHUD::StaticClass();
}


void AHexLandExplorer::BuildSettlement()
{
    for(TActorIterator<AHexLandRuntimeWorld> It(GetWorld());It;++It) It->BuildSelected(TEXT("buildSettlement"));
}
void AHexLandExplorer::BuildRoad()
{
    for(TActorIterator<AHexLandRuntimeWorld> It(GetWorld());It;++It) It->BuildSelected(TEXT("buildRoad"));
}
void AHexLandExplorer::Upgrade()
{
    for(TActorIterator<AHexLandRuntimeWorld> It(GetWorld());It;++It) It->BuildSelected(TEXT("upgrade"));
}
void AHexLandDemoMode::StartPlay()
{
    if(FParse::Param(FCommandLine::Get(), TEXT("HexLandRuntime")))
        GetWorld()->SpawnActor<AHexLandRuntimeWorld>();
    Super::StartPlay();
}

AActor* AHexLandDemoMode::ChoosePlayerStart_Implementation(AController* Player)
{
    if(FParse::Param(FCommandLine::Get(),TEXT("HexLandRuntime")))
        return GetWorld()->SpawnActor<APlayerStart>(FVector(0,0,250),FRotator::ZeroRotator);
    return Super::ChoosePlayerStart_Implementation(Player);
}

void AHexLandExplorer::ToggleMap()
{
    if(auto* PC=Cast<APlayerController>(Controller))
        if(auto* HUD=Cast<AHexLandMapHUD>(PC->GetHUD()))HUD->ToggleMap();
}
void AHexLandExplorer::AdvanceTurn()
{
    for(TActorIterator<AHexLandRuntimeWorld> It(GetWorld());It;++It)It->AdvanceTurn();
}

void AHexLandExplorer::PossessedBy(AController* NewController)
{
    Super::PossessedBy(NewController);
    if(NewController)NewController->SetControlRotation(FRotator(-55,0,0));
    if(FParse::Param(FCommandLine::Get(),TEXT("HexLandRuntime")))
        Arm->bDoCollisionTest=false;
}
