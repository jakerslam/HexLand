#include "HexLandExplorer.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/InputComponent.h"
#include "InputCoreTypes.h"
#include "GameFramework/PlayerController.h"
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
    if (Controller) Controller->SetControlRotation(FRotator(-55, 0, 0));
    if (APlayerController* PC = Cast<APlayerController>(Controller))
    {
        PC->bShowMouseCursor = true;
        PC->SetInputMode(FInputModeGameAndUI());
    }
    if (GEngine) GEngine->AddOnScreenDebugMessage(-1, 12, FColor::Yellow,
        TEXT("WASD move | mouse look | V change view | click select"));
}
void AHexLandExplorer::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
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
    Input->BindKey(EKeys::V, IE_Pressed, this, &AHexLandExplorer::CycleView);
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
    View = (View + 1) % 3;
    const float Lengths[] = {850, 360, 170};
    const float Pitches[] = {-55, -30, -12};
    Arm->TargetArmLength = Lengths[View];
    if (Controller) Controller->SetControlRotation(FRotator(Pitches[View], Controller->GetControlRotation().Yaw, 0));
}
void AHexLandExplorer::Select()
{
    APlayerController* PC = Cast<APlayerController>(Controller);
    FHitResult Hit;
    if (PC && PC->GetHitResultUnderCursor(ECC_Visibility, false, Hit))
        UE_LOG(LogTemp, Display, TEXT("HexLand selection: %s at %s"), *GetNameSafe(Hit.GetActor()), *Hit.ImpactPoint.ToString());
}
AHexLandDemoMode::AHexLandDemoMode()
{
    DefaultPawnClass = AHexLandExplorer::StaticClass();
}
