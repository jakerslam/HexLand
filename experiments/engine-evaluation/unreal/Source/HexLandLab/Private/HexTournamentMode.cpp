#include "HexTournamentMode.h"
#include "HexTournamentRPG.h"
#include "AbilitySystemComponent.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Animation/AnimSequence.h"
#include "Animation/AnimSingleNodeInstance.h"
#include "GameFramework/PlayerController.h"
#include "Engine/DirectionalLight.h"
#include "Engine/SkyLight.h"
#include "Engine/PointLight.h"
#include "Components/PointLightComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/LightComponent.h"
#include "Engine/SkeletalMesh.h"
#include "EngineUtils.h"
#include "InputCoreTypes.h"
#include "UObject/ConstructorHelpers.h"
#include "Camera/CameraActor.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformMisc.h"
#include "UnrealClient.h"

AHexTournamentCharacter::AHexTournamentCharacter()
{
    Abilities=CreateDefaultSubobject<UAbilitySystemComponent>(TEXT("Abilities"));
    RPG=CreateDefaultSubobject<UHexTournamentRPG>(TEXT("RPG"));
    PrimaryActorTick.bCanEverTick=true;
    bUseControllerRotationYaw=false;
    GetCharacterMovement()->bOrientRotationToMovement=true;
    GetCharacterMovement()->MaxWalkSpeed=320;
    GetCharacterMovement()->RotationRate=FRotator(0,540,0);
    Arm=CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraArm"));
    Arm->SetupAttachment(GetRootComponent());
    Arm->TargetArmLength=340;
    Arm->bUsePawnControlRotation=true;
    Arm->bEnableCameraLag=true;
    Arm->CameraLagSpeed=12;
    Arm->SetRelativeLocation(FVector(0,0,55));
    Camera=CreateDefaultSubobject<UCameraComponent>(TEXT("Camera"));
    Camera->SetupAttachment(Arm);
    static ConstructorHelpers::FObjectFinder<USkeletalMesh> MeshAsset(TEXT("/Game/HexLand/AnimatedV2/robbers/robber/robber.robber"));
    if(MeshAsset.Succeeded()) GetMesh()->SetSkeletalMesh(MeshAsset.Object);
    GetMesh()->SetRelativeLocation(FVector(0,0,-88));
    GetMesh()->SetRelativeRotation(FRotator(0,-90,0));
    GetMesh()->SetRelativeScale3D(FVector(1));
}

void AHexTournamentCharacter::BeginPlay()
{
    Super::BeginPlay();
    Abilities->InitAbilityActorInfo(this,this);
    if(HasAuthority()) Abilities->GiveAbility(FGameplayAbilitySpec(UHexTournamentRecoveryAbility::StaticClass(),1));
    RPG->AddItem(TEXT("Travel cloak"));
    const FString Base=TEXT("/Game/HexLand/AnimatedV2/robbers/robber/robberHexRigidRig_HEX_");
    Idle=LoadObject<UAnimSequence>(nullptr,*(Base+TEXT("Idle")));
    Walk=LoadObject<UAnimSequence>(nullptr,*(Base+TEXT("Walk")));
    Run=LoadObject<UAnimSequence>(nullptr,*(Base+TEXT("Run")));
    if(Idle) GetMesh()->PlayAnimation(Idle,true);
}

static void SetTournamentNight(UWorld* World, bool Night)
{
    for(TActorIterator<ADirectionalLight> It(World);It;++It)
    {
        It->SetActorRotation(Night?FRotator(20,-35,0):FRotator(-35,-35,0));
        It->GetLightComponent()->SetIntensity(Night?0.35f:6.f);
        It->GetLightComponent()->SetLightColor(Night?FLinearColor(0.48f,0.64f,1.f):FLinearColor(1.f,0.88f,0.72f));
    }
    for(TActorIterator<APointLight> It(World);It;++It)
        It->GetLightComponent()->SetVisibility(Night);
    for(TActorIterator<ASkyLight> It(World);It;++It)
    {
        It->GetLightComponent()->SetIntensity(Night?0.08f:1.f);
        It->GetLightComponent()->RecaptureSky();
    }
}

void AHexTournamentCharacter::SetNight(bool Night)
{
    bNight=Night;
    SetTournamentNight(GetWorld(),Night);
}

