#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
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
    int32 Frame=0, Gear=1, Shift=0;
    bool Auto=true, Downshift=false, Invalid=false;
    double V=0, Rpm=950, Accel=0, Brake=0, Turn=0, Station=-36.1, Offset=2.45, Yaw=0;
    double Odometer=0, Fuel=100;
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
    TSharedPtr<class SWebBrowser> Browser;
    FString Script;
    FDriveSession Session;
    FCircuit Track;
    FBodywork Body;
    bool Survey=false, Tour=false, BodyStudy=false;
    TArray<FString> TourFrames;
    void InspectTrack();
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
    FString Step(APlayerController* PC);
    void Inspect();
};
