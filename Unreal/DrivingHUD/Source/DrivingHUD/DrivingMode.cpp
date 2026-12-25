#include "DrivingMode.h"
#include "Camera/CameraActor.h"
#include "Components/SceneCaptureComponent2D.h"
#include "Engine/Canvas.h"
#include "Engine/TextureRenderTarget2D.h"
#include "Components/AudioComponent.h"
#include "Engine/GameViewportClient.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/Base64.h"
#include "Misc/FileHelper.h"
#include "SWebBrowser.h"
#include "WebBrowserModule.h"
#include "Sound/SoundWaveProcedural.h"
#include "UnrealClient.h"
#include "InputKeyEventArgs.h"
#include "ImageUtils.h"

void UDrivePort::Receive(int32 Sequence,const FString& Data)
{
    if (OnPacket) OnPacket(Sequence,Data);
}

ADrivingMode::ADrivingMode()
{
    PrimaryActorTick.bCanEverTick=true;
    PrimaryActorTick.bStartWithTickEnabled=true;
    DefaultPawnClass=nullptr;
    HUDClass=ARearViewHUD::StaticClass();
}

void ARearViewHUD::DrawHUD()
{
    if (!Canvas || !RearImage) return;
    const float Scale=FMath::Min(Canvas->SizeX/1920.f,Canvas->SizeY/1080.f);
    // Flip the rear camera once. Its left edge is the driver's right.
    DrawTexture(RearImage,(Canvas->SizeX-802*Scale)*.5f,(Canvas->SizeY-1080*Scale)*.5f,
        802*Scale,134*Scale,1,0,-1,1,FLinearColor::White,BLEND_Opaque);
}

void ADrivingMode::SelectView(bool UseBumper)
{
    Bumper=UseBumper;
    Body.Car->SetActorHiddenInGame(Bumper);
    if (Bumper && !Rear)
    {
        Rear=NewObject<USceneCaptureComponent2D>(Track.Camera.Get(),TEXT("BumperRear"));
        Rear->SetupAttachment(Track.Camera->GetRootComponent());
        Rear->SetRelativeLocationAndRotation(FVector(-190,0,4),FRotator(-2.8,180,0));
        Rear->FOVAngle=80.f;
        Rear->bCaptureOnMovement=false;
        Rear->bCaptureEveryFrame=false;
        Rear->ShowFlags.SetMotionBlur(false);
        Rear->HiddenActors.Add(Body.Car.Get());
        Rear->CaptureSource=SCS_FinalColorLDR;
        auto* Target=NewObject<UTextureRenderTarget2D>(Rear);
        Target->InitCustomFormat(960,160,PF_B8G8R8A8,false);
        Target->UpdateResourceImmediate(true);
        Rear->TextureTarget=Target;
        Rear->RegisterComponent();
    }
    auto* HUD=Cast<ARearViewHUD>(GetWorld()->GetFirstPlayerController()->GetHUD());
    if (HUD) HUD->RearImage=Bumper?Rear->TextureTarget.Get():nullptr;
    Browser->ExecuteJavascript(Bumper?TEXT("setDriveCluster('bumper')"):TEXT("setDriveCluster('original')"));
    UE_LOG(LogTemp,Display,TEXT("DrivingHUD view %s mirror %d"),Bumper?TEXT("bumper"):TEXT("bonnet"),HUD && HUD->RearImage);
}

void ADrivingMode::FollowVehicle()
{
    Track.Follow(Session);
    if (Bumper)
    {
        Track.Camera->AddActorWorldOffset(FVector(0,0,-38));
        Rear->CaptureSceneDeferred();
    }
    else Body.Update(Track,Session);
}

void ADrivingMode::ResetAudioStream()
{
    // ResetAudio clears its byte count on the next mixer callback. A paused
    // voice may never issue it before we test the new queue for readiness.
    if (Output) Output->Stop();
    Output=nullptr;
    Priming=true;
    Received=Sent; // Discard any outstanding samples from the previous run.
    Synth=NewObject<USoundWaveProcedural>(this);
    Synth->SetSampleRate(32000);
    Synth->NumChannels=2;
    Synth->Duration=INDEFINITELY_LOOPING_DURATION;
}

