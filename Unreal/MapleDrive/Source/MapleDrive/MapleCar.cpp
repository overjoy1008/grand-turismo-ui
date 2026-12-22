#include "MapleCar.h"
#include "Camera/CameraComponent.h"
#include "Engine/Font.h"
#include "Misc/FileHelper.h"
#include "UnrealClient.h"
#include "Components/AudioComponent.h"
#include "GameFramework/PlayerController.h"
#include "Kismet/GameplayStatics.h"
#include "Sound/SoundWaveProcedural.h"

AMapleMode::AMapleMode()
{
    DefaultPawnClass = AMapleCar::StaticClass();
    HUDClass = AMapleHUD::StaticClass();
}

AMapleCar::AMapleCar()
{
    PrimaryActorTick.bCanEverTick = true;
    auto* Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Cockpit"));
    SetRootComponent(Camera);
    Camera->FieldOfView = 83;
}

void AMapleCar::BeginPlay()
{
    Super::BeginPlay();
    Track.Generate(GetWorld());
    DisplayFont=LoadObject<UFont>(nullptr,TEXT("/Engine/EngineFonts/RobotoDistanceField.RobotoDistanceField"));
    if (FParse::Param(FCommandLine::Get(), TEXT("MapleVerify"))) TestFrame = 0;
    Capture=TestFrame==0 && FParse::Param(FCommandLine::Get(),TEXT("MapleCapture"));
    UE_LOG(LogTemp, Display, TEXT("Maple course %.2f m, verify %d"), Track.Length, TestFrame);
    Wave = NewObject<USoundWaveProcedural>(this);
    Wave->SetSampleRate(24000);
    Wave->NumChannels = 1;
    Wave->Duration = INDEFINITELY_LOOPING_DURATION;
    if (!Capture)
    {
        StreamAudio();
        Audio = UGameplayStatics::SpawnSound2D(this, Wave, .72f);
    }
}

void AMapleCar::EndPlay(const EEndPlayReason::Type Reason)
{
    if (Audio) Audio->Stop();
    Super::EndPlay(Reason);
}

void AMapleCar::StreamAudio()
{
    int16 Buffer[1440];
    int N = Capture ? 400 : 1440 - Wave->GetAvailableAudioByteCount()/2;
    for (int J=0; J<N; ++J)
    {
        double Rpm = FMath::Lerp(LastRpm, Drive.Rpm, (J+1.)/N);
        Phase = FMath::Fmod(Phase + 2 * PI * Rpm / (60 * 24000), 2 * PI);
        double Motor = (.55*FMath::Sin(2*Phase)+.25*FMath::Sin(4*Phase)+.13*FMath::Sin(Phase)
            +.07*FMath::Sin(8*Phase)) * (.13+.23*Drive.Gas*(1-Drive.Cut)+.10*Drive.Pulse);
        double Clunk = FMath::Max(0.,(Drive.Shift-.13)*4);
        double Road = (.019*FMath::Abs(Drive.Speed)/25 + Clunk) * (Noise.GetFraction()*2-1);
        double Squeal = Drive.Slip * .105 * FMath::Sin(Phase*7 + Road*7);
        Buffer[J] = Drive.Paused ? 0 : int16(30000*(Motor+Road+Squeal));
    }
    if (Capture) Recording.Append((uint8*)Buffer,N*2);
    else if (N>0) Wave->QueueAudio((uint8*)Buffer, N*2);
    LastRpm = Drive.Rpm;
}

void AMapleCar::ReadControls(APlayerController* PC)
{
    auto Key=[PC](FKey K){return PC->IsInputKeyDown(K);};
    auto Axis=[PC](FKey K){return double(PC->GetInputAnalogKeyState(K));};
    FMapleInputs Next;
    Next.Gas = Key(EKeys::W) ? 1 : FMath::Clamp(Axis(EKeys::Gamepad_RightTriggerAxis),0.,1.);
    Next.Brake = Key(EKeys::S) ? 1 : FMath::Clamp(Axis(EKeys::Gamepad_LeftTriggerAxis),0.,1.);
    double Stick = Axis(EKeys::Gamepad_LeftX);
    Next.Turn = double(Key(EKeys::D))-double(Key(EKeys::A));
    if (!Key(EKeys::D) && !Key(EKeys::A))
        Next.Turn = FMath::Sign(Stick)*FMath::Clamp((FMath::Abs(Stick)-.09)/.91,0.,1.);
    Next.Hand = Key(EKeys::SpaceBar) || Key(EKeys::Gamepad_FaceButton_Right);
    Next.Reverse = Key(EKeys::R) || Key(EKeys::Gamepad_FaceButton_Top);
    Next.Up = Key(EKeys::E) || Key(EKeys::Gamepad_FaceButton_Bottom);
    Next.Down = Key(EKeys::Q) || Key(EKeys::Gamepad_FaceButton_Left);
    Next.Mode = Key(EKeys::M) || Key(EKeys::Gamepad_DPad_Up);
    Next.Pause = Key(EKeys::P) || Key(EKeys::Gamepad_Special_Right);
    Next.Reset = Key(EKeys::Enter);
    Next.Recover = Key(EKeys::T) || Key(EKeys::Gamepad_DPad_Down);
    Next.Help = Key(EKeys::H) || Key(EKeys::Gamepad_Special_Left);
    Input=Next;
    if (Next.Help && !Held.Help) Help=!Help;
    if (Next.Reset && !Held.Reset) Drive=FMapleState{};
    if (Next.Pause && !Held.Pause) Drive.Paused=!Drive.Paused;
    if (!Drive.Paused)
    {
        if (Next.Recover && !Held.Recover)
        {
            Drive.Side=Drive.Angle=Drive.Speed=Drive.Shift=Drive.Blip=Drive.Wheel=0;
            Drive.Gear=1;
            Drive.Invalid=Drive.Started;
        }
        if (Next.Mode && !Held.Mode) Drive.Automatic=!Drive.Automatic;
        int Request=int(Next.Up && !Held.Up)-int(Next.Down && !Held.Down);
        if (Request)
        {
            Drive.Automatic=false;
            Drive.Change(Drive.Gear+Request);
        }
    }
    Held=Next;
}

void AMapleCar::Tick(float Dt)
{
    Super::Tick(Dt);
    auto* PC=Cast<APlayerController>(GetController());
    if (!PC) return;
    if (TestFrame>=0) Verify(PC);
    ReadControls(PC);
    constexpr double Step=1./120;
    Remainder += TestFrame>=0 ? 1./60 : FMath::Min(double(Dt),.125);
    while (Remainder>=Step)
    {
        if (!Drive.Paused) Drive.Advance(Input,Step,Track);
        Remainder-=Step;
    }
    auto F=Track.Direction(Drive.Travel);
    double Heading=FMath::Atan2(F.Y,F.X)+Drive.Angle;
    SetActorLocationAndRotation(Track.Surface(Drive.Travel,Drive.Side,1.47)+FVector(0,0,Drive.Shake),
        FRotator(-3.4-Drive.Brake*.48+Drive.Gas*.16, FMath::RadiansToDegrees(Heading), Drive.Wheel*.55));
    StreamAudio();
    if (Capture && TestFrame<=900 && TestFrame%2==1)
    {
        FString File=FString::Printf(TEXT("run-%04d.png"),TestFrame/2);
        FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/File,false,false);
    }
    if (Capture && TestFrame==900)
        FFileHelper::SaveArrayToFile(Recording,*(FPaths::ProjectSavedDir()/TEXT("run.pcm")));
}
