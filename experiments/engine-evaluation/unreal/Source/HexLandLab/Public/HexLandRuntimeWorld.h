#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Interfaces/IHttpRequest.h"
#include "HexLandRuntimeWorld.generated.h"

class UProceduralMeshComponent;
class UBoxComponent;
class FJsonObject;
class AHUD;
class UHierarchicalInstancedStaticMeshComponent;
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
    virtual void Tick(float DeltaSeconds) override;
    void SelectAt(const FVector& Position);
    void BuildSelected(const FString& Type);
    void SwitchMap(const FString& Mode,const FString& Scenario,int32 Seed,const FString& Geography,bool Spherical);
    void DrawProductionLabels(AHUD* HUD);
    void AdvanceTurn();
    bool CanAdvanceTurn() const { return TurnCommand.IsValid() && !bBusy; }
    const TArray<TSharedPtr<FJsonObject>>& GetChoices() const { return Choices; }
    void SubmitChoice(int32 Index);
    void SubmitDiscard(const int32* Counts);
    void QuickSave();
    void QuickLoad();
    void ShowPlanet();
    void SetPlanetView(bool Enabled) { bPlanetView=Enabled; }
    bool IsPlanetView() const { return bPlanetView; }
    bool GetSettlementFocus(FVector& Position) const;
private:
    UPROPERTY() TObjectPtr<UBoxComponent> Floor;
    UPROPERTY() TObjectPtr<AActor> PlanetActor;
    UPROPERTY() TObjectPtr<AActor> OceanActor;
    UPROPERTY() TArray<TObjectPtr<AActor>> Managed;
    UPROPERTY() TMap<FString,TObjectPtr<AActor>> Construction;
    UPROPERTY() TArray<TObjectPtr<UHierarchicalInstancedStaticMeshComponent>> Vegetation;
    TArray<TPair<FVector,int32>> ProductionLabels;
    TArray<TPair<FVector,FString>> PortLabels;
    TSharedPtr<FJsonObject> TurnCommand;
    FString StatusLine;
    TArray<TSharedPtr<FJsonObject>> Choices;
    TArray<FHexLandTarget> Targets;
    FVector Selection = FVector::ZeroVector;
    bool bSelected = false;
    bool bBusy = false;
    bool bPlanetView = false;
    TWeakObjectPtr<AActor> TravelingRobber;
    FVector TravelStart=FVector::ZeroVector,TravelEnd=FVector::ZeroVector;
    FString TravelIdle;
    float TravelElapsed=0,TravelDuration=0;
    int32 TestStep = 0;
    int32 TerrainBuildCount = 0;
    void AdvanceTest();
    FString Session;
    void Request(const FString& Route, const TSharedPtr<FJsonObject>& Body, bool bWorld);
    void Receive(FHttpRequestPtr Request, FHttpResponsePtr Response, bool bSuccess, bool bWorld);
    void ReceivePlanet(FHttpResponsePtr Response,bool bSuccess);
    void GenerateTerrain(const TSharedPtr<FJsonObject>& Data);
    void Reconcile(const TSharedPtr<FJsonObject>& Data);
};
