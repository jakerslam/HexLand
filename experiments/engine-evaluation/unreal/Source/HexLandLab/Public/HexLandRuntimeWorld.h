#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Interfaces/IHttpRequest.h"
#include "HexLandRuntimeWorld.generated.h"

class UProceduralMeshComponent;
class UBoxComponent;
class FJsonObject;
struct FHexLandTarget
{
    FString Type;
    TSharedPtr<FJsonObject> Command;
    FVector Position = FVector::ZeroVector;
};

UCLASS()
class HEXLANDLAB_API AHexLandRuntimeWorld : public AActor
{
    GENERATED_BODY()
public:
    AHexLandRuntimeWorld();
    virtual void BeginPlay() override;
    void SelectAt(const FVector& Position);
    void BuildSelected(const FString& Type);
private:
    UPROPERTY() TObjectPtr<UBoxComponent> Floor;
    UPROPERTY() TArray<TObjectPtr<AActor>> Managed;
    UPROPERTY() TMap<FString,TObjectPtr<AActor>> Construction;
    TArray<FHexLandTarget> Targets;
    FVector Selection = FVector::ZeroVector;
    bool bSelected = false;
    bool bBusy = false;
    int32 TestStep = 0;
    void AdvanceTest();
    FString Session;
    void Request(const FString& Route, const TSharedPtr<FJsonObject>& Body, bool bWorld);
    void Receive(FHttpRequestPtr Request, FHttpResponsePtr Response, bool bSuccess, bool bWorld);
    void GenerateTerrain(const TSharedPtr<FJsonObject>& Data);
    void Reconcile(const TSharedPtr<FJsonObject>& Data);
};
