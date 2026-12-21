#include "HexTournamentMode.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Camera/PlayerCameraManager.h"
#include "GameFramework/PlayerController.h"
#include "HAL/PlatformTime.h"
#include "HAL/PlatformMemory.h"
#include "HAL/IConsoleManager.h"
#include "Misc/EngineVersion.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonWriter.h"
#include "Serialization/JsonSerializer.h"
#include "UnrealClient.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"

void AHexTournamentMode::TickStudioCapture()
{
    if(bStudioFinished) return;
    APlayerController* PC=GetWorld()->GetFirstPlayerController();
    if(!PC || !PC->GetPawn()) return;
    const double Now=FPlatformTime::Seconds();
    if(!StudioCamera)
    {
        StudioCamera=GetWorld()->SpawnActor<ACameraActor>();
        if(!StudioCamera) return;
        // Keep authored-island captures unchanged; generated-region captures can
        // supply a world-space camera and target with six comma-separated values.
        FVector Position(-6500,1400,650), Target(-10000,4500,1850);
        FString CameraOverride;
        if(FParse::Value(FCommandLine::Get(),TEXT("TournamentStudioCamera="),CameraOverride,false))
        {
            TArray<FString> Values;
            CameraOverride.ParseIntoArray(Values,TEXT(","),true);
            if(Values.Num()==6)
            {
                Position=FVector(FCString::Atof(*Values[0]),FCString::Atof(*Values[1]),FCString::Atof(*Values[2]));
                Target=FVector(FCString::Atof(*Values[3]),FCString::Atof(*Values[4]),FCString::Atof(*Values[5]));
            }
        }
        StudioCamera->SetActorLocationAndRotation(Position,(Target-Position).Rotation());
        StudioCamera->GetCameraComponent()->bConstrainAspectRatio=false;
        StudioCamera->GetCameraComponent()->SetFieldOfView(65);
        PC->SetViewTarget(StudioCamera);
        StudioStart=StudioLast=Now;
        return;
    }
    const double Elapsed=Now-StudioStart;
    const FString Folder=FPaths::ProjectSavedDir()/TEXT("StudioCapture");
    if(!bStudioCaptured && Elapsed>=4)
    {
        IFileManager::Get().MakeDirectory(*Folder,true);
        FScreenshotRequest::RequestScreenshot(Folder/(StudioLabel+TEXT(".png")),false,false);
        bStudioCaptured=true;
    }
    // Allow rendering and screenshot readback to settle before sampling.
    if(Elapsed>=7 && Elapsed<=22 && StudioLast>=StudioStart+7)
        StudioFrameMs.Add((Now-StudioLast)*1000.0);
    StudioLast=Now;
    if(Elapsed<22 || StudioFrameMs.Num()<2) return;
    StudioFrameMs.Sort();
    auto Percentile=[this](double Fraction)
    {
        return StudioFrameMs[FMath::Clamp(FMath::RoundToInt((StudioFrameMs.Num()-1)*Fraction),0,StudioFrameMs.Num()-1)];
    };
    auto Data=MakeShared<FJsonObject>();
    Data->SetStringField(TEXT("engineVersion"),FEngineVersion::Current().ToString());
    Data->SetStringField(TEXT("commandLine"),FCommandLine::Get());
    Data->SetStringField(TEXT("sampleMethod"),TEXT("wall-clock frame intervals, 7 to 22 seconds after camera lock"));
    Data->SetNumberField(TEXT("samples"),StudioFrameMs.Num());
    Data->SetNumberField(TEXT("p50Ms"),Percentile(.50));
    Data->SetNumberField(TEXT("p95Ms"),Percentile(.95));
    Data->SetNumberField(TEXT("p99Ms"),Percentile(.99));
    Data->SetNumberField(TEXT("processPhysicalBytes"),FPlatformMemory::GetStats().UsedPhysical);
    if(APlayerCameraManager* Camera=PC->PlayerCameraManager)
    {
        const FVector P=Camera->GetCameraLocation();
        const FRotator R=Camera->GetCameraRotation();
        auto Triple=[](double A,double B,double C)
        {
            TArray<TSharedPtr<FJsonValue>> V;
            V.Add(MakeShared<FJsonValueNumber>(A)); V.Add(MakeShared<FJsonValueNumber>(B)); V.Add(MakeShared<FJsonValueNumber>(C));
            return V;
        };
        Data->SetArrayField(TEXT("cameraPositionCm"),Triple(P.X,P.Y,P.Z));
        Data->SetArrayField(TEXT("cameraPitchYawRoll"),Triple(R.Pitch,R.Yaw,R.Roll));
        Data->SetNumberField(TEXT("horizontalFov"),Camera->GetFOVAngle());
        Data->SetStringField(TEXT("projection"),TEXT("perspective"));
    }
    if(GEngine && GEngine->GameViewport && GEngine->GameViewport->Viewport)
    {
        const FIntPoint Size=GEngine->GameViewport->Viewport->GetSizeXY();
        TArray<TSharedPtr<FJsonValue>> V;
        V.Add(MakeShared<FJsonValueNumber>(Size.X)); V.Add(MakeShared<FJsonValueNumber>(Size.Y));
        Data->SetArrayField(TEXT("viewport"),V);
    }
    auto Cvars=MakeShared<FJsonObject>();
    for(const TCHAR* Name:{TEXT("r.ScreenPercentage"),TEXT("r.AntiAliasingMethod"),
        TEXT("r.DynamicGlobalIlluminationMethod"),TEXT("r.ReflectionMethod"),
        TEXT("r.Shadow.Virtual.Enable"),TEXT("r.VSync"),TEXT("t.MaxFPS"),
        TEXT("sg.ViewDistanceQuality"),TEXT("sg.ShadowQuality"),TEXT("sg.TextureQuality")})
        if(IConsoleVariable* Var=IConsoleManager::Get().FindConsoleVariable(Name))
            Cvars->SetStringField(Name,Var->GetString());
    Data->SetObjectField(TEXT("rendererCvars"),Cvars);
    FString Output;
    auto Writer=TJsonWriterFactory<>::Create(&Output);
    FJsonSerializer::Serialize(Data,Writer);
    FFileHelper::SaveStringToFile(Output,*(Folder/(StudioLabel+TEXT(".json"))));
    bStudioFinished=true;
    UE_LOG(LogTemp,Display,TEXT("TOURNAMENT_STUDIO_CAPTURE_COMPLETE %s"),*StudioLabel);
}

