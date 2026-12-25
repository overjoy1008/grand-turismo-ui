#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "Circuit.h"
#include "Bodywork.h"
#include "DrivingMode.generated.h"

UCLASS()
class UDrivePort : public UObject
{
    GENERATED_BODY()
public:
    UFUNCTION() void Receive(int32 Sequence, const FString& Data);
    TFunction<void(int32,const FString&)> OnPacket;
};

struct FDriveSession
{
    int32 Frame=0, Gear=1, Shift=0, Page=0, Bias=0;
    bool Auto=true, Downshift=false, Invalid=false;
    double V=0, Rpm=950, Accel=0, Brake=0, Turn=0, Station=-36.1, Offset=2.45, Yaw=0;
    double Odometer=0, Fuel=100;
};

UCLASS()
class ARearViewHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
    UPROPERTY() TObjectPtr<class UTextureRenderTarget2D> RearImage;
};

UCLASS()
class ADrivingMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    ADrivingMode();
    virtual void BeginPlay() override;
    virtual void Tick(float Dt) override;
    virtual void EndPlay(const EEndPlayReason::Type Reason) override;
private:
    UPROPERTY() TObjectPtr<UDrivePort> Port;
    UPROPERTY() TObjectPtr<class USoundWaveProcedural> Synth;
    UPROPERTY() TObjectPtr<class UAudioComponent> Output;
    void ResetAudioStream();
    TSharedPtr<class SWebBrowser> Browser;
    FString Script;
    FDriveSession Session;
    FCircuit Track;
    FBodywork Body;
    bool Bumper=false;
    UPROPERTY() TObjectPtr<class USceneCaptureComponent2D> Rear;
    void SelectView(bool UseBumper);
    void FollowVehicle();
    void ReadDisplayKeys(APlayerController* PC);
    bool Survey=false, Tour=false, BodyStudy=false, GaugeTour=false;
    bool MfdTour=false;
    TArray<FString> MfdKeys;
    int32 FilmStart=0, FilmLength=840;
    TArray<FString> TourFrames;
    void InspectTrack();
    void SaveGaugeFrame(int32 Width,int32 Height,const TArray<FColor>& Pixels);
    double Elapsed=0, Waiting=0;
    TArray<double> Path;
    TArray<uint8> Samples;
    int32 Sent=0, Received=0, Layers=15, Verify=0, ShiftKey=0;
    bool Paused=false, Audit=false, Capture=false, Radar=false, Ready=false, Smoke=false;
    TSet<FKey> Held;
    int32 EmptyBuffers=0, SmokePhase=0;
    bool Priming=true;
    double LiveTime=0;
    void Exercise(APlayerController* PC);
    void Handle(int32 Sequence,const FString& Data);
    void Attach();
    FString Step(APlayerController* PC,int32 PreRoll=-1);
    void Inspect();
};
