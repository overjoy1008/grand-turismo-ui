#include "MapleCar.h"

namespace
{
    // Road speed at the 8000 rpm limiter, km/h. Index zero is reverse.
    constexpr double Ratios[] = {34, 74, 107, 148, 192, 235, 285};
    double Approach(double X, double Target, double MaxDelta)
    {
        return X + FMath::Clamp(Target - X, -MaxDelta, MaxDelta);
    }
}

void FMapleState::Change(int Target)
{
    if (Target < 1 || Target > 6 || Gear == 0 || Target == Gear || Shift > 0 ||
        Speed * 3.6 > Ratios[Target]) return;
    Blip = Target < Gear ? 0.125 : 0;
    Gear = Target;
    Shift = .185;
}

void FMapleState::Advance(const FMapleInputs& I, double Dt, const FMapleCircuit& Track)
{
    if (I.Gas > .01 || I.Reverse) Started = true;
    if (Started) Time += Dt;
    if (FMath::Abs(Speed) < .35 && (I.Reverse || Gear == 0))
    {
        Gear = I.Reverse ? 0 : 1;
        Shift = Blip = 0;
    }
    double V = FMath::Abs(Speed);
    const double Kph = V * 3.6;
    double Demand = Gear == 0 ? double(I.Reverse) : I.Gas;
    Gas = Approach(Gas, Demand, Dt * (Demand > Gas ? 6 : 10));
    Brake = Approach(Brake, I.Brake, Dt * (I.Brake > Brake ? 5 : 8));
    Wheel = Approach(Wheel, I.Turn, Dt * (I.Turn * Wheel <= 0 ? 5 : 3.4));

    Shift = FMath::Max(0., Shift - Dt);
    Blip = FMath::Max(0., Blip - Dt);
    if (Automatic && Gear != 0)
    {
        if (Kph >= Ratios[Gear] * .946) Change(Gear + 1);
        else if (Gear > 1 && Kph < Ratios[Gear-1] * (Brake > .1 ? .91 : .78)) Change(Gear - 1);
    }
    Pulse = Blip > 0 ? FMath::Clamp((.125 - Blip) * 10, 0., .66) * FMath::Min(1., Blip * 24) : 0;
    const double Pedal = FMath::Max(Gas, Pulse);
    const double Coupled = 8000 * Kph / Ratios[Gear];
    const double TargetRpm = FMath::Clamp(FMath::Max(Coupled, 950 + 2450 * Pedal) + Pulse * 820, 950., 8100.);
    Rpm += (TargetRpm - Rpm) * (1 - FMath::Exp(-Dt * 18));
    Cut = Shift >= .185 - 4./120 - 1.e-6 ? 2./3 : Shift >= .185 - 8./120 - 1.e-6 ? 1. : 0.;
    if (Coupled >= 8000) Cut = 1;
    Abs = Brake > .88 && V > 4 ? .16 + .07 * FMath::Sin(Time * 87) : 0.;
    const bool Grass = FMath::Abs(Side) > 6.5;
    const double Power = Gear == 0 ? 3.6 : 5.9 / (1 + .23 * (Gear-1));
    const double Force = Power * Gas * (1 - Cut) * (Grass ? .36 : 1.);
    // Braking always opposes motion, including in reverse.
    double Drag = .24 + .0012 * V * V + 11.5 * Brake * (1 - Abs) + (I.Hand ? 7 : 0)
        + (Grass ? 1.4 + V * .26 : 0) + (Gas < .01 ? .75 : 0);
    if (Gear == 0 && !I.Reverse) Drag += 4;
    V = FMath::Max(0., V + Dt * (Force - Drag));
    Speed = Gear == 0 ? -V : V;

    // Bicycle model with a lateral acceleration limit. Use the track's local frame
    // only for coordinates and wall contacts. No input means straight ahead.
    const double Limit = (Grass ? 6. : 12.) / (V * V + 1);
    const double Curvature = FMath::Min(.212, Limit) * Wheel * (I.Hand ? 1.6 : 1.);
    Slip = FMath::Clamp((V * V * FMath::Abs(Curvature) - 7) * .16 +
        Abs * 3 + (I.Hand ? V * .14 : 0.), 0., 1.);
    const FVector2D Fwd = Track.Direction(Travel);
    const FVector2D Ahead = Track.Direction(Travel + .5);
    const double Bend = 2 * FVector2D::CrossProduct(Fwd, Ahead);
    const double Ds = Speed * FMath::Cos(Angle) * Dt / FMath::Max(.5, 1 - Side * Bend);
    const double Previous = Travel;
    Travel += Ds;
    Side += Speed * FMath::Sin(Angle) * Dt;
    Angle = FMath::UnwindRadians(Angle + Speed * Curvature * Dt -
        FMath::Asin(FVector2D::CrossProduct(Fwd, Track.Direction(Travel))));
    if (FMath::Abs(Side) > 9)
    {
        Side = FMath::Sign(Side) * 8.99;
        Speed *= .55;
        Angle = -FMath::Sign(Side * Speed) * .10;
        Invalid = true;
    }
    Shake = FMath::Min(1., V / 15.) * FMath::Sin(Travel * 5.24) *
        (Grass ? 2.3 : FMath::Abs(Side) > 5.25 ? 1.4 : .1);
    if (Travel >= Lap * Track.Length && Previous < Lap * Track.Length)
    {
        Last = Invalid ? -1 : Time;
        if (!Invalid && (Best == 0 || Time < Best)) Best = Time;
        Lap++;
        Invalid = false;
        Time = 0;
    }
}
