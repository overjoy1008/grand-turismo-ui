#include "DrivingMode.h"
#include "InputKeyEventArgs.h"
#include "GameFramework/PlayerController.h"
#include "Components/AudioComponent.h"
#include "UnrealClient.h"

// Runs only with -DriveSmoke. Unlike the frame-stepped capture, this uses
// normal elapsed time, input processing, rendering and audio device output.
void ADrivingMode::Exercise(APlayerController* PC)
{
    auto Hold=[&](FKey K,double Begin,double End)
    {
        bool On=LiveTime>=Begin && LiveTime<End;
        if (On!=PC->IsInputKeyDown(K))
            PC->InputKey(FInputKeyEventArgs(nullptr,FInputDeviceId::CreateFromInternalId(0),K,
                On?IE_Pressed:IE_Released,FPlatformTime::Cycles64()));
    };
    Hold(EKeys::W,3.9,10.5);
    if (LiveTime<8) Hold(EKeys::V,4.5,4.68);
    else Hold(EKeys::V,11.4,11.58);
    // In the default pass V enters the bumper view at 4.5. Repeat in
    // reverse order with -Bumper to verify the bonnet controls stay intact.
    Hold(EKeys::J,4.9,5.04);
    Hold(EKeys::I,5.2,5.34);
    Hold(EKeys::Gamepad_DPad_Up,5.5,5.64);
    Hold(EKeys::Gamepad_DPad_Left,5.8,5.94);
    Hold(EKeys::L,6.1,6.24);
    Hold(EKeys::K,6.65,6.79);
    Hold(EKeys::Gamepad_DPad_Right,7.9,8.04);
    Hold(EKeys::S,10.5,12);
    Hold(EKeys::D,10.8,11.2);
    Hold(EKeys::E,6.3,6.45);
    Hold(EKeys::Q,7.0,7.15);
    Hold(EKeys::M,7.45,7.6);
    if (LiveTime<9) Hold(EKeys::Tab,8.5,8.65);
    else Hold(EKeys::Tab,9.5,9.65);
    if (LiveTime<9.4) Hold(EKeys::Three,9.0,9.15);
    else Hold(EKeys::Three,9.8,9.95);
    if (LiveTime<12.4) Hold(EKeys::P,12.1,12.24);
    else Hold(EKeys::P,12.6,12.75);
    Hold(EKeys::T,13.1,13.25);
    Hold(EKeys::R,13.4,14);
    Hold(EKeys::Enter,14.1,14.25);
    if (LiveTime>=SmokePhase*.5)
    {
        UE_LOG(LogTemp,Display,TEXT("DriveCheck %.1f F%d speed%.1f G%d AT%d steer%.2f brake%.2f radar%d sound%d paused%d audio%d empty%d seq%d page%d bias%d"),
            LiveTime,Session.Frame,Session.V*3.6,Session.Gear,Session.Auto,Session.Turn,Session.Brake,Bumper?Session.Page==1:Radar,Layers,Paused,
            Output && Output->IsPlaying(),EmptyBuffers,Received,Session.Page,Session.Bias);
        if (SmokePhase++>=30) FPlatformMisc::RequestExit(false);
    }
}
