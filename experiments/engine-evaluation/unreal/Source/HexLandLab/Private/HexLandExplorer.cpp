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
        Arm->TargetArmLength=8500;
        GetCharacterMovement()->MaxWalkSpeed=450;
        Visual->SetVisibility(false);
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
    if(Controller&&FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeCapture"))&&
       !FParse::Param(FCommandLine::Get(),TEXT("HexRuntimeGround")))
    {
        SetActorLocation(FVector(0,0,250),false,nullptr,ETeleportType::TeleportPhysics);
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
void AHexLandExplorer::CycleView()
{
    View = (View + 1) % 4;
    const bool Runtime=FParse::Param(FCommandLine::Get(),TEXT("HexLandRuntime"));
    const float Lengths[] = {Runtime?8500.f:850.f, Runtime?2200.f:360.f, 170.f, 950.f};
    const float Pitches[] = {-55, -30, 0, -35};
    if(View==2)
    {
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
        Camera->bUsePawnControlRotation=false;
        Camera->AttachToComponent(Arm,FAttachmentTransformRules::SnapToTargetNotIncludingScale);
        Arm->TargetArmLength=Lengths[View];
        Visual->SetVisibility(!Runtime);
        if(APlayerController* PC=Cast<APlayerController>(Controller))
        {PC->bShowMouseCursor=true;PC->SetInputMode(FInputModeGameAndUI());}
    }
    if (Controller) Controller->SetControlRotation(FRotator(Pitches[View], Controller->GetControlRotation().Yaw, 0));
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