// A slow, repeatable ground-level camera move for environment review.
void AHexTournamentMode::TickStudioMovie()
{
    APlayerController* PC=GetWorld()->GetFirstPlayerController();
    if(!PC || !PC->GetPawn() || StudioMovieFrame>=120) return;
    const double Now=FPlatformTime::Seconds();
    if(!StudioMovieCamera)
    {
        StudioMovieCamera=GetWorld()->SpawnActor<ACameraActor>();
        if(!StudioMovieCamera) return;
        StudioMovieCamera->GetCameraComponent()->bConstrainAspectRatio=false;
        StudioMovieCamera->GetCameraComponent()->SetFieldOfView(65);
        IFileManager::Get().MakeDirectory(*(FPaths::ProjectSavedDir()/TEXT("TournamentCapture")/StudioMovieLabel),true);
        PC->SetViewTarget(StudioMovieCamera);
        StudioMovieStart=Now;
        StudioMovieNext=Now+3;
    }
    const double T=FMath::Clamp((Now-StudioMovieStart-3)/8,0.0,1.0);
    const double Ease=T*T*(3-2*T);
    const FVector P=FMath::Lerp(FVector(-6500,1400,650),FVector(-7300,2150,720),Ease);
    const FVector Target=FMath::Lerp(FVector(-10000,4500,1850),FVector(-10300,4800,1850),Ease);
    StudioMovieCamera->SetActorLocationAndRotation(P,(Target-P).Rotation());
    if(Now>=StudioMovieNext && !FScreenshotRequest::IsScreenshotRequested())
    {
        const FString File=FPaths::ProjectSavedDir()/TEXT("TournamentCapture")/StudioMovieLabel/
            FString::Printf(TEXT("MovieFrame%05d.png"),StudioMovieFrame);
        FScreenshotRequest::RequestScreenshot(File,false,false);
        ++StudioMovieFrame;
        StudioMovieNext=Now+1.0/15.0;
        if(StudioMovieFrame==120)
            UE_LOG(LogTemp,Display,TEXT("TOURNAMENT_STUDIO_MOVIE_COMPLETE %s"),*StudioMovieLabel);
    }
}
