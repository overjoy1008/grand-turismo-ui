#include "Circuit.h"

using namespace Circuit;

void FBuilder::Surface()
{
    FMesh Road, Edge, Paint, Turf;
    const FVector Up=FVector::UpVector;
    const FLinearColor White=Color(0xd8d4ce);
    auto Band=[&](FMesh& Mesh, double A,double B,double X,double Y,double Z,double H,FLinearColor C)
    {
        const int I=Mesh.Quad(P(A,X,Z),P(B,X,Z),P(B,Y,H),P(A,Y,H),C,Up);
        if (&Mesh==&Turf)
        {
            const double U=FMath::Fmod(A,32.), V=U+B-A;
            Mesh.UV.Append({{U,X},{V,X},{V,Y},{U,Y}});
        }
        return I;
    };
    for (int S=0;S<FCircuit::Length;S++)
    {
        const auto &A=Path.Route[S], &B=Path.Route[(S+1)%FCircuit::Length];
        const bool Pit=A.Edges&4;
        const double W=6.05;
        Band(Road,S,S+1,-W,W,0,0,Color(0x5d5955));
        const double U=S%32;
        Road.UV.Append({{U,-W},{U+1,-W},{U+1,W},{U,W}});
        Road.Line.Append({{-W-A.RubberLine,A.RubberWeight},{-W-B.RubberLine,B.RubberWeight},
            {W-B.RubberLine,B.RubberWeight},{W-A.RubberLine,A.RubberWeight}});
        for (int Side : {-1,1})
        {
            Band(Edge,S,S+1,Side*W,Side*6.22,0,0,White);
            const bool Lawn=(S>=436 && S<673) || (S>=725 && S<=840);
            if (Lawn) Band(Turf,S,S+1,Side*6.22,Side*8.04,-.001,-.007,Color(0x747333));
            else Band(Edge,S,S+1,Side*6.22,Side*8.04,-.001,-.001,Color(0x403f3e));
            if (Pit)
                Band(Edge,S,S+1,Side*6.56,Side*10.18,.003,.003,Color(Side>0?0x247349:0x285143));
            const bool Outside=Side<0 && (S>117 && S<280);
            Band(Turf,S,S+1,Side*8.04,Side*11.8,-.007,-.036,Color(Outside?0xbda990:0x747333));
            Band(Turf,S,S+1,Side*11.8,Side*19,-.036,Outside?.6:.35,Color(0x777833));
        }
        if (S>=76 && S<132 && S%4<2) Band(Paint,S,S+1,-.51,-.34,.004,.004,White);
        if (S>=1152 && S%12==0)
        {
            const double X=S%24==0?2.5:-2.5;
            for (int Dir : {-1,1}) Band(Paint,S,S+1,X+Dir*1.06,X+Dir*1.15,.005,.005,White);
            Band(Paint,S,S+.10,X-1.06,X+1.06,.005,.005,White);
        }
    }
    Band(Paint,0,.148,-6,6,.005,.005,White);
    Band(Paint,.272,.42,-6,6,.005,.005,White);

    // Individually bevel the 5/6 metre blocks. Split on metre boundaries so
    // the curb always follows the same interpolation as the asphalt.
    constexpr double Stone=1240./1488;
    for (int K=0;K<1488;K++)
    {
        const double Start=K*Stone, End=(K+1)*Stone;
        for (double A=Start;A<End-.00001;)
        {
            const int M=FMath::FloorToInt(A);
            const double B=FMath::Min(End,M+1.);
            for (int Side : {-1,1})
            {
                if (!(Path.Route[M].Edges & (Side<0?1:2)) || (Path.Route[M].Edges&4)) continue;
                const auto C=Color(K%2?0x395486:0xe6dfd2,Range(.8,1.05));
                auto Block=[&](double S,double T,FLinearColor Tint){
                    Band(Edge,S,T,Side*6.22,Side*6.82,.002,.021,Tint);
                    Band(Edge,S,T,Side*6.82,Side*6.99,.021,.024,Tint*1.11f);
                    Band(Edge,S,T,Side*6.99,Side*7.025,.024,0,Color(0x232734));
                };
                const double Joint=A==Start ? FMath::Min(B,A+.016) : A;
                if (Joint>A) Block(A,Joint,C*.31f);
                if (Joint<B) Block(Joint,B,C);
            }
            A=B;
        }
    }
    // Paired, narrowing lock-up marks. Each path is fixed in road space.
    for (int Apex : {170,370,535,748,932,1045})
    {
        for (int J=0;J<6;J++)
        {
            const int Start=Apex-int(Range(15,62)), Length=int(Range(12,45));
            const double Shift=Range(-1.1,1.1), Sweep=Range(-1.,1.);
            for (int Dir : {-1,1})
            {
                for (int S=Start;S<Start+Length;S++)
                {
                    auto X=[&](int I) {return Path.Route[I].RubberLine+Dir*.78+Shift+Sweep*(I-Start)/Length;};
                    const double X0=X(S), X1=X(S+1);
                    if (FMath::Max(FMath::Abs(X0),FMath::Abs(X1))>5.94) continue;
                    const double Width=.072*FMath::Sin(UE_DOUBLE_PI*(S-Start+.5)/Length);
                    const double Z=.003+.0003*J;
                    Paint.Quad(P(S,X0-Width,Z),P(S+1,X1-Width,Z),P(S+1,X1+Width,Z),P(S,X0+Width,Z),
                        Color(0x3e3d3b,Range(.78,1.16)),Up);
                }
            }
        }
    }
    Road.Upload(Owner,TEXT("Asphalt"),TEXT("Road"));
    Edge.Upload(Owner,TEXT("CurbsAndAprons"),TEXT("Site"));
    Paint.Upload(Owner,TEXT("GridAndRubber"),TEXT("Site"),false);
    Turf.Upload(Owner,TEXT("VergeAndGravel"),TEXT("Ground"));
}
