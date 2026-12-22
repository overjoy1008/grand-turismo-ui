#include "MapleCar.h"
#include "ProceduralMeshComponent.h"
#include "Materials/MaterialInterface.h"
#include "Engine/World.h"

namespace
{
    using V = FVector;
    using P = FVector2D;
    using C = FLinearColor;
    struct FScenery
    {
        TArray<V> Vertices;
        TArray<int32> Indices;
        TArray<C> Colors;
        void Face(V A, V B, V D, V E, C Tint, double Light = 1)
        {
            int32 N = Vertices.Num();
            Vertices.Append({A,B,D,E});
            Colors.Append({Tint,Tint,Tint*Light,Tint*Light});
            Indices.Append({N,N+1,N+2,N,N+2,N+3,N+2,N+1,N,N+3,N+2,N});
        }
        void Box(V O, V X, V Y, V Z, C Tint)
        {
            V Ring[] = {O-X-Y,O+X-Y,O+X+Y,O-X+Y};
            Face(Ring[0]+Z,Ring[1]+Z,Ring[2]+Z,Ring[3]+Z,Tint*1.25);
            for (int I=0; I<4; ++I)
            {
                V A=Ring[I], B=Ring[(I+1)%4];
                Face(A,B,B+Z,A+Z,Tint*(.56+.13*I),1.15);
            }
        }
        void Mount(UWorld* World)
        {
            AActor* Actor = World->SpawnActor<AActor>();
            UProceduralMeshComponent* Mesh = NewObject<UProceduralMeshComponent>(Actor);
            Actor->SetRootComponent(Mesh);
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Mesh->RegisterComponent();
            Mesh->CreateMeshSection_LinearColor(0, Vertices, Indices, {}, {}, Colors, {}, false, false);
            Mesh->SetMaterial(0, LoadObject<UMaterialInterface>(nullptr,
                TEXT("/Engine/EngineDebugMaterials/VertexColorViewMode_ColorOnly.VertexColorViewMode_ColorOnly")));
        }
    };
}

FVector2D FMapleCircuit::At(double S) const
{
    double K = FMath::Fmod(S,Length);
    if (K < 0) K += Length;
    K *= Points.Num()/Length;
    int I = int(K);
    return FMath::Lerp(Points[I%Points.Num()], Points[(I+1)%Points.Num()], K-I);
}
FVector2D FMapleCircuit::Direction(double S) const
{
    return (At(S+.75)-At(S-.75)).GetSafeNormal();
}
FVector FMapleCircuit::Surface(double S, double Offset, double Height) const
{
    P F = Direction(S);
    return V(At(S) + P(-F.Y,F.X)*Offset, Height)*100;
}

