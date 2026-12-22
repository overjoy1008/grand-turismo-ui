#include "MapleCar.h"
#include "GameFramework/PlayerController.h"
#include "InputKeyEventArgs.h"
#include "UnrealClient.h"

// Run with -MapleVerify. Exercise the actual controller path, then a deterministic
// closed-loop lap through the same physics, without requiring desktop focus.
void AMapleCar::Verify(APlayerController* PC)
{
    const int F=TestFrame++;
    const auto Device=FInputDeviceId::CreateFromInternalId(0);
    auto Key=[&](FKey K,int Begin,int End)
    {
        if (F==Begin || F==End)
            PC->InputKey(FInputKeyEventArgs(nullptr,Device,K,F==Begin?IE_Pressed:IE_Released,FPlatformTime::Cycles64()));
    };
    auto Check=[&](bool Pass,const TCHAR* What)
    {
        Failures+=!Pass;
        UE_LOG(LogTemp,Display,TEXT("Maple %s %s"),Pass?TEXT("PASS"):TEXT("FAIL"),What);
    };
    auto Snap=[](FString File)
    {
        FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/File,false,false);
    };
    if (Capture)
    {
        // First-corner demo. This driver can only press keys, never write vehicle state.
        auto SetKey=[&](FKey K,bool Down)
        {
            if (PC->IsInputKeyDown(K)!=Down)
                PC->InputKey(FInputKeyEventArgs(nullptr,Device,K,Down?IE_Pressed:IE_Released,FPlatformTime::Cycles64()));
        };
        double S=Drive.Travel;
        double Bend=FVector2D::CrossProduct(Track.Direction(S+1),Track.Direction(S+7))/6;
        double Speed=Drive.Speed;
        double Turn=(Bend-.021*Drive.Side-.28*Drive.Angle)*(1+Speed*Speed)/12.;
        SetKey(EKeys::W,F>=45 && (S<111 || Speed<13.4 || (Input.Gas>0 && Speed<15.2)));
        SetKey(EKeys::S,S>=110 && Speed>15.6);
        SetKey(EKeys::D,Turn>Drive.Wheel+.045);
        SetKey(EKeys::A,Turn<Drive.Wheel-.045);
        if (F%30==0)
            UE_LOG(LogTemp,Display,TEXT("Maple demo %d %.1f m %.1f km/h offset %.2f"),F,S,Speed*3.6,Drive.Side);
        if (F==905)
        {
            Check(!Drive.Invalid && S>210,TEXT("keyboard first turn"));
            FPlatformMisc::RequestExit(false);
        }
        return;
    }
    Key(EKeys::W,40,430);
    Key(EKeys::E,195,203);
    Key(EKeys::Q,240,247);
    Key(EKeys::M,261,267);
    Key(EKeys::S,429,506);
    Key(EKeys::D,470,494);
    Key(EKeys::A,501,515);
    Key(EKeys::SpaceBar,518,530);
    Key(EKeys::P,532,537);
    Key(EKeys::P,548,553);
    Key(EKeys::H,554,559);
    Key(EKeys::T,561,568);
    Key(EKeys::R,573,611);
    Key(EKeys::Enter,623,628);
    Key(EKeys::Enter,655,659);
    Key(EKeys::Gamepad_FaceButton_Bottom,664,669);
    Key(EKeys::Gamepad_FaceButton_Left,682,687);
    Key(EKeys::Gamepad_DPad_Up,692,697);
    Key(EKeys::Gamepad_FaceButton_Right,698,703);
    Key(EKeys::Gamepad_FaceButton_Top,706,732);
    Key(EKeys::Gamepad_DPad_Down,740,745);
    Key(EKeys::Gamepad_Special_Left,750,755);
    Key(EKeys::Gamepad_Special_Right,758,763);
    Key(EKeys::Gamepad_Special_Right,771,775);
    // Like hardware, send a neutral sample when the triggers and stick are released.
    if (F>=632 && F<=651)
    {
        auto Axis=[&](FKey K,float A)
        {
            PC->InputKey(FInputKeyEventArgs(nullptr,Device,K,F==651?0.f:A,1.f/60,1,FPlatformTime::Cycles64()));
        };
        Axis(EKeys::Gamepad_RightTriggerAxis,.65f);
        Axis(EKeys::Gamepad_LeftTriggerAxis,.32f);
        Axis(EKeys::Gamepad_LeftX,-.55f);
    }
    if (F==25) Snap(TEXT("start.png"));
    if (F==166) Check(Drive.Speed>8 && Drive.Gas>.99,TEXT("W acceleration"));
    if (F==199) Check(!Drive.Automatic && Drive.Gear==2,TEXT("E upshift MT"));
    if (F==245) Check(Drive.Gear==1 && Drive.Pulse>.1,TEXT("Q downshift blip"));
    if (F==271) Check(Drive.Automatic,TEXT("M auto"));
    if (F==404) Snap(TEXT("drive.png"));
    if (F==432) Check(FMath::Abs(Drive.Brake*84-15)<2 && FMath::Abs(Drive.Gas*84-71)<2,TEXT("pedal overlap within 2 of 84"));
    if (F==444) Check(Drive.Brake>.99 && Drive.Gas<.01,TEXT("brake after 6 frames at 30 Hz"));
    if (F==452) Check(Drive.Brake>.98 && Drive.Abs>0,TEXT("S ABS"));
    if (F==481) Snap(TEXT("brake.png"));
    if (F==488) Check(Drive.Wheel>.8,TEXT("D right"));
    if (F==514) Check(Drive.Wheel<-.35,TEXT("A left"));
    if (F==525) Check(Input.Hand && Drive.Slip>.2,TEXT("Space handbrake"));
    if (F==542) Check(Drive.Paused,TEXT("P pause"));
    if (F==558) Check(!Drive.Paused && !Help,TEXT("P resume H hide"));
    if (F==571) Check(Drive.Invalid && !Drive.Speed && !Drive.Side,TEXT("T recover"));
    if (F==609) Check(Drive.Speed<0 && !Drive.Gear,TEXT("R reverse"));
    if (F==630) Check(!Drive.Started && !Drive.Travel && !Drive.Invalid,TEXT("Enter reset"));
    if (F==645) Check(Input.Gas>.5 && Input.Gas<.8 && Input.Brake>.2 && Input.Brake<.4 && Input.Turn<-.2,TEXT("analog triggers and stick"));
    if ((F>=195 && F<=202) || (F>=428 && F<=444) || F%30==0)
        UE_LOG(LogTemp,Display,TEXT("Maple F%d S%.2f y%.2f kph%.1f g%d pedal%.3f cut%.3f brake%.3f wheel%.2f"),F,Drive.Travel,Drive.Side,Drive.Speed*3.6,Drive.Gear,Drive.Gas,Drive.Cut,Drive.Brake,Drive.Wheel);
    if (F==654) Check(!Input.Gas && !Input.Brake && !Input.Turn,TEXT("pad axes neutral"));
    if (F==668) Check(!Drive.Automatic && Drive.Gear==2,TEXT("pad bottom shift up"));
    if (F==686) Check(Drive.Gear==1,TEXT("pad left shift down"));
    if (F==696) Check(Drive.Automatic,TEXT("pad D-pad up mode"));
    if (F==702) Check(Input.Hand,TEXT("pad right handbrake"));
    if (F==728) Check(!Drive.Gear && Drive.Speed<0,TEXT("pad top reverse"));
    if (F==744) Check(!Drive.Speed && Drive.Invalid,TEXT("pad D-pad down recover"));
    if (F==754) Check(Help,TEXT("pad view help"));
    if (F==762) Check(Drive.Paused,TEXT("pad menu pause"));
    if (F==778) Check(!Drive.Paused,TEXT("pad menu resume"));
    if (F==780)
    {
        FMapleState Guard;
        Guard.Speed=31;
        Guard.Gear=3;
        Guard.Change(2);
        FMapleInputs Reverse;
        Reverse.Reverse=true;
        Guard.Advance(Reverse,1./120,Track);
        Check(Guard.Gear==3 && Guard.Speed>0,TEXT("overrev and reverse interlock"));
        FMapleState Shift;
        Shift.Automatic=false;
        Shift.Speed=32;
        Shift.Gas=1;
        Shift.Gear=3;
        Shift.Change(4);
        FMapleInputs Full;
        Full.Gas=1;
        bool Matches=true;
        for (double Expected : {2./3,1.,0.})
        {
            for (int K=0;K<4;++K) Shift.Advance(Full,1./120,Track);
            Matches &= Shift.Gas==1 && FMath::Abs(Shift.Cut-Expected)<.001;
            UE_LOG(LogTemp,Display,TEXT("Maple shift 3-4 %.0f / 84"),84*Shift.Cut);
        }
        Check(Matches,TEXT("3-4 cut at 30 Hz"));
        FMapleState Sim;
        FMapleInputs Controls;
        double Worst=0;
        for (int J=0; J<24000 && Sim.Lap<2; ++J)
        {
            double S=Sim.Travel;
            double Curve=FVector2D::CrossProduct(Track.Direction(S),Track.Direction(S+4))*.25;
            Controls.Turn=FMath::Clamp((Curve-.025*Sim.Side-.32*Sim.Angle)*(1+Sim.Speed*Sim.Speed)/12.,-1.,1.);
            Controls.Gas=Sim.Speed<12 ? 1 : 0;
            Sim.Advance(Controls,1./120,Track);
            Worst=FMath::Max(Worst,FMath::Abs(Sim.Side));
        }
        UE_LOG(LogTemp,Display,TEXT("Maple lap %.3f s max offset %.2f m"),Sim.Last,Worst);
        Check(Sim.Lap==2 && Sim.Best>0 && Worst<5.5,TEXT("full circuit and lap clock"));
        UE_LOG(LogTemp,Display,TEXT("Maple finished failures=%d"),Failures);
        FPlatformMisc::RequestExit(false);
    }
}