void AHexTournamentCharacter::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    APlayerController* PC=Cast<APlayerController>(Controller);
    if(!PC) return;
    float MouseX=0,MouseY=0;
    PC->GetInputMouseDelta(MouseX,MouseY);
    AddControllerYawInput(MouseX*0.18f);
    if(!bOverview) AddControllerPitchInput(-MouseY*0.18f);
    const FRotator Yaw(0,PC->GetControlRotation().Yaw,0);
    const FVector Forward=FRotationMatrix(Yaw).GetUnitAxis(EAxis::X);
    const FVector Right=FRotationMatrix(Yaw).GetUnitAxis(EAxis::Y);
    const float X=(PC->IsInputKeyDown(EKeys::W)?1.f:0.f)-(PC->IsInputKeyDown(EKeys::S)?1.f:0.f);
    const float Y=(PC->IsInputKeyDown(EKeys::D)?1.f:0.f)-(PC->IsInputKeyDown(EKeys::A)?1.f:0.f);
    const bool JumpDown=PC->IsInputKeyDown(EKeys::SpaceBar);
    const bool E=PC->IsInputKeyDown(EKeys::E), Q=PC->IsInputKeyDown(EKeys::Q), Recover=PC->IsInputKeyDown(EKeys::R);
    if(!bOverview && JumpDown && !bJumpWasDown) Jump();
    if(!JumpDown && bJumpWasDown) StopJumping();
    if(E&&!bEWasDown) RPG->Interact();
    if(Q&&!bQWasDown) RPG->EquipNext();
    if(Recover&&!bRWasDown) RPG->ActivateRecovery();
    bJumpWasDown=JumpDown; bEWasDown=E; bQWasDown=Q; bRWasDown=Recover;
    const bool Sprint=PC->IsInputKeyDown(EKeys::LeftShift);
    if(!bOverview)
    {
        AddMovementInput(Forward,X);
        AddMovementInput(Right,Y);
    }
    GetCharacterMovement()->MaxWalkSpeed=Sprint?580:320;
    const bool V=PC->IsInputKeyDown(EKeys::V), N=PC->IsInputKeyDown(EKeys::N);
    if(V&&!bVWasDown)
    {
        if(!bOverview) GroundPitch=FRotator::NormalizeAxis(PC->GetControlRotation().Pitch);
        bOverview=!bOverview;
    }
    if(N&&!bNWasDown) SetNight(!bNight);
    bVWasDown=V; bNWasDown=N;
    Blend=FMath::FInterpTo(Blend,bOverview?1.f:0.f,DeltaSeconds,3.f);
    Arm->TargetArmLength=FMath::Lerp(340.f,3500.f,Blend);
    if(bOverview || Blend>0.01f)
    {
        FRotator R=PC->GetControlRotation();
        R.Pitch=FMath::FInterpTo(FRotator::NormalizeAxis(R.Pitch),bOverview?-65.f:GroundPitch,DeltaSeconds,3.f);
        PC->SetControlRotation(R);
    }
    const float Speed=GetVelocity().Size2D();
    UAnimSequence* Clip=Speed<15?Idle:(Sprint?Run:Walk);
    if(Clip && GetMesh()->GetSingleNodeInstance() && GetMesh()->GetSingleNodeInstance()->GetCurrentAsset()!=Clip) GetMesh()->PlayAnimation(Clip,true);
}

AHexTournamentMode::AHexTournamentMode()
{
    PrimaryActorTick.bCanEverTick=true;
    DefaultPawnClass=AHexTournamentCharacter::StaticClass();
}

void AHexTournamentMode::StartPlay()
{
    Super::StartPlay();
    FParse::Value(FCommandLine::Get(),TEXT("TournamentCapture="),CaptureVariant);
    FParse::Value(FCommandLine::Get(),TEXT("TournamentStudioCapture="),StudioLabel);
    FParse::Value(FCommandLine::Get(),TEXT("TournamentStudioMovie="),StudioMovieLabel);
    if(!CaptureVariant.IsEmpty())
        IFileManager::Get().MakeDirectory(*(FPaths::ProjectSavedDir()/TEXT("TournamentCapture")/CaptureVariant),true);
}

