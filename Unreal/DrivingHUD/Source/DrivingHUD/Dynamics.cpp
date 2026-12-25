#include "DrivingMode.h"
#include "GameFramework/PlayerController.h"

// 60 Hz tick matches the web start cues and sound profile. Heading samples
// come directly from DrivePath. Steering is relative to the road tangent.
FString ADrivingMode::Step(APlayerController* PC,int32 PreRoll)
{
    auto& S=Session;
    auto Key=[PC,PreRoll](FKey K){
        if (PreRoll<0) return PC->IsInputKeyDown(K);
        const int Mask=K==EKeys::W?1:K==EKeys::S?2:K==EKeys::A?4:K==EKeys::D?8:0;
        return (PreRoll&Mask)!=0;
    };
    auto Axis=[PC,PreRoll](FKey K){return PreRoll<0?double(PC->GetInputAnalogKeyState(K)):0.;};
    const bool Hand=Key(EKeys::SpaceBar)||Key(EKeys::Gamepad_FaceButton_Right);
    const bool Reverse=Key(EKeys::R)||Key(EKeys::Gamepad_FaceButton_Top);
    double Gas=Key(EKeys::W)?1.:Axis(EKeys::Gamepad_RightTriggerAxis);
    double Stop=Key(EKeys::S)?1.:Axis(EKeys::Gamepad_LeftTriggerAxis);
    double Wheel=double(Key(EKeys::D))-double(Key(EKeys::A));
    if (!Wheel) Wheel=Axis(EKeys::Gamepad_LeftX);
    const bool Launch=S.Frame>=252;
    auto Heading=[this](double M){
        const double Laps=FMath::FloorToDouble(M/Path.Num());
        const double X=M-Laps*Path.Num();
        const int I=FMath::Clamp(int(X),0,Path.Num()-1);
        return Laps*2*UE_DOUBLE_PI+FMath::Lerp(Path[I],I+1==Path.Num()?2*UE_DOUBLE_PI:Path[I+1],X-I);
    };
    auto Approach=[](double A,double B,double Rate){return FMath::FInterpConstantTo(A,B,1./60,Rate);};
    if (S.V<.25 && Launch && (Reverse||S.Gear==0)) S.Gear=Reverse?0:1;
    if (S.Gear==0) Gas=Reverse?1:0;
    S.Turn=Approach(S.Turn,Wheel,S.Turn*Wheel<=0?5:3.35);
    S.Accel=Approach(S.Accel,Gas,Gas>S.Accel?6:10);
    S.Brake=Approach(S.Brake,Stop,Stop>S.Brake?5:8);
    const double Kph=S.V*3.6;
    constexpr double Redline[]={35,71,103,150,191,231,274};
    const int Previous=S.Gear;
    if (ShiftKey) S.Auto=false;
    int Target=S.Gear+ShiftKey;
    ShiftKey=0;
    if (S.Auto && S.Gear)
    {
        if (Kph>=Redline[S.Gear]*.988) Target++;
        if (S.Gear>1 && Kph<=Redline[S.Gear-1]*(S.Brake>.05?.92:.76)) Target--;
    }
    if (S.Shift>0) --S.Shift;
    if (S.Gear && Target>=1 && Target<=6 && Target!=Previous && !S.Shift && Kph<=Redline[Target])
    {
        S.Gear=Target;
        S.Downshift=Target<Previous;
        S.Shift=12;
    }
    const double Blip=S.Downshift && S.Shift>=7 ? FMath::Min(.66,(12-S.Shift)*.165) : 0;
    const double Pedal=FMath::Max(S.Accel,Blip);
    const double Cut=Kph>Redline[S.Gear]?1:S.Shift>10?2./3:S.Shift>8?1.:0.;
    // Same front/rear calibration and axle ABS thresholds as SimulatorCar.
    const double Front=.60-.02*S.Bias;
    const double Pulse=.165+.045*FMath::Sin(S.Frame*1.21);
    auto Release=[&](double Demand){
        return S.V>4 && Demand>.88 ? 1-(1-Pulse)/FMath::Max(1.,Demand) : 0.;
    };
    const double Abs=S.Bias==0 ? Release(S.Brake) :
        Front*Release(S.Brake*Front/.60)+(1-Front)*Release(S.Brake*(1-Front)/.40);
    const double Load=Pedal*(1-Cut);
    const double Idle=950+(Launch?2190:6980)*Pedal;
    const double Aim=FMath::Clamp(FMath::Max(Idle,8000*Kph/Redline[S.Gear])+Blip*920,950.,8100.);
    S.Rpm+=(Aim-S.Rpm)*(Launch?.27:.19);
    const double Edge=FMath::Abs(S.Offset);
    const double Acceleration=Load*(5.6/(1+.26*FMath::Max(0,S.Gear-1)))-.24-.0014*S.V*S.V
        -11.3*S.Brake*(1-Abs)-(Hand?8.:0.)-(Edge>6.5?2+.18*S.V:0)-(Gas<=.01?.85:0);
    if (Launch) S.V=FMath::Max(0.,S.V+Acceleration/60);
    const double Ds=S.V/60*(S.Gear?1:-1);
    const double H=Heading(S.Station);
    const double Response=1+.03*S.Bias*S.Brake*FMath::Min(1.,S.V/8);
    const double Curvature=FMath::Min(.23,(Edge>6.5?6.:12.)/(1+S.V*S.V))*S.Turn*(Hand?1.5:1.)*Response;
    const double Bend=Heading(S.Station+1)-H;
    const double Last=S.Station;
    S.Station+=Ds*FMath::Cos(S.Yaw)/FMath::Max(.5,1-S.Offset*Bend);
    S.Offset+=Ds*FMath::Sin(S.Yaw);
    S.Yaw+=Ds*Curvature-(Heading(S.Station)-H);
    S.Yaw=FMath::Clamp(S.Yaw,-.95,.95);
    if (FMath::Abs(S.Offset)>8.75)
    {
        S.Offset=FMath::Sign(S.Offset)*8.72;
        S.Yaw=-FMath::Sign(S.Offset*Ds)*.12;
        S.V*=.45;
        S.Invalid=true;
    }
    S.Odometer+=FMath::Abs(Ds);
    S.Fuel=FMath::Max(0.,S.Fuel-Load*FMath::Abs(Ds)*.001);
    const bool Slip=Hand || S.V*S.V*FMath::Abs(Curvature)>9;
    const FString Frame=FString::Printf(TEXT("[%d,%.5f,%.5f,%.6f,%.4f,%.3f,%d,%d,%.5f,%.5f,%.5f,%.5f,%.5f,%.3f,%.3f,%d,%d,%d,%d,%d,%d,%d]"),
        S.Frame++,S.Station,S.Offset,S.Yaw,S.V*3.6,S.Rpm,S.Gear,int(S.Auto),Pedal,S.Brake,S.Turn,Cut,Abs,
        S.Odometer,S.Fuel,int(Slip),int(S.Invalid),int(Radar),Layers,int(Hand),S.Page,S.Bias);
    if (Last>=0 && FMath::FloorToInt(Last/1240)<FMath::FloorToInt(S.Station/1240)) S.Invalid=false;
    if (MfdTour) UE_LOG(LogTemp,Display,TEXT("MfdPacket %s"),*Frame);
    return Frame;
}
