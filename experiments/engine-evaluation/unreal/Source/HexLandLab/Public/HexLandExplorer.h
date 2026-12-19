#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameFramework/GameModeBase.h"
#include "HexLandExplorer.generated.h"

class UCameraComponent;
class USpringArmComponent;
class UStaticMeshComponent;
UCLASS()
class HEXLANDLAB_API AHexLandExplorer : public ACharacter
{
    GENERATED_BODY()
public:
    AHexLandExplorer();
    virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;
private:
    UPROPERTY() TObjectPtr<USpringArmComponent> Arm;
    UPROPERTY() TObjectPtr<UCameraComponent> Camera;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Visual;
    int32 View = 0;
    bool bMovementTest = false;
    float TestElapsed = 0;
    FVector TestStart = FVector::ZeroVector;
    void Forward(float Value);
    void Right(float Value);
    void CycleView();
    void Select();
};

UCLASS()
class HEXLANDLAB_API AHexLandDemoMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AHexLandDemoMode();
};
