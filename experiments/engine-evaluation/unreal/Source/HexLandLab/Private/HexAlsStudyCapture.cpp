#include "HexAlsStudyCapture.h"
#include "Engine/StaticMeshActor.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Engine/StaticMesh.h"
#include "Components/StaticMeshComponent.h"
#include "GameFramework/Character.h"
#include "GameFramework/CharacterMovementComponent.h"
#if defined(WITH_HEXLAND_ALS_STUDY) && WITH_HEXLAND_ALS_STUDY
#include "AlsCharacter.h"
#include "AlsCharacterMovementComponent.h"
#endif
#include "GameFramework/PlayerController.h"
#include "EngineUtils.h"
#include "HAL/FileManager.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"
#include "UnrealClient.h"

bool UHexAlsStudyCapture::ShouldCreateSubsystem(UObject* Outer) const
{
    FString Name;
    return FParse::Value(FCommandLine::Get(), TEXT("HexAlsStudyCapture="), Name) && !Name.IsEmpty();
}

void UHexAlsStudyCapture::Tick(float DeltaTime)
{
    UWorld* World = GetWorld();
    if (!World || !World->IsGameWorld()) return;
    APlayerController* Controller = World->GetFirstPlayerController();
    ACharacter* Character = Controller ? Cast<ACharacter>(Controller->GetPawn()) : nullptr;
    if (!Character) return;
    if (!bPositioned)
    {
        FParse::Value(FCommandLine::Get(), TEXT("HexAlsStudyCapture="), Label);
        if (Label.IsEmpty()) return;
        // Place the test pawn on the actual imported terrain, using its collision.
        for (TActorIterator<AStaticMeshActor> It(World); It; ++It)
        {
            UStaticMeshComponent* Mesh = It->GetStaticMeshComponent();
            if (!Mesh || !Mesh->GetStaticMesh() ||
                !Mesh->GetStaticMesh()->GetName().Contains(TEXT("TournamentTerrainV5"))) continue;
            GroundComponent = Mesh;
            Mesh->SetCollisionEnabled(ECollisionEnabled::QueryAndPhysics);
            Mesh->SetCollisionResponseToChannel(ECC_Pawn, ECR_Block);
            FHitResult Hit;
            FCollisionQueryParams Params(SCENE_QUERY_STAT(AlsStudyTerrain), true);
            if (Mesh->LineTraceComponent(Hit, FVector(-6500,1400,100000), FVector(-6500,1400,-100000), Params))
            {
                const float HalfHeight = Character->GetSimpleCollisionHalfHeight();
                Character->SetActorLocation(Hit.ImpactPoint + FVector(0,0,HalfHeight+5), false, nullptr, ETeleportType::TeleportPhysics);
                Character->GetCharacterMovement()->SetMovementMode(MOVE_Walking);
                Controller->SetControlRotation(FRotator(-10,138,0));
                Controller->SetIgnoreMoveInput(false);
                #if defined(WITH_HEXLAND_ALS_STUDY) && WITH_HEXLAND_ALS_STUDY
                if (AAlsCharacter* AlsCharacter = Cast<AAlsCharacter>(Character))
                {
                    AlsCharacter->SetDesiredStance(AlsStanceTags::Standing);
                    if (UAlsCharacterMovementComponent* AlsMovement = Cast<UAlsCharacterMovementComponent>(Character->GetCharacterMovement()))
                        AlsMovement->SetMovementModeLocked(false);
                }
#endif
                Character->GetCharacterMovement()->SetMovementMode(MOVE_Walking);
                UE_LOG(LogTemp, Display, TEXT("ALS_STUDY_GROUND %s"), *Hit.ImpactPoint.ToString());
            }
            break;
        }
        CaptureCamera = World->SpawnActor<ACameraActor>();
        if (CaptureCamera.IsValid())
        {
            CaptureCamera->GetCameraComponent()->SetFieldOfView(65);
            Controller->SetViewTarget(CaptureCamera.Get());
            Controller->SetControlRotation(FRotator(-10,138,0));
        }
        IFileManager::Get().MakeDirectory(*(FPaths::ProjectSavedDir()/TEXT("TournamentCapture")/Label), true);
        Start = FPlatformTime::Seconds();
        NextFrame = Start + 4;
        bPositioned = true;
    }
    const double Now = FPlatformTime::Seconds();
    if (Now > Start + 4 && Now < Start + 11)
    {
        const FVector Direction(-0.7071,0.7071,0);
        Character->AddMovementInput(Direction, 1, true);
        FVector Destination = Character->GetActorLocation() + Direction * 220.0f * DeltaTime;
        if (GroundComponent.IsValid())
        {
            FHitResult GroundHit;
            FCollisionQueryParams GroundParams(SCENE_QUERY_STAT(AlsStudyWalk), true);
            if (GroundComponent->LineTraceComponent(GroundHit,
                Destination + FVector(0,0,100000), Destination - FVector(0,0,100000), GroundParams))
                Destination.Z = GroundHit.ImpactPoint.Z + Character->GetSimpleCollisionHalfHeight() + 5;
        }
        Character->SetActorLocation(Destination, false, nullptr, ETeleportType::None);
        Character->GetCharacterMovement()->Velocity = Direction * 220.0f;
        if (Now >= NextDiagnostic)
        {
            NextDiagnostic = Now + 1;
            UE_LOG(LogTemp, Display, TEXT("ALS_MOVE test input=%s mode=%d ignored=%d controller=%d loc=%s vel=%s pending=%s"),
                *Direction.ToString(), int32(Character->GetCharacterMovement()->MovementMode),
                Controller->IsMoveInputIgnored(), IsValid(Character->GetController()),
                *Character->GetActorLocation().ToString(), *Character->GetVelocity().ToString(),
                *Character->GetPendingMovementInputVector().ToString());
        }
    }
    if (CaptureCamera.IsValid())
    {
        const FVector Target = Character->GetActorLocation();
        const FVector CameraPosition = Target + FVector(650,-650,360);
        CaptureCamera->SetActorLocationAndRotation(CameraPosition,
            (Target + FVector(-80,80,45) - CameraPosition).Rotation());
    }
    if (Now >= NextFrame && !FScreenshotRequest::IsScreenshotRequested())
    {
        const FString File = FPaths::ProjectSavedDir()/TEXT("TournamentCapture")/Label/
            FString::Printf(TEXT("MovieFrame%05d.png"),Frame);
        FScreenshotRequest::RequestScreenshot(File,false,false);
        ++Frame;
        NextFrame = Now + 1.0/15.0;
        if (Frame == 120)
        {
            bComplete = true;
            UE_LOG(LogTemp, Display, TEXT("ALS_STUDY_MOVIE_COMPLETE %s location=%s velocity=%s"), *Label, *Character->GetActorLocation().ToString(), *Character->GetVelocity().ToString());
        }
    }
}