void ADrivingMode::BeginPlay()
{
    Super::BeginPlay();
    Audit=FParse::Param(FCommandLine::Get(),TEXT("DriveVerify"));
    GaugeTour=Audit && FParse::Param(FCommandLine::Get(),TEXT("GaugeTour"));
    if (GaugeTour) UGameViewportClient::OnScreenshotCaptured().AddUObject(this,&ADrivingMode::SaveGaugeFrame);
    Capture=FParse::Param(FCommandLine::Get(),TEXT("DriveCapture"));
    MfdTour=Capture && FParse::Param(FCommandLine::Get(),TEXT("MfdTour"));
    if (MfdTour)
    {
        FilmLength=1560;
        const FString KeysFile=FPaths::ProjectSavedDir()/TEXT("mfd-keys.txt");
        if (!FFileHelper::LoadFileToStringArray(MfdKeys,*KeysFile) || MfdKeys.Num()!=4300)
        {
            UE_LOG(LogTemp,Error,TEXT("Missing MFD driving samples"));
            FPlatformMisc::RequestExit(false);
            return;
        }
        FilmStart=2*MfdKeys.Num()-FilmLength;
    }
    Smoke=FParse::Param(FCommandLine::Get(),TEXT("DriveSmoke"));
    BodyStudy=FParse::Param(FCommandLine::Get(),TEXT("BodySurvey")) || FParse::Param(FCommandLine::Get(),TEXT("BodyTour"));
    Tour=FParse::Param(FCommandLine::Get(),TEXT("TrackTour")) || FParse::Param(FCommandLine::Get(),TEXT("BodyTour"));
    Survey=Tour || BodyStudy || FParse::Param(FCommandLine::Get(),TEXT("TrackSurvey"));
    if (Survey && (!FFileHelper::LoadFileToStringArray(TourFrames,*(FPaths::ProjectSavedDir()/TEXT("tour.csv"))) || TourFrames.Num()!=1800))
    {
        UE_LOG(LogTemp,Error,TEXT("Missing camera samples. Run node tools/track-tour.cjs first."));
        FPlatformMisc::RequestExit(false);
        return;
    }
    const FString Base=FPaths::ConvertRelativePathToFull(FPaths::ProjectDir());
    FString Html=FPaths::ConvertRelativePathToFull(Base,TEXT("../../index.html"));
    FPaths::NormalizeFilename(Html);
    if (!FPaths::FileExists(Html) || !FFileHelper::LoadFileToString(Script,*(Base/TEXT("Live/drive.js"))))
    {
        UE_LOG(LogTemp,Error,TEXT("DrivingHUD missing web files beside project"));
        return;
    }
    ResetAudioStream();
    if (Audit && !Capture && !Survey)
    {
        FString Tests;
        FFileHelper::LoadFileToString(Tests,*(Base/TEXT("Live/verify.js")));
        Script+=TEXT("\n")+Tests;
    }
    Port=NewObject<UDrivePort>(this);
    Port->OnPacket=[this](int32 N,const FString& Payload){Handle(N,Payload);};
    IWebBrowserModule::Get();
    Browser=SNew(SWebBrowser)
        .InitialURL(TEXT("about:blank")).ShowControls(false).ShowAddressBar(false)
        .ShowInitialThrobber(false).BrowserFrameRate(60)
        .SupportsTransparency(true).BackgroundColor(FColor::Transparent)
        .Visibility(EVisibility::HitTestInvisible)
        .OnLoadCompleted(FSimpleDelegate::CreateUObject(this,&ADrivingMode::Attach))
        .OnConsoleMessage_Lambda([](const FString& Msg,const FString&,int32 Line,EWebBrowserConsoleLogSeverity){
            UE_LOG(LogTemp,Display,TEXT("DrivingHUD JS %d %s"),Line,*Msg.Left(450));
        });
    Browser->BindUObject(TEXT("drive"),Port,true);
    Browser->SetRenderOpacity(.001f);
    GetWorld()->GetGameViewport()->AddViewportWidgetContent(Browser.ToSharedRef(),100);
    const FString LayersArg=Audit && !Capture && !Survey ? TEXT("track,bonnet") : TEXT("native");
    Browser->LoadURL(TEXT("file:///")+Html.Replace(TEXT(" "),TEXT("%20"))+TEXT("?clip=lap2&scene=")+LayersArg+TEXT("&frame=0#original"));
}

