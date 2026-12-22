#include "Circuit.h"

using namespace Circuit;

void FBuilder::Landscape()
{
    FMesh Sky, Hills, Land, Rock, Wood, Leaves;
    const FVector Up=FVector::UpVector;
    const FVector Origin(0,170,0);
    Sky.Box(Origin,{1800,0,0},{0,1800,0},{0,0,1800},FLinearColor::White);
    Sky.Upload(Owner,TEXT("Sky"),TEXT("Sky"),false);

    // Distant ridgelines enclose the entire loop. The nearer terrain is
    // lower than the carriageway, including at the downhill left-hander.
    for (int Ring=0;Ring<3;Ring++)
    {
        const double Radius=490+Ring*247;
        auto Ridge=[&](int J)
        {
            const double T=2*UE_DOUBLE_PI*J/3072;
            const double H=Radius*(.047+.026*Ring+.035*FMath::Sin(5*T+Ring)
                +.02*FMath::Cos(13*T-Ring)+.004*FMath::Sin(73*T)+.003*FMath::Cos(1333*T));
            return Origin+FVector(Radius*FMath::Cos(T),Radius*FMath::Sin(T),H);
        };
        for (int J=0;J<3072;J++)
        {
            const FVector A=Ridge(J), B=Ridge(J+1);
            Hills.Quad(A,B,B-Up*420,A-Up*420,Color(Ring==0?0x495b50:Ring==1?0x637689:0x8996a6),Up);
        }
    }
    Hills.Quad({-700,-700,-4},{700,-700,-4},{700,700,-4},{-700,700,-4},Color(0x545825));
    Hills.Upload(Owner,TEXT("Ridges"),TEXT("Site"),false);

    // Continuous banks follow the nearest part of the loop. Leave clearance
    // under both sides of the tarmac, including where two bends run close.
    auto Bank=[&](double X,double Y)
    {
        FVector Point(X,Y,0);
        double Distance=1e9;
        for (int I=0;I<FCircuit::Length;I+=4)
        {
            const FVector& C=Path.Route[I].Center;
            const double D=FVector::DistSquared2D(Point,C);
            if (D<Distance) {Distance=D;Point.Z=C.Z;}
        }
        const double Ridge=7.+3*FMath::Cos(Y*.061)+2*FMath::Sin(X*.123)+FMath::Sin(Y*2.31+X*.54);
        Point.Z+=Ridge*FMath::SmoothStep(11.,33.,FMath::Sqrt(Distance))-1.25;
        return Point;
    };
    TArray<FVector> Row;
    for (int X=-330;X<=330;X+=4) Row.Add(Bank(X,-180));
    for (int Y=-176;Y<=520;Y+=4)
    {
        FVector A=Row[0];
        Row[0]=Bank(-330,Y);
        for (int I=1;I<Row.Num();I++)
        {
            const FVector B=Row[I];
            Row[I]=Bank(-330+4*I,Y);
            Land.Quad(A,B,Row[I],Row[I-1],Color(0x515624,Range(.78,1.14)));
            A=B;
        }
    }
    Land.Upload(Owner,TEXT("WoodedSlopes"),TEXT("Site"));

    auto Cliff=[&](int I,int H)
    {
        const double T=FMath::SmoothStep(181.,221.,double(I))*(1.-FMath::SmoothStep(257.,312.,double(I)));
        const double Noise=FMath::Sin(I*17.2+H*14.3)*FMath::Cos(I*3.33+H*7.53);
        return P(I,-11.8-H*1.37-.9*Noise,H*(.14+1.39*T)+.65*Noise-.8);
    };
    for (int S=182;S<310;S+=2) for (int J=0;J<8;J++)
    {
        const FVector A=Cliff(S,J), B=Cliff(S+2,J), C=Cliff(S+2,J+1), D=Cliff(S,J+1);
        Rock.Quad(A,B,C,D,Color(J>5?0x775331:J<2?0x755a49:0x936d54,Range(.56,1.25)));
        Rock.UV.Append({{double(S%16),double(J*2)},{double(S%16+2),double(J*2)},
            {double(S%16+2),double(J*2+2)},{double(S%16),double(J*2+2)}});
    }
    Rock.Upload(Owner,TEXT("RockCut"),TEXT("Ground"));

    auto Branch=[&](FVector Center, FVector X, FVector Y, FLinearColor Tint)
    {
        Leaves.Quad(Center-X-Y,Center+X-Y,Center+X+Y,Center-X+Y,Tint,Up);
        Leaves.UV.Append({{0,1},{1,1},{1,0},{0,0}});
    };
    constexpr uint32 Foliage[]={0x98331b,0xbc481d,0xc86a23,0xd9962f,0xe9af44,0x866521,
        0x604421,0x545c28,0x2a4e28,0x263d28,0x495420,0x93291d,0xceb551,0xa84b19};
    for (int Ring=0;Ring<3;Ring++)
    {
        for (int Side : {-1,1})
        {
            for (double S=0;S<1240;S+=Range(2.6,5.1))
            {
                const bool Pit=Path.Route[int(S)].Edges&4;
                if (Pit && Ring==0) continue;
                if (!Ring && ((Side>0 && S>212 && S<290) || (S>452 && S<675) || (S>736 && S<854))) continue;
                const bool Cut=Side<0 && S>=182 && S<=300;
                const double X=Side*(Range(15.2,20.7)+Ring*8+(Cut?8:0)+(Pit?11:0));
                const auto Anchor=P(S,X);
                bool Clear=true;
                for (int I=0;I<FCircuit::Length;I+=4)
                    if (FVector::DistSquared2D(Path.Route[I].Center,Anchor)<15*15) {Clear=false;break;}
                if (!Clear) continue;
                const auto Base=Bank(Anchor.X,Anchor.Y)+Up*(Cut?4:0);
                const double Height=Range(7.,13.8);
                const bool Pine=Range(0,1)<.17;
                const uint32 Hue=Pine?0x24432b:Foliage[Random.RandRange(0,UE_ARRAY_COUNT(Foliage)-1)];
                const FVector Crown=Base+Up*Height*.68;
                Wood.Beam(Base-Up*3,Crown,Height*.012,Color(0x493d31));
                if (!Ring)
                {
                    for (int J=0;J<3;J++)
                        Wood.Beam(Base+Up*Height*.31,Crown+FVector(Range(-2.,2.),Range(-2.,2.),0),.069,Color(0x3d3027));
                    // Lower brush, staggered on both sides of the trunks.
                    for (int J=0;J<12;J++)
                    {
                        const double A=Range(0.,2*UE_DOUBLE_PI);
                        const FVector N(FMath::Cos(A),FMath::Sin(A),0);
                        const FVector B=Base+Up*Range(-.45,2.8)+N*Range(1.,3.2);
                        Branch(B,(Up^N)*2.7,(Up+N*.3)*2.4,Color(J%2?0x3c4d24:Hue,Range(.25,.6)));
                    }
                }
                const int Tufts=Ring?15:37;
                const double Phase=Range(0,6.28);
                for (int J=0;J<Tufts;J++)
                {
                    const double Angle=J*2.4+Phase, Elev=double(J)/Tufts;
                    const FVector N(FMath::Cos(Angle),FMath::Sin(Angle),0);
                    const double R=Pine?.115*(1-Elev):Range(.12,.247)*FMath::Sin(UE_DOUBLE_PI*Elev);
                    const double Size=Height*(Pine?.18*(1.28-Elev):Ring?.26:.17)*Range(.76,1.22);
                    const FVector Loc=Crown+Height*(N*R+Up*(.53*Elev-.33+Range(-.054,.054)));
                    const auto Tint=Color(Hue,(.23+.88*Elev-.21*N.Y)*Range(.48,1.1));
                    Branch(Loc,(Up^N)*Size,(Up+N*Range(-.86,.86))*Size,Tint);
                }
            }
        }
        Leaves.Upload(Owner,*FString::Printf(TEXT("Canopy%d"),Ring),TEXT("Branch"),Ring==0);
    }
    // Taller trees form the shady bank outside the downhill left. All
    // shadows are cast into the world, regardless of the way the car faces.
    for (int S : {112,262,269,276,283,290,297,304,311,318,325,332,339})
    {
        const bool First=S==112;
        const double Offset=First?-17.:S<310?18.:15.6;
        const auto Top=P(S,Offset,First?12.8:14.1);
        const auto Foot=P(S,Offset,-1.9);
        Wood.Beam(Foot,Top,.18,Color(0x40352b));
        for (int J=0;J<40;J++)
        {
            const double Angle=J*2.4;
            const FVector N(FMath::Cos(Angle),FMath::Sin(Angle),0);
            const double Scale=First?.74:1.;
            const FVector C=Top+(N*Range(1.,4.1)+Up*Range(-3.,3.))*Scale;
            if (J%6==0) Wood.Beam(Foot+7*Up,C,.083,Color(0x433528));
            Branch(C,(Up^N)*3.78*Scale,(Up+N*Range(-.7,.7))*3.47*Scale,
                Color(First?0xaa611f:J%3?0x475426:0x686626,Range(.36,1.1)));
        }
    }
    Leaves.Upload(Owner,TEXT("HillsideCanopy"),TEXT("Branch"));
    Wood.Upload(Owner,TEXT("TreeTrunks"),TEXT("Site"));
}