void FMapleCircuit::Generate(UWorld* World)
{
    const TArray<P> Nodes = {{0,0},{100,0},{170,3},{197,30},{180,60},{81,86},
        {49,117},{66,157},{141,184},{157,220},{126,251},{42,259},{-75,245},
        {-130,185},{-125,135},{-89,90},{-104,50},{-85,14},{-43,1}};
    TArray<P> Dense;
    TArray<double> Meter;
    const int Count = Nodes.Num();
    for (int I=0; I<Count; ++I)
    {
        for (int J=0; J<120; ++J)
        {
            const P A=Nodes[I], B=Nodes[(I+1)%Count];
            P Q = FMath::CubicInterp(A,(B-Nodes[(I+Count-1)%Count])*.5,
                B,(Nodes[(I+2)%Count]-A)*.5,J/120.);
            if (Dense.Num()) Length += (Q-Dense.Last()).Size();
            Dense.Add(Q);
            Meter.Add(Length);
        }
    }
    Length += (Dense.Last()-Dense[0]).Size();
    Dense.Add(P(Dense[0]));
    Meter.Add(Length);
    int N = FMath::RoundToInt(Length/1.2);
    for (int J=0,I=1; J<N; ++J)
    {
        double S=J*Length/N;
        while (Meter[I]<S) ++I;
        Points.Add(FMath::Lerp(Dense[I-1],Dense[I],(S-Meter[I-1])/(Meter[I]-Meter[I-1])));
    }
    FScenery M;
    FRandomStream Random(2026);
    auto R = [&](){return Random.GetFraction();};
    C White(.95f,.96f,1), Ink(.037f,.061f,.09f), Red(.9f,.06f,.024f), Blue(.02f,.28f,.75f);
    const V Up(0,0,1);
    const V East(1,0,0), South(0,1,0);
    M.Face({-90000,-90000,-5},{90000,-90000,-5},{90000,90000,-5},{-90000,90000,-5},C(.22f,.40f,.069f));
    for (int I=0; I<180; ++I)
    {
        auto Horizon=[](int K){return V(FMath::Cos(K*PI/90.),FMath::Sin(K*PI/90.),0);};
        V A=Horizon(I), B=Horizon(I+1);
        V Lo=A*81000-Up*500, Hi=B*81000-Up*500;
        M.Face(Lo,Hi,Hi+Up*19000,Lo+Up*19000,C(.16f,.65f,1.9f),.49);
        M.Face(Lo+Up*19000,Hi+Up*19000,Hi+Up*79000,Lo+Up*79000,C(.0784f,.3185f,.931f),.36);
        for (int L=0;L<2;++L)
        {
            double D=70000-L*17500;
            auto Peak=[&](int K){return Up*(4300+1600*FMath::Sin(K*.42+L*22)+800*FMath::Sin(K*1.3)+200*FMath::Sin(K*19.)-1900*L);};
            M.Face(A*D,B*D,B*D+Peak(I+1),A*D+Peak(I),L?C(.19f,.33f,.29f):C(.39f,.58f,.72f),.73);
        }
    }
    for (int I=0; I<N; ++I)
    {
        double S=I*Length/N, T=(I+1)*Length/N;
        V X(Direction(S),0), Y(-X.Y,X.X,0);
        auto Strip=[&](double A,double B,double H,C Tint,double H2=-99.){
            if (H2==-99.) H2=H;
            M.Face(Surface(S,A,H),Surface(T,A,H),Surface(T,B,H2),Surface(S,B,H2),Tint);
        };
        Strip(-5.9,5.9,0,C(.115f,.126f,.143f)*(.96+.08*R()));
        for (int Sign : {-1,1})
        {
            auto Band=[&](double A,double B,double H,C Tint){Strip(Sign*A,Sign*B,H,Tint);};
            Band(5.45,5.61,.009,White);
            Band(5.68,6.50,.039,(I/2)%2?Blue:White);
            Band(6.50,9.95,0,C(.17f,.36f,.044f)*((I/5)%2?1.:1.13));
            Band(2.95,3.01,.008,C(.087f,.098f,.116f));
            for (int J=0; J<4; ++J)
                Band(.71+J*.105,.815+J*.105,.006,C(.093f,.101f,.119f)*((J==0||J==3)?1.12:1.));
            Strip(Sign*9.94,Sign*9.94,0,I%30<10?Red:C(.71f,.75f,.8f),.88);
            Band(9.94,10.18,.88,White);
            if (I%5==0)
            {
                M.Box(Surface(S,10*Sign),X*5,Y*6,Up*235,Ink);
            }
            for(int J=0;J<3;++J) Strip(10*Sign,10*Sign,1.+J*.58,Ink,1.04+J*.58);
            if (I%4==0 && (S>161 || Sign>0) && R()>.14)
            {
                V O=Surface(S,Sign*(14+8*R()));
                double H=460+640*R();
                M.Box(O,X*21,Y*22,Up*H*.61,C(.15f,.088f,.044f));
                C Leaf=R()<.29 ? C(.93f,.22f,.026f) : R()<.35 ? C(.84f,.52f,.022f) : C(.14f,.32f,.042f);
                for (int J=0;J<8;++J)
                {
                    auto Branch=[&](int K){return (X*FMath::Cos(K*PI/4)+Y*FMath::Sin(K*PI/4))*H*.34;};
                    V A=Branch(J), B=Branch(J+1), Base=O+Up*H*.44;
                    C Shade=Leaf*(.72+.23*FMath::Sin(double(J))+.19*R());
                    M.Face(Base+A*.54,Base+B*.54,Base+B+Up*H*.26,Base+A+Up*H*.26,Shade*.42f,2.5);
                    M.Face(Base+A+Up*H*.26,Base+B+Up*H*.26,O+B*.31+Up*H,O+A*.31+Up*H,Shade,1.5);
                }
            }
        }
        for (int J=0;J<24;++J)
        {
            double L=R()*10.7-5.35;
            V O=Surface(S+(T-S)*R(), L,.011);
            M.Face(O,O+X*9,O+X*10+Y*2,O+Y,C(.116f,.127f,.139f)*(.62+.73*R()));
        }
    }
    for (int J=0;J<12;++J)
    {
        V O=Surface(10+J*10,-17);
        M.Box(O,East*499,South*480,Up*600,White);
        M.Box(O+South*482+Up*285,East*464,South*12,Up*205,C(.036f,.099f,.16f));
        M.Box(O+Up*592,East*500,South*565,Up*55,Red);
    }
    for(int J=0;J<3;++J)
    {
        double S=72+J*40;
        M.Face(Surface(S,-9.89,1),Surface(S,-7.5,1),Surface(S,-7.5,2.6),Surface(S,-9.89,2.6),Ink);
        for(int K=0;K<=J;++K)
        {
            double L=-9.44+.62*K;
            M.Face(Surface(S-.04,L,1.25),Surface(S-.04,L+.31,1.25),Surface(S-.04,L+.31,2.35),Surface(S-.04,L,2.35),White);
        }
    }
    for(int J : {-1,1}) M.Box(Surface(14,J*9),East*54,South*51,Up*665,Ink);
    M.Box(Surface(14,0,5),East*54,South*980,Up*165,Ink);
    for(int J=-6;J<=6;++J)
    {
        V O=Surface(13.4,J*.85,5.44);
        M.Face(O,O+South*45,O+South*92+Up*76,O+South*47+Up*76,J<0 ? Red : White);
    }
    for (int J=-11;J<11;++J)
        for (int K=0;K<2;++K)
            M.Face(Surface(K*.5,J*.5,.02),Surface(K*.5+.5,J*.5,.02),
                Surface(K*.5+.5,J*.5+.5,.02),Surface(K*.5,J*.5+.5,.02),(J+K)%2?White:Ink);
    M.Mount(World);
}