void ADrivingMode::Attach()
{
    UE_LOG(LogTemp,Display,TEXT("DrivingHUD web loaded"));
    Browser->ExecuteJavascript(TEXT("if(document.querySelector('#instruments')&&!window.liveDrive){window.nativeTrack=true;window.auditMode=")
        +FString(Audit&&!Capture&&!Survey?TEXT("true;"):TEXT("false;"))
        +FString(Capture?TEXT("window.captureMode=true;"):TEXT(""))+Script+TEXT("\n}"));
}

void ADrivingMode::Handle(int32 Sequence,const FString& Data)
{
    if (Sequence==-1 && !Ready)
    {
        TArray<FString> Entries;
        FString Headings, Details;
        if (!Data.Split(TEXT("|"),&Headings,&Details)) return;
        Headings.ParseIntoArray(Entries,TEXT(","));
        for (const auto& Entry:Entries) Path.Add(FCString::Atod(*Entry));
        Details.ParseIntoArray(Entries,TEXT(","));
        if (!Track.Create(GetWorld(),Path,Entries))
        {
            UE_LOG(LogTemp,Error,TEXT("Invalid track profile"));
            return;
        }
        Track.Follow(Session);
        if (!Survey || BodyStudy)
        {
            Body.Create(GetWorld());
            Body.Update(Track,Session);
            if (!Survey && (!Audit || Capture) && FParse::Param(FCommandLine::Get(),TEXT("Bumper"))) SelectView(true);
        }
        Ready=true;
        if (Survey)
        {
            Browser->SetVisibility(EVisibility::Collapsed);
            Verify=-16;  // Let text atlas uploads and temporal history settle on the grid.
        }
        else Browser->SetRenderOpacity(1);
        UE_LOG(LogTemp,Display,TEXT("DrivingHUD ready"));
        return;
    }
    if (Sequence==-2 && Audit)
    {
        FFileHelper::SaveStringToFile(Data,*(FPaths::ProjectSavedDir()/TEXT("audit.json")),FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM);
        UE_LOG(LogTemp,Display,TEXT("DrivingHUD audit received %d"),Data.Len());
        Verify=100;
        return;
    }
    if (Sequence<=0 || Sequence>Sent || Sequence<=Received || Data.Len()>40000) return;
    Received=Sequence;
    TArray<uint8> PCM;
    if (!FBase64::Decode(Data,PCM) || PCM.IsEmpty() || PCM.Num()%4) return;
    if (Capture) Samples.Append(PCM);
    else if (!Paused)
    {
        if (Smoke && !Priming && Output && Synth->GetAvailableAudioByteCount()<=0) ++EmptyBuffers;
        Synth->QueueAudio(PCM.GetData(),PCM.Num());
        if (Priming && Synth->GetAvailableAudioByteCount()>=14932 && GetWorld()->AllowAudioPlayback())
        {
            Output=UGameplayStatics::SpawnSound2D(this,Synth);
            Priming=false;
        }
    }
}

void ADrivingMode::EndPlay(const EEndPlayReason::Type Reason)
{
    if (GaugeTour) UGameViewportClient::OnScreenshotCaptured().RemoveAll(this);
    if (Port) Port->OnPacket=nullptr;
    if (Output) Output->Stop();
    if (Browser)
    {
        Browser->UnbindUObject(TEXT("drive"),Port);
        if (auto* V=GetWorld()->GetGameViewport()) V->RemoveViewportWidgetContent(Browser.ToSharedRef());
        Browser.Reset();
    }
    Super::EndPlay(Reason);
}

