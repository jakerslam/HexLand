#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameFramework/GameModeBase.h"
#include "HexTournamentMode.generated.h"

class USpringArmComponent;
class UCameraComponent;
class UAnimSequence;
class UHexTournamentRPG;
class UAbilitySystemComponent;

UCLASS()
class HEXLANDLAB_API AHexTournamentCharacter : public ACharacter
{
    GENERATED_BODY()
public:
    AHexTournamentCharacter();
    virtual void Tick(float DeltaSeconds) override;
    virtual void BeginPlay() override;
private:
    UPROPERTY() TObjectPtr<USpringArmComponent> Arm;
    UPROPERTY() TObjectPtr<UCameraComponent> Camera;
    UPROPERTY() TObjectPtr<UAnimSequence> Idle;
    UPROPERTY() TObjectPtr<UAnimSequence> Walk;
    UPROPERTY() TObjectPtr<UAnimSequence> Run;
    UPROPERTY() TObjectPtr<UHexTournamentRPG> RPG;
    UPROPERTY() TObjectPtr<UAbilitySystemComponent> Abilities;
    bool bJumpWasDown=false, bEWasDown=false, bQWasDown=false, bRWasDown=false;
    bool bOverview=false, bVWasDown=false, bNWasDown=false;
    float Blend=0;
    float GroundPitch=-12;
    void SetNight(bool Night);
    bool bNight=false;
};

UCLASS()
class HEXLANDLAB_API AHexTournamentMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AHexTournamentMode();
    virtual void StartPlay() override;
    virtual void Tick(float DeltaSeconds) override;
private:
    UPROPERTY() TObjectPtr<class ACameraActor> CaptureCamera;
    FString CaptureVariant;
    float CaptureTime=0, NextFrame=0;
    int32 ShotIndex=0, MovieFrame=0;
    bool bCaptureStarted=false, bMovieStarted=false, bRPGTestFinished=false;
    TArray<float> FrameTimes;
    // Fixed-camera studio capture and a wall-clock sampling window.
    FString StudioLabel;
    UPROPERTY() TObjectPtr<class ACameraActor> StudioCamera;
    double StudioStart=0, StudioLast=0;
    bool bStudioCaptured=false, bStudioFinished=false;
    TArray<double> StudioFrameMs;
    void TickStudioCapture();
    FString StudioMovieLabel;
    UPROPERTY() TObjectPtr<class ACameraActor> StudioMovieCamera;
    double StudioMovieStart=0, StudioMovieNext=0;
    int32 StudioMovieFrame=0;
    void TickStudioMovie();
};
