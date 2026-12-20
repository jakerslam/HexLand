#pragma once

#include "Subsystems/WorldSubsystem.h"
#include "HexAlsStudyCapture.generated.h"

class ACameraActor;
class UPrimitiveComponent;

// Opt-in capture and movement driver for the isolated ALS evaluation only.
UCLASS()
class UHexAlsStudyCapture : public UTickableWorldSubsystem
{
    GENERATED_BODY()
public:
    virtual bool ShouldCreateSubsystem(UObject* Outer) const override;
    virtual void Tick(float DeltaTime) override;
    virtual TStatId GetStatId() const override { RETURN_QUICK_DECLARE_CYCLE_STAT(UHexAlsStudyCapture, STATGROUP_Tickables); }
    virtual bool IsTickable() const override { return !bComplete; }
private:
    TWeakObjectPtr<ACameraActor> CaptureCamera;
    TWeakObjectPtr<UPrimitiveComponent> GroundComponent;
    FString Label;
    double Start = 0;
    double NextFrame = 0;
    int32 Frame = 0;
    bool bComplete = false;
    bool bPositioned = false;
    double NextDiagnostic = 0;
};