// One adjustment per press. Track both edges even when changing view,
// so a held D-pad key cannot also trigger recovery or transmission mode.
void ADrivingMode::ReadDisplayKeys(APlayerController* PC)
{
    auto Edge=[this,PC](FKey Key){
        if (!PC->IsInputKeyDown(Key)) {Held.Remove(Key);return false;}
        if (Held.Contains(Key)) return false;
        Held.Add(Key);
        return true;
    };
    const bool Tab=Edge(EKeys::Tab), Left=Edge(EKeys::Gamepad_DPad_Left), Right=Edge(EKeys::Gamepad_DPad_Right);
    const bool Up=Edge(EKeys::Gamepad_DPad_Up), Down=Edge(EKeys::Gamepad_DPad_Down);
    const bool J=Edge(EKeys::J), L=Edge(EKeys::L), I=Edge(EKeys::I), K=Edge(EKeys::K);
    const bool Mode=Edge(EKeys::Gamepad_LeftShoulder), Recover=Edge(EKeys::Gamepad_RightShoulder);
    const bool M=Edge(EKeys::M), T=Edge(EKeys::T);
    if (Paused) return;
    if (M || (Bumper?Mode:Up)) Session.Auto=!Session.Auto;
    if (T || (Bumper?Recover:Down))
    {
        Session.Offset=Session.Yaw=Session.V=0;
        Session.Gear=1;
        Session.Invalid=true;
    }
    if (!Bumper)
    {
        if (Tab || Right) Radar=!Radar;
        return;
    }
    const bool Back=Tab && (PC->IsInputKeyDown(EKeys::LeftShift) || PC->IsInputKeyDown(EKeys::RightShift));
    const int Delta=int(L || Right || (Tab && !Back))-int(J || Left || Back);
    Session.Page=(Session.Page+4+Delta)%4;
    if (Session.Page==3)
        Session.Bias=FMath::Clamp(Session.Bias+int(Up || I)-int(Down || K),-5,5);
}

void ADrivingMode::Tick(float Dt)
{
    Super::Tick(Dt);
    Waiting+=Dt;
    if ((Audit || Smoke || Survey) && Waiting>(Capture||Tour||GaugeTour?480:90)) {FPlatformMisc::RequestExit(false);return;}
    if (!Ready) return;
    if (Survey) {InspectTrack();return;}
    FollowVehicle();
    if (Audit) {Inspect();return;}
    auto* PC=GetWorld()->GetFirstPlayerController();
    if (!PC) return;
    // Creating the mesh (especially a cold material cache) can occupy the
    // preceding tick. Never turn that time into a burst of countdown audio.
    if (!Sent) Dt=FMath::Min(Dt,1.f/60.f);
    if (Smoke) {LiveTime+=Dt; Exercise(PC);}
    auto Press=[this,PC](FKey K){
        if (!PC->IsInputKeyDown(K)) {Held.Remove(K);return false;}
        if (Held.Contains(K)) return false;
        Held.Add(K);
        return true;
    };
    if (Press(EKeys::V))
    {
        SelectView(!Bumper);
        FollowVehicle();
    }
    if (Press(EKeys::Enter))
    {
        Session={};
        Elapsed=0;
        Radar=false;
        Paused=false;
        ResetAudioStream();
        ShiftKey=0;
    }
    if (Press(EKeys::P)||Press(EKeys::Gamepad_Special_Right))
    {
        Paused=!Paused;
        if (Paused) ResetAudioStream();
    }
    ReadDisplayKeys(PC);
    if (Paused) return;
    if (Press(EKeys::Q)||Press(EKeys::Gamepad_FaceButton_Left)) ShiftKey=-1;
    if (Press(EKeys::E)||Press(EKeys::Gamepad_FaceButton_Bottom)) ShiftKey=1;
    const FKey Keys[]={EKeys::One,EKeys::Two,EKeys::Three,EKeys::Four};
    for (int I=0;I<4;I++) if (Press(Keys[I])) Layers^=1<<I;
    Elapsed=FMath::Min(.35,Elapsed+Dt);
    if (Sent-Received>=2 || Elapsed<1./60) return;
    FString Frames;
    for (int Count=0;Elapsed>=1./60 && Count<10;++Count)
    {
        if (!Frames.IsEmpty()) Frames+=TEXT(",");
        Frames+=Step(PC);
        Elapsed-=1./60;
    }
    Browser->ExecuteJavascript(FString::Printf(TEXT("liveDrive(%d,[%s]);"),++Sent,*Frames));
}

