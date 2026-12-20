#pragma once
#include "CoreMinimal.h"
#include "GameFramework/HUD.h"
#include "HexLandMapHUD.generated.h"
class FJsonObject;

UCLASS()
class HEXLANDLAB_API AHexLandMapHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void BeginPlay() override;
    virtual void DrawHUD() override;
    bool HandleMapClick(float X,float Y);
    void ToggleMap() { bOpen=!bOpen; }
private:
    TSharedPtr<FJsonObject> Catalog;
    bool bOpen=false;
    bool bHudTestDone=false;
    bool bEnvironmentTestDone=false;
    bool bChoices=false;
    int32 ChoicePage=0;
    bool bDiscard=false;
    bool bDiscardGoods=false;
    int32 DiscardCounts[8]={};
    int32 DiscardRequired=0;
    bool bTrade=false;
    bool bEnvironment=false;
    int32 TradeTarget=0,TradeGive[9]={},TradeReceive[9]={};
    int32 ModeIndex=0,ScenarioIndex=0,GeoIndex=0;
    int32 Seed=42851,Binding=0;
    FString ValueAt(const FString& Field,int32 Index) const;
    void Apply();
    float UiScale() const;
    float UiWidth() const;
    float UiHeight() const;
    void UiRect(FLinearColor Color,float X,float Y,float W,float H);
    void UiText(const FString& Text,FLinearColor Color,float X,float Y,UFont* Font,float Scale,bool Shadow);
    struct FQueuedText { FString Text; FLinearColor Color; float X,Y,Scale; UFont* Font; };
    TArray<FQueuedText> TextQueue;
    void FlushUiText();
};
