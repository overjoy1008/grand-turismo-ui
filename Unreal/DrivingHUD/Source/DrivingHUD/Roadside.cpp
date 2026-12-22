#include "Circuit.h"
#include "Components/TextRenderComponent.h"
#include "ProceduralMeshComponent.h"

using namespace Circuit;

static void Inscription(AActor* Owner,FVector Center,FVector Normal,double Height,const TCHAR* Text,FColor Ink)
{
    auto* Label=NewObject<UTextRenderComponent>(Owner);
    Label->SetupAttachment(Owner->GetRootComponent());
    Label->SetRelativeLocationAndRotation(Center*100.,Normal.Rotation());
    Label->SetWorldSize(Height*100);
    Label->SetHorizontalAlignment(EHTA_Center);
    Label->SetVerticalAlignment(EVRTA_TextCenter);
    Label->SetTextRenderColor(Ink);
    Label->SetText(FText::FromString(Text));
    Label->SetCastShadow(false);
    Label->RegisterComponent();
}

void FBuilder::Roadside()
{
    FMesh Walls, Steel, Wire, Boards;
    const FVector Up=FVector::UpVector;
    const auto Metal=Color(0xb9b5aa), Post=Color(0x474448);
    const uint32 Blocks[]={0xb82530,0xe0dcd2,0x276444,0xd9d6c8};
    for (int Side : {-1,1})
    {
        for (int S=0;S<FCircuit::Length;S+=2)
        {
            const bool Pit=Path.Route[S].Edges&4;
            const bool Rock=Side<0 && S>=198 && S<=284;
            const bool Gallery=Side>0 && S>218 && S<=284;
            const bool Fence=(!Pit || Side>0) && !Rock && (S<196 || S>1124 || (S>320 && S<544) || Gallery);
            const bool Rail=Rock || (!Pit && S>=196 && S<1140 && !Fence);
            const double Lawn=FMath::SmoothStep(442.,490.,double(S))*(1-FMath::SmoothStep(663.,708.,double(S)));
            const double X=Side*(Rock?11.35:9.86+Lawn*3.45);
            const double Top=Pit?1.02:Gallery?1.64:.82;
            auto Q=[&](FMesh& Mesh, double X0,double X1,double H0,double H1,FLinearColor C){
                Mesh.Quad(P(S,X0,H0),P(S+2,X0,H0),P(S+2,X1,H1),P(S,X1,H1),C);
            };
            if (Rail)
            {
                Steel.Beam(P(S,X,-.14),P(S,X,.72),.074,Post);
                for (int J=0;J<3;J++)
                {
                    const double H=.14+J*.207;
                    Q(Steel,X,X-Side*.09,H,H+.09,Metal*.61f);
                    Q(Steel,X-Side*.09,X,H+.09,H+.207,Metal);
                }
            }
            else
            {
                auto Tint=Color(Pit?(Side>0?0xe9e2da:0x4c6962):Gallery||S>550?0xdad6c9:Blocks[(S/6)%4],Range(.91,1.03));
                Q(Walls,X,X,-.1,Top,Tint);
                Q(Walls,X,X+Side*.28,Top,Top,Color(0xe0ddd5));
                Q(Walls,X+Side*.28,X+Side*.28,Top,-.1,Tint);
                Walls.Beam(P(S,X,0),P(S,X,Top),.013,Tint*.4f);
            }
            if (Fence)
            {
                const double Y=X+Side*.14;
                if (!(S%4))
                {
                    Steel.Beam(P(S,Y,Top),P(S,Y,3.57),.045,Post);
                    Steel.Beam(P(S,Y,3.57),P(S,Y-.38*Side,4.13),.038,Post);
                }
                for (int I=0;I<=11;I++)
                {
                    const double H=Top+I*(3.57-Top)/11.;
                    Q(Wire,Y,Y,H,H+(I%5?.011:.023),Metal);
                }
                for (int J=1;J<8;J++)
                {
                    const double D=S+.25*J;
                    Wire.Quad(P(D,Y,Top),P(D+.011,Y,Top),P(D+.011,Y,3.57),P(D,Y,3.57),Metal);
                }
                Q(Wire,Y-Side*.38,Y-Side*.38,4.11,4.13,Post);
            }
        }
    }
    for (int S : {1224,32,80,576,628})
    {
        const FVector C=P(S,-8.4,.34), T=Along(S), R=P(S,1)-P(S);
        Boards.Box(C,T*.05,R*.84,Up*.31,Color(0xf5f2ec));
        const FString Text=FString::FromInt(S==1224?150:S==32||S==576?100:50);
        Inscription(Owner,C-T*.06,-T,.6,*Text,FColor(24,26,31));
    }
    // Original sponsor-free wayfinding boards, just outside the run-off.
    for (int S : {145,158,171,184,197,327,347,367,386,401,416,473,706,729,753,782,913,932,953,991,1032,1076})
    {
        const int Side=(S>=300 && S<420) || (S>890 && S<990)?1:-1;
        const FVector C=P(S,Side*12.7,3.58), T=Along(S), R=(P(S,1)-P(S))*Side;
        const auto Ink=Color(S%3==0 ? 0x0b4437 : S%3==1 ? 0x253545 : 0x9a3024);
        for (int D : {-1,1}) Steel.Beam(C+T*D*2.18-Up*4,C+T*D*2.18+Up,.092,Metal);
        Boards.Box(C,T*3.76,R*.12,Up*1.03,Ink);
        Boards.Box(C-R*.127-Up*.87,T*3.76,R*.014,Up*.075,Color(0xf2e8cb));
        for (int I=-1;I<=1;I++)
        {
            const FVector A=C-R*.16+T*(I*1.7);
            Boards.Beam(A-T*.43-Up*.59,A+T*.17,.12,Color(0xf7ebca));
            Boards.Beam(A+T*.17,A-T*.43+Up*.59,.12,Color(0xf7ebca));
        }
    }
    for (int S : {15,68,120,164,205,290,369,426,492,533,554,619,716,841,974,1046,1112,1180})
    {
        const FVector Base=P(S,(S%3?1:-1)*14.);
        const FVector Head=Base+Up*13.4;
        Steel.Beam(Base-Up,Head,.12,Metal);
        Steel.Box(Head,FVector(.97,0,0),FVector(0,.97,0),Up*.12,Post);
        for (int J=0;J<8;J++)
        {
            const double A=J*UE_DOUBLE_PI/4;
            const FVector N(FMath::Sin(A),FMath::Cos(A),0);
            Steel.Box(Head+N*1.05+Up*.24,N*.24,(Up^N)*.29,Up*.28,Metal);
            Steel.Box(Head+N*1.3+Up*.24,N*.03,(Up^N)*.25,Up*.23,Post);
        }
    }
    Walls.Upload(Owner,TEXT("Barriers"),TEXT("Site"));
    Steel.Upload(Owner,TEXT("GuardrailAndMasts"),TEXT("Site"));
    Wire.Upload(Owner,TEXT("CatchFencing"),TEXT("Site"),false);
    Boards.Upload(Owner,TEXT("Markers"),TEXT("Site"));
}

