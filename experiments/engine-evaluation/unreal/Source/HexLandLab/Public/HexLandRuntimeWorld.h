#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Interfaces/IHttpRequest.h"
#include "HexLandRuntimeWorld.generated.h"

class UProceduralMeshComponent;
class UBoxComponent;
class FJsonObject;
class AHUD;
class ADirectionalLight;
class ASkyLight;
class AExponentialHeightFog;
class UHierarchicalInstancedStaticMeshComponent;
class UProceduralMeshComponent;
struct FHexLandTarget
{
    FString Type;
    TSharedPtr<FJsonObject> Command;
    FVector Position = FVector::ZeroVector;
};
struct FHexUnitMotion
{
    TWeakObjectPtr<AActor> Actor;
    TArray<FVector> Points;
    float Elapsed=0,Duration=0;
    float YawOffset=0;
    FRotator FinalRotation=FRotator::ZeroRotator;
    FString IdleAnimation;
    bool bRestoreRotation=false;
    bool bSettling=false,bHasSettle=false;
    FVector SettlePosition=FVector::ZeroVector;
    float SettleElapsed=0;
};
struct FHexWakeSample
{
    FVector Position=FVector::ZeroVector,Heading=FVector::ForwardVector;
    float Age=0;
};
struct FHexShipWake
{
    TWeakObjectPtr<AActor> Actor;
    TArray<FHexWakeSample> Samples;
    float SampleClock=0;
    bool bHasGeometry=false;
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
    void DrawProductionLabels(AHUD* HUD,UCanvas* Canvas);
    void AdvanceTurn();
    bool CanAdvanceTurn() const { return TurnCommand.IsValid() && !bBusy; }
    const FString& GetPlayerSummary() const { return PlayerSummary; }
    const FString& GetInventorySummary() const { return InventorySummary; }
    const FString& GetExpansionSummary() const { return ExpansionSummary; }
    FString GetFeedback() const;
    bool IsRequestPending() const { return bBusy; }
    bool CanOfferTrade() const { return !TradePlayerId.IsEmpty()&&!TradePlayerNames.IsEmpty()&&!bBusy; }
    bool TradeHasGoods() const { return TradeMode==TEXT("goods"); }
    bool TradeHasGold() const { return bTradeGold; }
    const TArray<FString>& GetTradePlayerNames() const { return TradePlayerNames; }
    void SubmitTrade(int32 Target,const int32* Give,const int32* Receive);
    const TArray<TSharedPtr<FJsonObject>>& GetChoices() const { return Choices; }
    const TArray<int32>& GetMenuChoices() const { return MenuChoices; }
    void SubmitChoice(int32 Index);
    bool BeginTargeting(int32 Index);
    void CancelTargeting();
    bool IsTargeting() const { return !TargetingType.IsEmpty(); }
    const FString& GetTargetingType() const { return TargetingType; }
    const TArray<int32>& GetTargetOptions() const { return TargetOptions; }
    void SubmitDiscard(const int32* Counts);
    void QuickSave();
    void QuickLoad();
    void ShowPlanet();
    void SetPlanetView(bool Enabled);
    void RestoreRegionalFog();
    bool IsPlanetView() const { return bPlanetView; }
    double GetGlobeRadius() const { return GlobeRadius; }
    void SetNight(bool Enabled);
    void SetAtmosphere(bool Enabled);
    void SetWindLevel(int32 Level);
    bool IsNight() const { return bNight; }
    bool HasAtmosphere() const { return bAtmosphereEnabled; }
    int32 GetWindLevel() const { return WindLevel; }
    bool GetSettlementFocus(FVector& Position) const;
    bool GetCavalryFocus(FVector& Position) const;
    bool GetRoadFocus(FVector& Position) const;
    FVector RoadFocus=FVector::ZeroVector;
    bool bHasRoadFocus=false;
private:
    UPROPERTY() TObjectPtr<UBoxComponent> Floor;
    UPROPERTY() TObjectPtr<AActor> PlanetActor;
    UPROPERTY() TObjectPtr<AActor> OceanActor;
    UPROPERTY() TObjectPtr<ADirectionalLight> SunActor;
    UPROPERTY() TObjectPtr<ADirectionalLight> MoonActor;
    UPROPERTY() TObjectPtr<ASkyLight> SkyActor;
    bool bNight=false, bAtmosphereEnabled=false;
    UPROPERTY() TObjectPtr<AExponentialHeightFog> FogActor;
    bool bCachedSky=false;
    FTimerHandle SkyCaptureTimer;
    void RefreshCachedSky();
    int32 WindLevel=1, CloudSeed=0;
    TSharedPtr<FJsonObject> CloudBounds;
    UPROPERTY() TArray<TObjectPtr<AActor>> Clouds;
    TArray<FVector> CloudOrigins;
    float CloudTime=0,CloudSpan=0,CloudCenterX=0;
    TMap<FString,FHexUnitMotion> UnitMotions;
    TMap<FString,FHexShipWake> ShipWakes;
    void UpdateShipWakes(float DeltaSeconds);
    void ClearShipWakes();
    TMap<FString,float> UnitHeadings;
    TMap<FString,FString> UnitClips;
    void BeginUnitMotions(const TSharedPtr<FJsonObject>& Data);
    void CreateClouds(const TSharedPtr<FJsonObject>& Bounds,int32 Seed);
    UPROPERTY() TArray<TObjectPtr<AActor>> Managed;
    UPROPERTY() TMap<FString,TObjectPtr<AActor>> Construction;
    UPROPERTY() TMap<FString,TObjectPtr<AActor>> TerrainTiles;
    UPROPERTY() TArray<TObjectPtr<UHierarchicalInstancedStaticMeshComponent>> Vegetation;
    TArray<TPair<FVector,int32>> ProductionLabels;
    TArray<TPair<FVector,FString>> PortLabels;
    TSharedPtr<FJsonObject> TurnCommand;
    TSharedPtr<FJsonObject> SuggestedCommand;
    FString StatusLine;
    FString PlayerSummary,InventorySummary,ExpansionSummary,Feedback;
    double FeedbackUntil=0;
    void SetFeedback(const FString& Text);
    TArray<TSharedPtr<FJsonObject>> Choices;
    TArray<int32> MenuChoices;
    FString TradePlayerId,TradeMode;
    bool bTradeGold=false;
    TArray<FString> TradePlayerIds,TradePlayerNames;
    FString TargetingType;
    TArray<int32> TargetOptions;
    TArray<FHexLandTarget> Targets;
    FVector Selection = FVector::ZeroVector;
    bool bSelected = false;
    bool bBusy = false;
    bool bPlanetView = false;
    double GlobeRadius=0;
    TWeakObjectPtr<AActor> TravelingRobber;
    FVector TravelStart=FVector::ZeroVector,TravelEnd=FVector::ZeroVector;
    FString TravelIdle;
    float TravelElapsed=0,TravelDuration=0;
    float RobberHeading=0;
    bool bHasRobberHeading=false;
    int32 TestStep = 0;
    bool bTestMotionIssued=false;
    bool bKnightTestReady=false;
    bool bTargetTestIssued=false;
    bool bMissionCaptureRequested=false;
    bool bPairTestIssued=false;
    int32 TerrainBuildCount = 0;
    void AdvanceTest();
    FString Session;
    void Request(const FString& Route, const TSharedPtr<FJsonObject>& Body, bool bWorld);
    void Receive(FHttpRequestPtr Request, FHttpResponsePtr Response, bool bSuccess, bool bWorld);
    void ReceivePlanet(FHttpResponsePtr Response,bool bSuccess);
    void GenerateTerrain(const TSharedPtr<FJsonObject>& Data);
    void UpdateTerrainTiles(const TArray<TSharedPtr<FJsonValue>>& Tiles);
    void Reconcile(const TSharedPtr<FJsonObject>& Data);
};
