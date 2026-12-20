#include "HexLandMapHUD.h"
#include "HexLandRuntimeWorld.h"
#include "EngineUtils.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "HttpModule.h"
#include "Interfaces/IHttpResponse.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"

static TArray<int32> TradeGoods(const AHexLandRuntimeWorld& World)
{
    TArray<int32> Goods={0,1,2,3,4};
    if(World.TradeHasGoods())Goods.Append({5,6,7});
    if(World.TradeHasGold())Goods.Add(8);
    return Goods;
}
static const TCHAR* TradeGoodNames[]={TEXT("Wood"),TEXT("Brick"),TEXT("Ore"),TEXT("Wheat"),TEXT("Wool"),
    TEXT("Paper"),TEXT("Cloth"),TEXT("Coin"),TEXT("Gold")};

void AHexLandMapHUD::BeginPlay()
{
    Super::BeginPlay();
    int32 Port=47933;
    FParse::Value(FCommandLine::Get(),TEXT("HexBridgePort="),Port);
    auto Request=FHttpModule::Get().CreateRequest();
    Request->SetURL(FString::Printf(TEXT("http://127.0.0.1:%d/catalog"),Port));
    Request->SetVerb(TEXT("POST"));
    Request->SetContentAsString(TEXT("{}"));
    Request->OnProcessRequestComplete().BindWeakLambda(this,[this](FHttpRequestPtr,FHttpResponsePtr R,bool Ok)
    {
        if(Ok&&R.IsValid()&&R->GetResponseCode()==200)
            FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(R->GetContentAsString()),Catalog);
    });
    Request->ProcessRequest();
}
FString AHexLandMapHUD::ValueAt(const FString& Field,int32 Index) const
{
    if(!Catalog.IsValid()) return TEXT("Loading catalog");
    const TArray<TSharedPtr<FJsonValue>>* Values=nullptr;
    if(!Catalog->TryGetArrayField(Field,Values)||!Values->IsValidIndex(Index)) return TEXT("");
    if((*Values)[Index]->Type==EJson::String)return (*Values)[Index]->AsString();
    return (*Values)[Index]->AsObject()->GetStringField(TEXT("label"));
}
void AHexLandMapHUD::DrawHUD()
{
    Super::DrawHUD();
    if(!Canvas)return;
    for(TActorIterator<AHexLandRuntimeWorld> It(GetWorld());It;++It)
        if(It->IsPlanetView())
        {
            DrawText(TEXT("Globe  |  V  Return to board"),FLinearColor(1,.85,.55),20,20,GEngine->GetSmallFont(),1,false);
            return;
        }
    for(TActorIterator<AHexLandRuntimeWorld> It(GetWorld());It;++It)
    {
        It->DrawProductionLabels(this);
        if(!bOpen)
        {
            const FLinearColor Panel(.035,.055,.065,1),Gold(1,.8,.42);
            const float Width=FMath::Min(630.f,Canvas->ClipX-40);
            const float Height=It->GetExpansionSummary().IsEmpty()?74.f:98.f;
            DrawRect(Panel,20,16,Width,Height);
            DrawRect(Gold,20,16,3,Height);
            DrawText(It->GetPlayerSummary().IsEmpty()?TEXT("HexLand  /  Connecting to game engine"):*It->GetPlayerSummary(),
                Gold,32,24,GEngine->GetSmallFont(),1,false);
            DrawText(It->GetInventorySummary(),FLinearColor::White,32,47,GEngine->GetSmallFont(),1,false);
            if(!It->GetExpansionSummary().IsEmpty())
                DrawText(It->GetExpansionSummary(),Gold,32,70,GEngine->GetSmallFont(),1,false);
            const FString Message=It->GetFeedback();
            if(!Message.IsEmpty()||It->IsRequestPending())
            {
                DrawRect(Panel,20,Height+24,Width,36);
                DrawText(Message.IsEmpty()?TEXT("Processing action…"):Message,
                    Gold,32,Height+32,GEngine->GetSmallFont(),1,false);
            }
            if(It->IsTargeting()&&!It->GetTargetOptions().IsEmpty())
            {
                DrawRect(Panel,20,170,470,45+35*It->GetTargetOptions().Num());
                DrawText(TEXT("Choose an action at this location"),Gold,32,177,GEngine->GetSmallFont(),1,false);
                for(int32 I=0;I<It->GetTargetOptions().Num();I++)
                {
                    const int32 Index=It->GetTargetOptions()[I];
                    if(!It->GetChoices().IsValidIndex(Index))continue;
                    DrawRect(FLinearColor(.12,.17,.19,1),30,205+I*35,450,31);
                    DrawText(It->GetChoices()[Index]->GetStringField(TEXT("label")),FLinearColor::White,40,212+I*35,GEngine->GetSmallFont(),1,false);
                }
            }
            if(It->IsTargeting())
                DrawText(TEXT("Choose a gold destination marker"),Gold,20,Canvas->ClipY-110,GEngine->GetSmallFont(),1,false);
        }
    }
    if(!bOpen)
    {
        DrawText(TEXT("Select a marker  ·  B  Settlement  ·  U  Upgrade  ·  R  Road  ·  F1  Maps  ·  V  Camera"),FLinearColor::White,20,Canvas->ClipY-80,GEngine->GetSmallFont(),1,false);
        DrawRect(FLinearColor(.16,.22,.25,1),170,Canvas->ClipY-55,110,38);
        DrawText(TEXT("Quick save"),FLinearColor::White,180,Canvas->ClipY-45,GEngine->GetSmallFont(),1,false);
        DrawRect(FLinearColor(.16,.22,.25,1),290,Canvas->ClipY-55,110,38);
        DrawText(TEXT("Quick load"),FLinearColor::White,300,Canvas->ClipY-45,GEngine->GetSmallFont(),1,false);
        DrawRect(FLinearColor(.16,.22,.25,1),20,Canvas->ClipY-55,140,38);
        TActorIterator<AHexLandRuntimeWorld> WorldIt(GetWorld());
        DrawText(WorldIt&&WorldIt->IsTargeting()?TEXT("Cancel target"):bChoices?TEXT("Close actions"):TEXT("Actions"),FLinearColor::White,32,Canvas->ClipY-45,GEngine->GetSmallFont(),1,false);
        if(WorldIt&&WorldIt->CanOfferTrade()&&!WorldIt->IsTargeting())
        {
            DrawRect(FLinearColor(.16,.22,.25,1),410,Canvas->ClipY-55,110,38);
            DrawText(TEXT("Trade"),FLinearColor::White,420,Canvas->ClipY-45,GEngine->GetSmallFont(),1,false);
        }
        if(bTrade&&WorldIt&&WorldIt->CanOfferTrade())
        {
            const auto Goods=TradeGoods(**WorldIt);
            const auto& Players=WorldIt->GetTradePlayerNames();
            const FLinearColor Gold(1,.8,.42),Panel(.035,.055,.065,1),Row(.12,.17,.19,1);
            DrawRect(Panel,20,145,500,115+Goods.Num()*32);
            DrawText(TEXT("Player trade"),Gold,32,152,GEngine->GetMediumFont(),1,false);
            DrawRect(Row,30,183,480,32);
            DrawText(FString::Printf(TEXT("Partner  <     %s     >"),*Players[FMath::Clamp(TradeTarget,0,Players.Num()-1)]),
                FLinearColor::White,40,190,GEngine->GetSmallFont(),1,false);
            DrawText(TEXT("Offer"),Gold,267,205,GEngine->GetSmallFont(),1,false);
            DrawText(TEXT("Request"),Gold,400,205,GEngine->GetSmallFont(),1,false);
            for(int32 I=0;I<Goods.Num();I++)
            {
                const int32 G=Goods[I],Y=225+I*32;
                DrawRect(Row,30,Y,480,29);
                DrawText(TradeGoodNames[G],FLinearColor::White,40,Y+6,GEngine->GetSmallFont(),1,false);
                DrawText(TEXT("−"),Gold,254,Y+6,GEngine->GetSmallFont(),1,false);
                DrawText(FString::FromInt(TradeGive[G]),Gold,283,Y+6,GEngine->GetSmallFont(),1,false);
                DrawText(TEXT("+"),Gold,320,Y+6,GEngine->GetSmallFont(),1,false);
                DrawText(TEXT("−"),Gold,388,Y+6,GEngine->GetSmallFont(),1,false);
                DrawText(FString::FromInt(TradeReceive[G]),Gold,418,Y+6,GEngine->GetSmallFont(),1,false);
                DrawText(TEXT("+"),Gold,457,Y+6,GEngine->GetSmallFont(),1,false);
            }
            const float Footer=230+Goods.Num()*32;
            DrawText(TEXT("Send offer"),Gold,40,Footer,GEngine->GetSmallFont(),1,false);
            DrawText(TEXT("Cancel"),Gold,420,Footer,GEngine->GetSmallFont(),1,false);
        }
        if(bDiscard)
        {
            DrawRect(FLinearColor(.045,.065,.075,1),20,90,470,360);
            DrawText(FString::Printf(TEXT("Discard resources  /  %d required"),DiscardRequired),FLinearColor(1,.8,.42),32,100,GEngine->GetMediumFont(),1,false);
            const TCHAR* Names[]={TEXT("Wood"),TEXT("Brick"),TEXT("Ore"),TEXT("Wheat"),TEXT("Wool"),TEXT("Paper"),TEXT("Cloth"),TEXT("Coin")};
            const int32 Rows=bDiscardGoods?8:5,Step=bDiscardGoods?31:48;
            for(int32 I=0;I<Rows;I++)
            {
                const int32 Y=135+I*Step;
                DrawRect(FLinearColor(.12,.17,.19,1),30,Y,450,Step-4);
                DrawText(FString::Printf(TEXT("%s     %d"),Names[I],DiscardCounts[I]),FLinearColor::White,40,Y+5,GEngine->GetSmallFont(),1,false);
                DrawText(TEXT("−"),FLinearColor(1,.8,.42),390,Y+5,GEngine->GetSmallFont(),1,false);
                DrawText(TEXT("+"),FLinearColor(1,.8,.42),450,Y+5,GEngine->GetSmallFont(),1,false);
            }
            DrawText(TEXT("Confirm discard"),FLinearColor(1,.8,.42),32,390,GEngine->GetSmallFont(),1,false);
        }
        else if(bChoices)
        {
            TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
            if(It)
            {
                const auto& Items=It->GetChoices();
                const auto& Menu=It->GetMenuChoices();
                const int32 Pages=FMath::Max(1,FMath::DivideAndRoundUp(Menu.Num(),8));
                const int32 Page=FMath::Clamp(ChoicePage,0,Pages-1);
                DrawRect(FLinearColor(.045,.065,.075,1),20,90,470,360);
                DrawText(TEXT("Actions"),FLinearColor(1,.8,.42),32,99,GEngine->GetMediumFont(),1,false);
                if(Items.IsEmpty())DrawText(TEXT("No additional actions available"),FLinearColor::White,32,135,GEngine->GetSmallFont(),1,false);
                for(int32 Row=0;Row<8&&Page*8+Row<Menu.Num();Row++)
                {
                    DrawRect(FLinearColor(.12,.17,.19,1),30,130+Row*35,450,31);
                    const auto& Item=Items[Menu[Page*8+Row]];
                    FString Label=Item->GetStringField(TEXT("label"));
                    const TSharedPtr<FJsonObject>* Target=nullptr;
                    if(Item->TryGetObjectField(TEXT("target"),Target))
                    {
                        FString Head,Tail;
                        if(Label.Split(TEXT(" · "),&Head,&Tail))Label=Head;
                        Label+=TEXT("  /  Choose on map");
                    }
                    DrawText(Label,FLinearColor::White,40,137+Row*35,GEngine->GetSmallFont(),1,false);
                }
                DrawText(FString::Printf(TEXT("<     Page %d / %d     >"),Page+1,Pages),FLinearColor(1,.8,.42),32,420,GEngine->GetSmallFont(),1,false);
            }
        }
    }
    if(!bOpen)
        for(TActorIterator<AHexLandRuntimeWorld> It(GetWorld());It;++It)
            if(It->CanAdvanceTurn())
            {
                DrawRect(FLinearColor(.15,.32,.23,1),Canvas->ClipX-160,Canvas->ClipY-55,140,38);
                DrawText(TEXT("Roll / End turn"),FLinearColor::White,Canvas->ClipX-145,Canvas->ClipY-45,GEngine->GetSmallFont(),1,false);
                break;
            }
    if(!bOpen)return;
    const float X=30,Y=55,W=440,H=42;
    DrawRect(FLinearColor(.045,.065,.075,.98),X,Y,W,430);
    DrawText(TEXT("HexLand  /  Standard maps"),FLinearColor(1,.8,.42),X+18,Y+12,GEngine->GetMediumFont(),1,false);
    FString Scenario=TEXT(""),Mode=ValueAt(TEXT("modes"),ModeIndex);
    if(Catalog.IsValid())
    {
        const auto& Modes=Catalog->GetArrayField(TEXT("modes"));
        const auto& Scenarios=Modes[ModeIndex]->AsObject()->GetArrayField(TEXT("scenarios"));
        if(Scenarios.IsValidIndex(ScenarioIndex))Scenario=Scenarios[ScenarioIndex]->AsObject()->GetStringField(TEXT("label"));
    }
    const FString Rows[]={TEXT("Mode  ·  ")+Mode,TEXT("Scenario  ·  ")+Scenario,
        TEXT("Seed  ·  ")+FString::FromInt(Seed),TEXT("Geography  ·  ")+ValueAt(TEXT("geographies"),GeoIndex),
        TEXT("Binding  ·  ")+(Binding?FString(TEXT("Spherical")):FString(TEXT("Flat"))),
        TEXT("Board size  ·  Scenario-defined"),TEXT("Generate map"),TEXT("Close")};
    for(int32 I=0;I<8;I++)
    {
        float Top=Y+50+I*H;
        DrawRect(FLinearColor(.11,.16,.18,1),X+12,Top,W-24,H-4);
        DrawText(Rows[I],FLinearColor::White,X+22,Top+9,GEngine->GetSmallFont(),1,false);
        if(I<5) DrawText(TEXT("<     >"),FLinearColor(.95,.74,.39),X+W-70,Top+9,GEngine->GetSmallFont(),1,false);
    }
}
bool AHexLandMapHUD::HandleMapClick(float X,float Y)
{
    for(TActorIterator<AHexLandRuntimeWorld> It(GetWorld());It;++It)
        if(It->IsPlanetView())return true;
    if(!bOpen&&bTrade)
    {
        TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
        if(!It||!It->CanOfferTrade()){bTrade=false;return true;}
        const auto Goods=TradeGoods(**It);
        if(X>=30&&X<=510&&Y>=183&&Y<215)
        {
            const int32 N=It->GetTradePlayerNames().Num();
            if(N)TradeTarget=(TradeTarget+(X<270?N-1:1))%N;
        }
        else if(X>=240&&X<=510&&Y>=225&&Y<225+Goods.Num()*32)
        {
            const int32 G=Goods[FMath::Clamp(int32((Y-225)/32),0,Goods.Num()-1)];
            int32& Count=X<375?TradeGive[G]:TradeReceive[G];
            const float Minus=X<375?270:404,Plus=X<375?310:447;
            if(X<=Minus)Count=FMath::Max(0,Count-1);
            else if(X>=Plus)Count=FMath::Min(19,Count+1);
        }
        else if(Y>=225+Goods.Num()*32&&Y<265+Goods.Num()*32&&X>=30&&X<=510)
        {
            if(X<270)It->SubmitTrade(TradeTarget,TradeGive,TradeReceive);
            bTrade=false;
        }
        return true;
    }
    if(!bOpen&&Canvas&&X>=410&&X<=520&&Y>=Canvas->ClipY-55&&Y<=Canvas->ClipY-17)
    {
        TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
        if(It&&It->CanOfferTrade()&&!It->IsTargeting())
        {
            bTrade=true;bChoices=false;bDiscard=false;TradeTarget=0;
            for(int32 I=0;I<9;I++){TradeGive[I]=0;TradeReceive[I]=0;}
        }
        return true;
    }
    if(!bOpen&&Canvas&&X>=170&&X<=400&&Y>=Canvas->ClipY-55&&Y<=Canvas->ClipY-17)
    {
        TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
        if(It){if(X<=280)It->QuickSave();else if(X>=290)It->QuickLoad();}
        return true;
    }
    if(!bOpen)
    {
        TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
        if(It&&It->IsTargeting())
        {
            if(Canvas&&X>=20&&X<=160&&Y>=Canvas->ClipY-55&&Y<=Canvas->ClipY-17)
            {It->CancelTargeting();return true;}
            const auto& Options=It->GetTargetOptions();
            if(X>=20&&X<=490&&Y>=170&&Y<205+35*Options.Num())
            {
                const int32 Row=int32((Y-205)/35);
                if(Options.IsValidIndex(Row)&&Y>=205)It->SubmitChoice(Options[Row]);
                return true;
            }
        }
    }
    if(!bOpen&&Canvas&&X>=20&&X<=160&&Y>=Canvas->ClipY-55&&Y<=Canvas->ClipY-17)
    {if(bDiscard){bDiscard=false;bChoices=true;}else bChoices=!bChoices;ChoicePage=0;return true;}
    if(!bOpen&&bDiscard&&X>=20&&X<=490&&Y>=130&&Y<=450)
    {
        if(Y>=385)
        {
            int32 Total=0;for(int32 Count:DiscardCounts)Total+=Count;
            if(Total==DiscardRequired)
            {
                TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
                if(It)It->SubmitDiscard(DiscardCounts);
                bDiscard=false;bChoices=false;
            }
        }
        else
        {
            const int32 Step=bDiscardGoods?31:48;
            int32 I=FMath::Clamp(int32((Y-135)/Step),0,bDiscardGoods?7:4);
            if(X>=420)DiscardCounts[I]=FMath::Min(DiscardRequired,DiscardCounts[I]+1);
            else if(X>=360)DiscardCounts[I]=FMath::Max(0,DiscardCounts[I]-1);
        }
        return true;
    }
    if(!bOpen&&bChoices&&X>=20&&X<=490&&Y>=90&&Y<=450)
    {
        TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
        if(!It)return true;
        const auto& Menu=It->GetMenuChoices();
        const int32 Pages=FMath::Max(1,FMath::DivideAndRoundUp(Menu.Num(),8));
        if(Y>=410){ChoicePage=(ChoicePage+(X<255?Pages-1:1))%Pages;return true;}
        if(Y>=130&&Y<410)
        {
            int32 Row=FMath::Clamp(ChoicePage,0,Pages-1)*8+int32((Y-130)/35);
            const auto& Items=It->GetChoices();
            if(Menu.IsValidIndex(Row)&&Items.IsValidIndex(Menu[Row]))
            {
                const int32 Index=Menu[Row];
                auto Command=Items[Index]->GetObjectField(TEXT("command"));
                const FString Type=Command->GetStringField(TEXT("type"));
                if(Type==TEXT("discardResources")||Type==TEXT("discardGoods"))
                {
                    bDiscardGoods=Type==TEXT("discardGoods");
                    DiscardRequired=0;
                    const auto Resources=Command->GetObjectField(bDiscardGoods?TEXT("goods"):TEXT("resources"));
                    for(const auto& Pair:Resources->Values)DiscardRequired+=int32(Pair.Value->AsNumber());
                    for(int32& Count:DiscardCounts)Count=0;
                    bDiscard=true;
                }
                else if(!It->BeginTargeting(Index))It->SubmitChoice(Index);
            }
            bChoices=false;
        }
        return true;
    }
    if(!bOpen&&Canvas&&X>=Canvas->ClipX-160&&X<=Canvas->ClipX-20&&Y>=Canvas->ClipY-55&&Y<=Canvas->ClipY-17)
    {
        TActorIterator<AHexLandRuntimeWorld> It(GetWorld());
        if(It&&It->CanAdvanceTurn()){It->AdvanceTurn();return true;}
    }
    if(!bOpen||X<30||X>470||Y<105||Y>=441)return false;
    const int32 Row=FMath::Clamp(int32((Y-105)/42),0,7);
    if(!Catalog.IsValid())return true;
    const int32 Direction=X<250?-1:1;
    const auto& Modes=Catalog->GetArrayField(TEXT("modes"));
    if(Row==0){ModeIndex=(ModeIndex+Direction+Modes.Num())%Modes.Num();ScenarioIndex=0;}
    if(Row==1){const int32 N=Modes[ModeIndex]->AsObject()->GetArrayField(TEXT("scenarios")).Num();ScenarioIndex=(ScenarioIndex+Direction+N)%N;}
    if(Row==2)Seed+=Direction*(X<115||X>385?100:1);
    if(Row==3){int32 N=Catalog->GetArrayField(TEXT("geographies")).Num();GeoIndex=(GeoIndex+Direction+N)%N;}
    if(Row==4)Binding=1-Binding;
    if(Row==6){Apply();bOpen=false;}
    if(Row==7)bOpen=false;
    return true;
}
void AHexLandMapHUD::Apply()
{
    if(!Catalog.IsValid())return;
    auto Mode=Catalog->GetArrayField(TEXT("modes"))[ModeIndex]->AsObject();
    auto Scenario=Mode->GetArrayField(TEXT("scenarios"))[ScenarioIndex]->AsObject();
    auto Geo=Catalog->GetArrayField(TEXT("geographies"))[GeoIndex]->AsString();
    for(TActorIterator<AHexLandRuntimeWorld> It(GetWorld());It;++It)
        It->SwitchMap(Mode->GetStringField(TEXT("id")),Scenario->GetStringField(TEXT("id")),Seed,Geo,Binding!=0);
}