void FBuilder::Pits()
{
    FMesh Pit, Stand, Fans, Gate, Red, Green;
    const FVector X=FVector::ForwardVector, Y=FVector::RightVector, Z=FVector::UpVector;
    const auto Cream=Color(0xe3d9c7), Dark=Color(0x282939), Truss=Color(0x842a28);
    const auto Glass=Color(0x344858), Steel=Color(0xa9a69f);
    // Glass-fronted timing gallery, shutters, pit lane and canopy.
    Pit.Box({-10,-16,-1.46},76*X,7*Y,1.45*Z,Color(0x65605a));
    for (int S=-69;S<55;S+=7)
    {
        const FVector C(S,-18,0);
        Pit.Box(C-4.52*Y+3*Z,3.5*X,4.5*Y,3.25*Z,Steel);
        Pit.Box(C+1.59*Z,3.2*X,.064*Y,1.6*Z,Dark);
        for (int J=0;J<11;J++)
            Pit.Box(C+.07*Y+(.15+J*.269)*Z,3.15*X,.022*Y,.125*Z,Color(0x545353));
        Pit.Box(C+.5*Y+3.38*Z,3.5*X,.98*Y,.16*Z,S%2?Truss:Cream);
        Pit.Box(C+.24*Y+5.1*Z,3.5*X,.5*Y,1.36*Z,Glass);
        for (int J=0;J<4;J++)
        {
            const auto B=C+(-3.45+J*1.75)*X+.78*Y;
            Pit.Beam(B+3.7*Z,B+6.52*Z,.047,Dark);
            Pit.Beam(B+.64*Y+3.52*Z,B+.64*Y+4.23*Z,.027,Steel);
        }
        Pit.Box(C+Y*1.41+4.23*Z,3.5*X,.027*Y,.027*Z,Steel);
        Pit.Box(C-2.65*Y+6.58*Z,3.52*X,4.28*Y,.14*Z,Cream);
    }
    const uint32 Clothes[]={0xc44334,0xe6d6c0,0xb08a54,0x292634,0x424558,0x9a928a,0x456582,0xb9c3d0};
    for (int S=-68;S<64;S+=6)
    {
        const FVector C(S,11.3,0);
        Stand.Box(C+4.95*Y+2.4*Z,3.*X,3.3*Y,2.55*Z,Dark);
        for (int Row=0;Row<12;Row++)
        {
            const FVector B=C+(.32+Row*.67)*Y+(1.44+Row*.405)*Z;
            Stand.Box(B,3*X,.345*Y,.23*Z,Steel);
            for (int J=0;J<13;J++)
            {
                if (Range(0,1)<.087) continue;
                FVector F=B+(-2.76+J*.46+Range(-.08,.08))*X+Range(.31,.54)*Z;
                const auto Cloth=Color(Clothes[Random.RandRange(0,7)],Range(.55,1.15));
                const FVector Facing=X*.76+Y*.65;
                Fans.Quad(F-.17*Facing,F+.17*Facing,F+.21*Facing+.59*Z,F-.21*Facing+.59*Z,Cloth);
                Fans.Quad(F-.105*Facing+.59*Z,F+.105*Facing+.59*Z,F+.087*Facing+.83*Z,F-.087*Facing+.83*Z,Color(0xb88c72,Range(.36,1.29)));
            }
        }
        const FVector Roof=C+4.3*Y+9.44*Z;
        Stand.Box(Roof,3.04*X,5.67*Y-.83*Z,.09*Z,Cream);
        Stand.Beam(C+8*Y,C+8*Y+8.86*Z,.145,Steel);
        Stand.Beam(Roof-5.7*Y+.62*Z,Roof+5.7*Y-1.04*Z,.1,Truss);
        Stand.Beam(Roof-5.7*Y+.52*Z,Roof+3.7*Y-1.34*Z,.063,Truss);
        Stand.Beam(C+.93*Z,C+2.38*Z,.041,Cream);
        Stand.Beam(C-3*X+2.38*Z,C+3*X+2.38*Z,.03,Cream);
    }
    // The inside pavilion is visible again after the hairpin.
    for (int S=227;S<282;S+=5)
    {
        const FVector T=Along(S),R=P(S,1)-P(S),C=P(S,16);
        Pit.Box(C+2.35*Z,T*2.8,R*3.6,Z*3.47,Steel);
        Pit.Box(C+6.26*Z,T*2.79,R*3.76,Z*1.19,Glass);
        Pit.Box(C+7.67*Z,T*2.9,R*4.4,Z*.18,Cream);
        Stand.Beam(C+7.6*Z,C+9.82*Z,.13,Dark);
        Stand.Beam(C+9.82*Z,C+10.3*Z-R*6.5,.12,Truss);
        Stand.Box(C+10.26*Z-R*1.61,T*2.98,R*4.92-Z*.36,Z*.08,Cream);
    }
    // Two separate enclosed crossings over the uphill straight.
    for (int S : {602,663})
    {
        const FVector T=Along(S).GetSafeNormal2D(), R=Z^T, C=P(S,0,7.04);
        Gate.Box(C,T*1.72,R*15.6,Z*1.41,Cream);
        Gate.Box(C-T*1.734,T*.018,R*6.6,Z*1.09,Color(S==602?0x145341:0x233748));
        Inscription(Owner,C-T*1.79,-T,1.42,TEXT("MAPLE   CIRCUIT"),FColor(232,228,207));
        for (int D : {-1,1})
        {
            const FVector Post=C+R*(D*15.56);
            Gate.Box(Post-Z*3.43,T*1.94,R*.74,Z*5.3,Steel);
            Gate.Box(Post+T*4.8-Z*3.52,T*5-Z*3.32,R*1.61,Z*.35,Steel);
            for (int J=0;J<=4;J++)
            {
                const FVector A=Post-T*1.79-R*(D*(2.25+J*1.27));
                Gate.Beam(A-Z*.73,A-R*(D*.88)+Z*.73,.19,J<3?Truss:Dark);
            }
        }
        for (int I=-14;I<=14;I++)
            Gate.Box(C+I*R-Z*1.46,T*1.72,R*.093,Z*.12,Dark);
    }
    // Signal bridge and two banks of lenses. Their visibility follows the
    // same frame number as the countdown and PCM synthesizer.
    for (int D : {-1,1}) Gate.Beam(P(0,D*10.32),P(0,D*10.32,6.42),.225,Steel);
    Gate.Box({0,0,6.14},X*.55,Y*12.75,Z*.76,Cream);
    Gate.Box({-.558,0,6.14},X*.024,Y*9.32,Z*.76,Color(0x115342));
    Inscription(Owner,{-.60,.5,6.14},-X,1.24,TEXT("MAPLE   CIRCUIT"),FColor(245,241,220));
    for (int I=0;I<3;I++)
    {
        const FVector A(-.62,-6+I*.58,6.14);
        const auto Stripe=Color(I==0?0xc93326:I==1?0xe79427:0xfcce4d);
        Gate.Beam(A,A+Y*.28+Z*.45,.13,Stripe);
        Gate.Beam(A,A+Y*.28-Z*.45,.13,Stripe);
    }
    Gate.Box({0,0,4.715},X*.275,Y*.88,Z*.775,Dark);
    for (int I=-2;I<=2;I++) for (int J=0;J<4;J++)
    {
        const FVector L(-.286,I*.34,5.235-J*.345);
        Gate.Box(L+Z*.147,.108*X,Y*.136,.013*Z,Dark);
        for (int K=0;K<6;K++)
        {
            auto R=[&](int N){return .124*(FMath::Cos(N*UE_DOUBLE_PI/12)*Y+FMath::Sin(N*UE_DOUBLE_PI/12)*Z);};
            (J>=2?Red:Green).Quad(L,L+R(2*K),L+R(2*K+1),L+R(2*K+2),Color(J>=2?0xff1027:0x03e598));
        }
    }
    Pit.Upload(Owner,TEXT("PitLane"),TEXT("Site"));
    Stand.Upload(Owner,TEXT("Grandstand"),TEXT("Site"));
    Fans.Upload(Owner,TEXT("Spectators"),TEXT("Site"),false);
    Gate.Upload(Owner,TEXT("StartBridge"),TEXT("Site"));
    Path.Red=Red.Upload(Owner,TEXT("StopLights"),TEXT("Beacon"),false);
    Path.Green=Green.Upload(Owner,TEXT("StartLights"),TEXT("Beacon"),false);
}