// Only the track camera is driven by the web timeline on these two
// diagnostic passes. A normal drive and DriveCapture always use Step().
void ADrivingMode::InspectTrack()
{
    if (Verify<0) {++Verify;return;}
    constexpr int RoadFrames[]={286,570,760,916,1126,1540,1880,2000,2520,2900,3120,3460};
    constexpr int BodyFrames[]={230,484,486,500,780,1126,1400,1530,1824,1850,1880,2080,2116,2120,2248,2510,2910,3460,3598};
    const auto Frames=BodyStudy ? MakeArrayView(BodyFrames) : MakeArrayView(RoadFrames);
    const int Hold=Tour?2:24;
    const int Index=Verify/Hold;
    if (Index>=(Tour?TourFrames.Num():Frames.Num()))
    {
        UE_LOG(LogTemp,Display,TEXT("Circuit captured %d views"),Index);
        FPlatformMisc::RequestExit(false);
        return;
    }
    if (Verify%Hold==0)
    {
        const int F=Tour?2*Index:Frames[Index];
        TArray<FString> Columns;
        TourFrames[F/2].ParseIntoArray(Columns,TEXT(","));
        if (Columns.Num()!=6) {FPlatformMisc::RequestExit(false);return;}
        Session.Frame=F+1;
        Session.Station=FCString::Atod(*Columns[0]);
        Session.Offset=FCString::Atod(*Columns[1]);
        Session.Yaw=FCString::Atod(*Columns[2]);
        Session.V=FCString::Atod(*Columns[3]);
        Session.Brake=FCString::Atod(*Columns[4]);
        Session.Accel=FCString::Atod(*Columns[5]);
        Track.Follow(Session);
        if (BodyStudy) Body.Update(Track,Session);
    }
    if (++Verify%Hold==0)
    {
        const auto Name=BodyStudy ? (Tour?FString::Printf(TEXT("body-tour-%04d.png"),Index):FString::Printf(TEXT("body-%04d.png"),Frames[Index])) :
            (Tour?FString::Printf(TEXT("tour-%04d.png"),Index):FString::Printf(TEXT("track-%02d.png"),Index));
        FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/Name,true,false);
    }
}

// The offscreen browser and Unreal renderer have independent queues.
// Retry the same frame until the pixels, JS and audio timeline agree.
void ADrivingMode::SaveGaugeFrame(int32 Width,int32 Height,const TArray<FColor>& Pixels)
{
    if (Width<53 || Height<4 || Pixels.Num()!=Width*Height) return;
    int32 Counter=0;
    for (int32 Bit=0;Bit<13;Bit++)
        if (Pixels[2*Width+4*Bit+2].R>127) Counter|=1<<Bit;
    if (Counter!=4096+Sent || Sent!=Verify+1) return;
    TArray<FColor> Colors=Pixels;
    for (int32 Y=0;Y<4;Y++)
        for (int32 X=0;X<52;X++) Colors[Y*Width+X]=Pixels[Y*Width+52];
    TArray64<uint8> Png;
    FImageUtils::PNGCompressImageArray(Width,Height,TArrayView64<const FColor>(Colors.GetData(),Colors.Num()),Png);
    const FString File=FPaths::ProjectSavedDir()/FString::Printf(TEXT("dial-%04d.png"),Verify);
    if (!FFileHelper::SaveArrayToFile(Png,*File)) {FPlatformMisc::RequestExit(false);return;}
    if (++Verify%120==0) UE_LOG(LogTemp,Display,TEXT("Gauge saved %d"),Verify);
}

