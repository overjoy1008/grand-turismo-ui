#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/Pawn.h"
#include "GameFramework/HUD.h"
#include "MapleCar.generated.h"

struct FMapleCircuit
{
    TArray<FVector2D> Points;
    double Length = 0;
    void Generate(UWorld* World);
    FVector2D At(double Distance) const;
    FVector2D Direction(double Distance) const;
    FVector Surface(double Distance, double Offset, double Height = 0) const;
};

struct FMapleInputs
{
    double Gas = 0, Brake = 0, Turn = 0;
    bool Hand = false, Reverse = false, Up = false, Down = false;
    bool Mode = false, Reset = false, Recover = false, Pause = false, Help = false;
};

struct FMapleState
{
    double Time = 0, Best = 0, Last = 0, Travel = 0, Side = 0, Angle = 0;
    double Speed = 0, Gas = 0, Brake = 0, Wheel = 0, Rpm = 950, Cut = 0, Abs = 0;
    double Shift = 0, Blip = 0, Pulse = 0, Slip = 0, Shake = 0;
    int Gear = 1, Lap = 1;
    bool Automatic = true, Started = false, Paused = false, Invalid = false;
    void Change(int Target);
    void Advance(const FMapleInputs& Input, double Dt, const FMapleCircuit& Track);
};

UCLASS()
class AMapleMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AMapleMode();
};

UCLASS()
class AMapleCar : public APawn
{
    GENERATED_BODY()
public:
    AMapleCar();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;
    virtual void EndPlay(const EEndPlayReason::Type Reason) override;
    FMapleCircuit Track;
    FMapleState Drive;
    FMapleInputs Input;
    bool Help = true;
    UPROPERTY() TObjectPtr<class UFont> DisplayFont;
private:
    UPROPERTY() TObjectPtr<class USoundWaveProcedural> Wave;
    UPROPERTY() TObjectPtr<class UAudioComponent> Audio;
    double Phase = 0, LastRpm = 950, Remainder = 0;
    FRandomStream Noise{412};
    FMapleInputs Held;
    void ReadControls(APlayerController* PC);
    void StreamAudio();
    bool Capture = false;
    TArray<uint8> Recording;
    int TestFrame = -1, Failures = 0;
    void Verify(APlayerController* PC);
};

UCLASS()
class AMapleHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
};
