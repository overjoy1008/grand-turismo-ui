#include "Bodywork.h"
#include "BodyShape.h"
#include "DrivingMode.h"
#include "Camera/CameraActor.h"
#include "Components/SceneCaptureComponent2D.h"
#include "Components/SceneCaptureComponentCube.h"
#include "Engine/TextureRenderTarget2D.h"
#include "Engine/TextureRenderTargetCube.h"
#include "Engine/World.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"

namespace
{
    void SetupCapture(USceneCaptureComponent* Capture,AActor* Owner)
    {
        Capture->SetupAttachment(Owner->GetRootComponent());
        Capture->bCaptureEveryFrame=false;
        Capture->bCaptureOnMovement=false;
        Capture->CaptureSource=SCS_SceneColorHDRNoAlpha;
        Capture->HiddenActors.Add(Owner);
        Capture->ShowFlags.SetMotionBlur(false);
        Capture->ShowFlags.SetTemporalAA(false);
        Capture->ShowFlags.SetScreenSpaceReflections(false);
        Capture->ShowFlags.SetAmbientOcclusion(false);
        Capture->RegisterComponent();
    }
}

void FBodywork::Create(UWorld* World)
{
    AActor* Owner=World->SpawnActor<AActor>();
    Car=Owner;
    Circuit::FMesh Paint, Trim, Glass[2];
    BodyShape::Build(Paint,Trim,Glass);

    auto* Cube=NewObject<UTextureRenderTargetCube>(Owner);
    Cube->bForceLinearGamma=true;
    Cube->Init(256,PF_FloatRGBA);
    Cube->UpdateResourceImmediate(true);
    auto* Panels=Paint.Upload(Owner,TEXT("HoodWingsAndCowl"),TEXT("/Game/Body/M_Paint.M_Paint"));
    auto* Rubber=Trim.Upload(Owner,TEXT("TrimAndHousings"),TEXT("/Game/Body/M_Trim.M_Trim"));
    for (auto* Part : {Panels,Rubber})
        Part->CreateDynamicMaterialInstance(0)->SetTextureParameterValue(TEXT("Surround"),Cube);
    auto* Probe=NewObject<USceneCaptureComponentCube>(Owner,TEXT("CoatProbe"));
    Probe->TextureTarget=Cube;
    Probe->bCaptureRotation=false;  // ReflectionVectorWS samples world directions.
    SetupCapture(Probe,Owner);
    Probe->SetRelativeLocation(FVector(174,0,-43));
    Surround=Probe;

    for (int I=0;I<2;I++)
    {
        const int Side=2*I-1;
        auto* RT=NewObject<UTextureRenderTarget2D>(Owner);
        RT->InitCustomFormat(192,192,PF_FloatRGBA,true);
        RT->UpdateResourceImmediate(true);
        auto* Lens=Glass[I].Upload(Owner,I?TEXT("RightGlass"):TEXT("LeftGlass"),TEXT("/Game/Body/M_Mirror.M_Mirror"),false);
        Lens->CreateDynamicMaterialInstance(0)->SetTextureParameterValue(TEXT("RearView"),RT);
        auto* Rear=NewObject<USceneCaptureComponent2D>(Owner,I?TEXT("RightRear"):TEXT("LeftRear"));
        Rear->TextureTarget=RT;
        Rear->FOVAngle=42.f;
        SetupCapture(Rear,Owner);
        Rear->SetRelativeLocationAndRotation(BodyShape::Lens(Side)*100,FRotator(-25.4,180-Side*22.,0));
        Mirrors[I]=Rear;
    }
}

void FBodywork::Update(const FCircuit& Track,const FDriveSession& State)
{
    const double S=State.Station;
    const int Signal=(State.Frame>Track.RedAt)+(State.Frame>Track.GreenAt)+(State.Frame>630);

    // Most jolts already move the camera with the vehicle. Keep only the
    // small residual mount displacement measured against the fixed HUD.
    const double Speed=FMath::Min(1.,State.V*.06);
    const double Bump=Speed*(FMath::Sin(2*S)+.4*FMath::Sin(3.4*S));
    const FVector A=(Track.At(S)-Track.At(S-12)).GetSafeNormal2D();
    const FVector B=(Track.At(S+12)-Track.At(S)).GetSafeNormal2D();
    const double Roll=FMath::Clamp(2*(A^B).Z,-1.,1.)*Speed;
    const double Pitch=Speed*(12*State.Brake-4*State.Accel);
    // Road vibration is largely common to both mounts. Braking produces a
    // slower displacement, larger than that under acceleration.
    const double Lift=FMath::Clamp(.045*Bump+(Pitch>0?.058:.025)*Pitch-.53*Roll,-.95,.95);
    const FRotator Flex(0,0,-FMath::RadiansToDegrees(.00078*Roll+.00005*Bump));
    const FTransform Mount(Flex,FVector(0,-.055*Roll,-.135*Lift));
    const FTransform Pose=Mount*Track.Camera->GetActorTransform();
    if (LastSignal==Signal && Pose.Equals(Car->GetActorTransform())) return;
    LastSignal=Signal;
    Car->SetActorTransform(Pose);
    Surround->CaptureSceneDeferred();
    for (auto& Mirror:Mirrors) Mirror->CaptureSceneDeferred();
}