void AHexTournamentMode::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    if(!StudioLabel.IsEmpty()) TickStudioCapture();
    if(!StudioMovieLabel.IsEmpty()) { TickStudioMovie(); return; }
    if(!bRPGTestFinished && FParse::Param(FCommandLine::Get(),TEXT("TournamentRPGTest")))
    {
        APlayerController* Controller=GetWorld()->GetFirstPlayerController();
        APawn* Pawn=Controller ? Controller->GetPawn() : nullptr;
        UHexTournamentRPG* RPG=Pawn ? Pawn->FindComponentByClass<UHexTournamentRPG>() : nullptr;
        AHexTournamentVillager* Villager=nullptr;
        TActorIterator<AHexTournamentVillager> Villagers(GetWorld());
        if(Villagers) Villager=*Villagers;
        if(RPG && Villager)
        {
            const float Before=RPG->Health;
            Villager->Interact(RPG);
            RPG->EquipNext();
            RPG->ActivateRecovery();
            const bool Passed=RPG->Health>Before && !RPG->Inventory.Contains(FName(TEXT("Healing tonic"))) && !RPG->Equipped.IsNone();
            UE_LOG(LogTemp,Display,TEXT("TOURNAMENT_RPG_TEST %s health=%.0f"),Passed?TEXT("PASS"):TEXT("FAIL"),RPG->Health);
            bRPGTestFinished=true;
            FPlatformMisc::RequestExit(false);
        }
    }
    if(CaptureVariant.IsEmpty()) return;
    APlayerController* PC=GetWorld()->GetFirstPlayerController();
    if(!PC || !PC->GetPawn()) return;
    if(!bCaptureStarted)
    {
        CaptureCamera=GetWorld()->SpawnActor<ACameraActor>();
        if(!CaptureCamera) return;
        CaptureCamera->GetCameraComponent()->SetFieldOfView(65.f);
        bCaptureStarted=true;
    }
    CaptureTime+=DeltaSeconds;
    if(CaptureTime>1.f && CaptureTime<3.f) FrameTimes.Add(DeltaSeconds*1000);
    if(CaptureTime>=3.f && FrameTimes.Num()>0)
    {
        FrameTimes.Sort();
        auto P=[this](float V){return FrameTimes[FMath::Clamp(FMath::RoundToInt((FrameTimes.Num()-1)*V),0,FrameTimes.Num()-1)];};
        UE_LOG(LogTemp,Display,TEXT("TOURNAMENT_BASELINE %s frames=%d p50=%.2f p95=%.2f p99=%.2f"),*CaptureVariant,FrameTimes.Num(),P(.5f),P(.95f),P(.99f));
        FrameTimes.Reset();
        // Do not collect another sample after the warmup window.
    }
    // Time-based runtime captures of the same authored island, not editor renders.
    static const FVector Positions[]={
        FVector(175,-300,255), FVector(-20,-48,17), FVector(-140,-85,16),
        FVector(-80,20,32), FVector(76,-58,15), FVector(-20,-48,17)
    };
    static const FVector Targets[]={
        FVector(-30,0,4), FVector(-35,-12,9), FVector(-150,-35,10),
        FVector(-143,90,34), FVector(130,-30,5), FVector(-35,-12,9)
    };
    static const TCHAR* Names[]={TEXT("aerial"),TEXT("village"),TEXT("forest"),TEXT("mountain"),TEXT("harbor"),TEXT("night")};
    if(ShotIndex<6)
    {
        const FVector P=Positions[ShotIndex]*100, T=Targets[ShotIndex]*100;
        CaptureCamera->SetActorLocationAndRotation(P,(T-P).Rotation());
        PC->SetViewTarget(CaptureCamera);
        if(ShotIndex==5) SetTournamentNight(GetWorld(),true);
        if(CaptureTime>3.5f+ShotIndex*2.5f && !FScreenshotRequest::IsScreenshotRequested())
        {
            const FString File=FPaths::ProjectSavedDir()/TEXT("TournamentCapture")/CaptureVariant/(FString(Names[ShotIndex])+TEXT(".png"));
            FScreenshotRequest::RequestScreenshot(File,false,false);
            ++ShotIndex;
        }
        return;
    }
    if(!bMovieStarted)
    {
        SetTournamentNight(GetWorld(),false);
        PC->GetPawn()->SetActorLocation(FVector(-3500,-2800,1300),false);
        PC->SetControlRotation(FRotator(-8,70,0));
        PC->SetViewTarget(PC->GetPawn());
        bMovieStarted=true;
        NextFrame=CaptureTime+2;
    }
    if(MovieFrame<0) return;
    if(MovieFrame<120)
    {
        // Drive CharacterMovement on every frame, independently of screenshot cadence.
        PC->GetPawn()->AddMovementInput(FVector(0.34f,0.94f,0),1);
        if(CaptureTime>NextFrame)
        {
            if(!FScreenshotRequest::IsScreenshotRequested())
            {
                const FString File=FPaths::ProjectSavedDir()/TEXT("TournamentCapture")/CaptureVariant/FString::Printf(TEXT("MovieFrame%05d.png"),MovieFrame);
                FScreenshotRequest::RequestScreenshot(File,false,false);
                ++MovieFrame;
                NextFrame=CaptureTime+1.f/15.f;
            }
        }
    }
    else if(MovieFrame==120)
    {
        UE_LOG(LogTemp,Display,TEXT("TOURNAMENT_CAPTURE_COMPLETE %s"),*CaptureVariant);
        MovieFrame=-1;
    }
}
