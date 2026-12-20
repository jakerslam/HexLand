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
    virtual void PossessedBy(AController* NewController) override;
    virtual void Tick(float DeltaSeconds) override;
    void CycleView();
    void FitBoard(FVector Center, FVector Extent);
    void FocusReview(FVector Center);
    float StrategicDistance=10500;
    FVector StrategicLocation=FVector::ZeroVector;
    float DesiredArmLength=850;
    FRotator DesiredRotation=FRotator::ZeroRotator;
    bool bCameraTransition=false;
    float OrthoWidthPerArm=1.1547f;
    void ZoomIn();
    void ZoomOut();
    void AdjustZoom(float Factor);
    bool IsGroundView() const { return View==2; }
private:
    UPROPERTY() TObjectPtr<USpringArmComponent> Arm;
    UPROPERTY() TObjectPtr<UCameraComponent> Camera;
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Visual;
    int32 View = 0;
    int32 GlobeTestStage=0;
    bool bGlobeTransition=false;
    float GlobeElapsed=0,GlobeStartArm=0,GlobeEndArm=0;
    FVector GlobeStartLocation=FVector::ZeroVector,GlobeEndLocation=FVector::ZeroVector;
    void BeginGlobeTransition(bool Enter,double Radius);
    bool bMovementTest = false;
    float TestElapsed = 0;
    FVector TestStart = FVector::ZeroVector;
    void Forward(float Value);
    void Right(float Value);
    void Select();
    void ToggleMap();
    void AdvanceTurn();
    void BuildSettlement();
    void BuildRoad();
    void Upgrade();
};

UCLASS()
class HEXLANDLAB_API AHexLandDemoMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AHexLandDemoMode();
    virtual void StartPlay() override;
    virtual AActor* ChoosePlayerStart_Implementation(AController* Player) override;
};