void ADrivingMode::Inspect()
{
    auto* PC=GetWorld()->GetFirstPlayerController();
    if (!PC || Received!=Sent) return;
    if (GaugeTour)
    {
        if (Verify>=1920)
        {
            UE_LOG(LogTemp,Display,TEXT("Gauge tour complete"));
            FPlatformMisc::RequestExit(false);
            return;
        }
        if (Verify==Sent) Browser->ExecuteJavascript(FString::Printf(TEXT("gaugeFrame(%d)"),++Sent));
        else FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/TEXT("dial.png"),true,false);
        return;
    }
    if (FParse::Param(FCommandLine::Get(),TEXT("GaugeSurvey")))
    {
        constexpr int32 Hold=250; // Allow CEF to present the canvas after the scene change.
        const int32 I=Verify/Hold;
        if (I>=6)
        {
            UE_LOG(LogTemp,Display,TEXT("Gauge views complete"));
            FPlatformMisc::RequestExit(false);
            return;
        }
        if (Verify%Hold==0) Browser->ExecuteJavascript(FString::Printf(TEXT("previewStudy(%d)"),I));
        if (Verify%Hold==Hold-3) FScreenshotRequest::RequestScreenshot(
            FPaths::ProjectSavedDir()/FString::Printf(TEXT("gauges-%d.png"),I),true,false);
        ++Verify;
        return;
    }
    // The reference pair always uses the base camera and its web HUD.
    if (!Capture && Verify==180 && FParse::Param(FCommandLine::Get(),TEXT("Bumper"))) SelectView(true);
    if (!Capture && Verify<180)
    {
        if (Verify==60 || Verify==145)
        {
            const TCHAR* Name=Verify==60?TEXT("reference.png"):TEXT("embedded.png");
            FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/Name,true,false);
        }
        if (Verify==81) return;
        if (Verify==80) Browser->ExecuteJavascript(TEXT("window.verifyComponents()"));
        Verify++;
        return;
    }
    auto Press=[&](FKey K,bool On){
        if (On!=PC->IsInputKeyDown(K))
            PC->InputKey(FInputKeyEventArgs(nullptr,FInputDeviceId::CreateFromInternalId(0),K,
                On?IE_Pressed:IE_Released,FPlatformTime::Cycles64()));
    };
    if (MfdTour && !Session.Frame)
    {
        // Fast-forward both clocks on the same signed stations. No preset
        // sector times or best-lap data are injected into the HUD.
        FString Stations;
        while (Session.Frame<FilmStart)
        {
            if (Session.Frame) Stations+=TEXT(",");
            Step(PC,FCString::Atoi(*MfdKeys[Session.Frame/2]));
            if (Session.Invalid) {FPlatformMisc::RequestExit(false);return;}
            Stations+=FString::Printf(TEXT("%.5f"),Session.Station);
        }
        Browser->ExecuteJavascript(FString::Printf(TEXT("primeMfd([%s],%d);"),*Stations,FilmStart+FilmLength-1));
    }
    const int F=Session.Frame-FilmStart;
    // Inject actual UE input events. The vehicle runs the production step.
    if (Verify%4==0 && MfdTour)
    {
        const int32 Keys=FCString::Atoi(*MfdKeys[Session.Frame/2]);
        Press(EKeys::W,(Keys&1)!=0); Press(EKeys::S,(Keys&2)!=0);
        Press(EKeys::A,(Keys&4)!=0); Press(EKeys::D,(Keys&8)!=0);
        Press(EKeys::J,(Keys>>4)==1); Press(EKeys::L,(Keys>>4)==2);
        Press(EKeys::I,(Keys>>4)==3); Press(EKeys::K,(Keys>>4)==4);
    }
    else if (Verify%4==0)
    {
        Press(EKeys::W,(F>=82 && F<104)||(F>=138 && F<160)||(F>=198 && F<217)||(F>=234 && F<710));
        Press(EKeys::S,F>=706 && F<798);
        Press(EKeys::D,F>=776 && F<804);
        Press(EKeys::A,F>=812 && F<828);
    }
    if (Verify%4==1)
    {
        if (MfdTour) ReadDisplayKeys(PC);
        FString A=Step(PC),B=Step(PC);
        Browser->ExecuteJavascript(FString::Printf(TEXT("liveDrive(%d,[%s,%s]);"),++Sent,*A,*B));
        if (F%60==0) UE_LOG(LogTemp,Display,TEXT("DrivingHUD F%d %s"),F,*B);
    }
    if (Verify%4==3)
    {
        if (Capture || F==100 || F==264 || F==600 || F==792)
            FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/(Capture?
                FString::Printf(TEXT("drive-%04d.png"),F/2-1):FString::Printf(TEXT("frame-%04d.png"),F)),true,false);
        if (F>=FilmLength)
        {
            if (Capture) FFileHelper::SaveArrayToFile(Samples,*(FPaths::ProjectSavedDir()/TEXT("stereo.pcm")));
            UE_LOG(LogTemp,Display,TEXT("DrivingHUD completed %d frames %d bytes"),F,Samples.Num());
            FPlatformMisc::RequestExit(false);
        }
    }
    Verify++;
}
