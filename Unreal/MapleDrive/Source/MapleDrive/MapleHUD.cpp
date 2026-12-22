#include "MapleCar.h"
#include "Engine/Canvas.h"
#include "Engine/Font.h"
#include "Engine/Engine.h"
#include "GameFramework/PlayerController.h"

namespace
{
    FString Stamp(double Sec)
    {
        if (Sec<0) return TEXT("INVALID");
        if (!Sec) return TEXT("--:--.---");
        int Ms=int(Sec*1000);
        return FString::Printf(TEXT("%02d:%02d.%03d"),Ms/60000,Ms/1000%60,Ms%1000);
    }
}

void AMapleHUD::DrawHUD()
{
    Super::DrawHUD();
    auto* Car=Cast<AMapleCar>(PlayerOwner->GetPawn());
    if (!Car || !Canvas) return;
    const auto& D=Car->Drive;
    const auto& I=Car->Input;
    const auto& Track=Car->Track;
    using Tint=FLinearColor;
    const Tint White(1,1,1), Black(.002f,.006f,.014f,.77f), Ash(.64f,.72f,.81f),
        Red(1,.026f,.008f), Mint(.06f,1,.74f), Gold(1,.59f,.08f);
    float Scale=FMath::Min(Canvas->SizeX/1280.f,Canvas->SizeY/720.f);
    float W=Canvas->SizeX/Scale, H=Canvas->SizeY/Scale, C=W/2;
    auto Rect=[&](float X,float Y,float A,float B,Tint Color)
    {
        DrawRect(Color,X*Scale,Y*Scale,A*Scale,B*Scale);
    };
    auto Line=[&](float X,float Y,float A,float B,Tint Color,float Width=2)
    {
        DrawLine(X*Scale,Y*Scale,A*Scale,B*Scale,Color,Width*Scale);
    };
    auto Text=[&](FString Value,float X,float Y,float Size,Tint Color,float Align=0.f)
    {
        UFont* Font=Car->DisplayFont ? Car->DisplayFont.Get() : GEngine->GetLargeFont();
        float TW,TH;
        GetTextSize(Value,TW,TH,Font);
        if (!TH) return;
        DrawText(Value,Color,(X-Align*TW*Size/TH)*Scale,Y*Scale,Font,Size/TH*Scale);
    };
    // Bonnet and fender highlights in camera space
    for(int J=0;J<320;++J)
    {
        double U=(J-159.5)/160, X=J*W/320, Q=FMath::Abs(U);
        float Top=H-113-36*Q*Q+29*FMath::Pow(Q,12.)+D.Shake*.34;
        double K=.74+.22*FMath::Cos(7*U)+.17*FMath::Sin(12*U+D.Travel*.052);
        Rect(X,Top,W/320+1,H-Top,Tint(.74*K,.87*K,K));
        Rect(X,Top,W/320+1,3,White);
        if (Q>.68 && Q<.70) Rect(X,Top+8,W/320+1,110,Tint(.18f,.25f,.33f,.46f));
    }
    Rect(30,28,199,89,Black);
    Text(FString::Printf(TEXT("LAP   %02d"),D.Lap),46,35,28,White);
    Text(FString::Printf(TEXT("MAPLE  /  %.2f KM"),Track.Length/1000),45,75,18,Mint);
    Rect(C-111,28,222,55,Black);
    Text(D.Started?Stamp(D.Time):TEXT("00:00.000"),C,34,34,D.Invalid?Gold:White,.5);
    Text(D.Invalid?TEXT("LAP INVALID"):D.Paused?TEXT("PAUSED"):TEXT(""),C,92,26,Gold,.5);
    if (!D.Started || D.Paused)
    {
        Rect(C-176,154,352,46,Black);
        Text(D.Paused?TEXT("P    /    RESUME"):TEXT("W   OR   RT    /    DRIVE"),C,162,24,White,.5);
    }
    auto Map=[&](FVector2D P){return FVector2D(W-133+P.X*.435,41+P.Y*.435);};
    for (int Pass=0; Pass<2; ++Pass)
    {
        auto Prev=Map(Track.Points[0]);
        for (int J=1; J<=144; ++J)
        {
            auto Now=Map(Track.At(Track.Length*J/144));
            auto Extra=(Now-Prev).GetSafeNormal()*.5;
            Line(Prev.X-Extra.X,Prev.Y-Extra.Y,Now.X+Extra.X,Now.Y+Extra.Y,Pass?White:Black,Pass?3:6);
            Prev=Now;
        }
    }
    auto Pin=Map(Track.At(D.Travel));
    auto Arrow=Track.Direction(D.Travel).GetRotated(FMath::RadiansToDegrees(D.Angle));
    for (int Sign : {-1,1})
    {
        auto Tip=Pin+Arrow*8, Tail=Pin-Arrow*5+FVector2D(-Arrow.Y,Arrow.X)*(Sign*5);
        Line(Tip.X,Tip.Y,Tail.X,Tail.Y,Red,6);
    }
    Rect(W-229,177,199,64,Black);
    Text(TEXT("LAST"),W-217,184,18,Ash);
    Text(Stamp(D.Last),W-43,183,20,White,1);
    Text(TEXT("BEST"),W-217,211,18,Mint);
    Text(Stamp(D.Best),W-43,210,20,Mint,1);

    float B=H-124;
    Rect(C-202,B,404,107,Black);
    Rect(C-202,B,404,2,Ash);
    Text(FString::FromInt(FMath::RoundToInt(FMath::Abs(D.Speed)*3.6)),C-32,B+26,54,White,.5);
    Text(TEXT("km/h"),C-32,B+80,15,Ash,.5);
    Text(D.Gear?FString::FromInt(D.Gear):TEXT("R"),C+66,B+27,52,D.Shift>.08?Mint:White,.5);
    Text(D.Automatic?TEXT("AT"):TEXT("MT"),C+66,B+80,15,Ash,.5);
    const Tint Rev=D.Rpm>7450?Red:D.Rpm>6500?Mint:White;
    for(int J=0;J<67;++J)
        Rect(C-133+J*4,B+12,2.7f,10,J<D.Rpm*67/8000?Rev:Tint(1,1,1,.15f));
    Line(C-104,B-12,C+104,B-12,Black,4);
    Line(C,B-18,C,B-6,White,2);
    DrawRect(Red,(C+D.Wheel*104-4)*Scale,(B-16)*Scale,8*Scale,8*Scale);
    auto Pedal=[&](int Dir,double Amount,double Loss,FString Caption)
    {
        float X=C+Dir*166;
        Rect(X-7,B+12,14,65,Tint(1,1,1,.17f));
        Rect(X-7,B+77-65*Amount,14,65*Amount,White);
        Rect(X-7,B+77-65*Amount,14,65*Amount*Loss,Red);
        Text(Caption,X,B+81,14,Loss>0?Red:Ash,.5);
    };
    Pedal(-1,D.Brake,D.Abs,D.Abs>0?TEXT("ABS"):TEXT("BRK"));
    Pedal(1,FMath::Max(D.Gas,D.Pulse),D.Cut,TEXT("GAS"));
    if (I.Hand) Text(TEXT("HAND BRAKE"),C-159,B-45,19,Red,.5);
    if (Car->Help)
    {
        Rect(30,H-228,236,202,Black);
        Text(TEXT("INPUT    /    H  HIDE"),45,H-217,18,Mint);
        const bool Values[]={I.Turn<0,I.Gas>0,I.Brake>0,I.Turn>0,I.Down,I.Up};
        const TCHAR* Keys[]={TEXT("A"),TEXT("W"),TEXT("S"),TEXT("D"),TEXT("Q"),TEXT("E")};
        for (int J=0;J<6;++J)
        {
            Rect(44+35*J,H-185,30,30,Values[J]?Mint:Tint(1,1,1,.14f));
            Text(Keys[J],59+35*J,H-181,17,Values[J]?Black:White,.5);
        }
        Text(TEXT("Q / E   SHIFT     M   AT / MT"),45,H-144,15,White);
        Text(TEXT("SPACE   HAND BRAKE"),45,H-121,15,I.Hand?Gold:White);
        Text(TEXT("R   REVERSE     T   RECOVER"),45,H-98,15,I.Reverse?Gold:White);
        Text(TEXT("P   PAUSE    ENTER   RESET"),45,H-75,15,White);
        Text(FString::Printf(TEXT("GAS %3.0f    BRK %3.0f    %+.0f"),100*I.Gas,100*I.Brake,100*I.Turn),45,H-51,15,Mint);
    }
}
