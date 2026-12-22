#include "BodyShape.h"

namespace BodyShape
{
    using namespace Circuit;
    constexpr double Gap=.0017;
    static const FVector Up=FVector::UpVector;

    static double Joint(double X)
    {
        return .389+.030*(2.17-X)-.021*FMath::Square(X-1.81);
    }

    static double Panel(double X,double Y)
    {
        const double Fall=.045*FMath::Exp((X-2.17)/.219);
        return -.503-.072*(X-1.3)-Fall-.126*Y*Y
            -.026*(1-FMath::Exp(-FMath::Pow(FMath::Abs(Y)/.115,3.1)));
    }

    static double Wing(double X,double Y)
    {
        const double Outer=FMath::Abs(Y)-.523;
        return -.503-.072*(X-1.3)-.045*FMath::Exp((X-2.17)/.219)
            -.036-(Outer>0?4.50:.55)*Outer*Outer;
    }

    // Smooth normals are derivatives of each sheet. The panel joints remain
    // hard creases, and never share normals with the adjacent fenders.
    template<typename Fn>
    static void Sheet(FMesh& Mesh, int Nu, int Nv, FLinearColor Color, Fn Point)
    {
        const int First=Mesh.Vertices.Num();
        for (int I=0;I<=Nu;I++)
        {
            const double U=double(I)/Nu;
            for (int J=0;J<=Nv;J++)
            {
                const double V=double(J)/Nv;
                const FVector P=Point(U,V);
                const FVector Du=Point(U+.0001,V)-Point(U-.0001,V);
                const FVector Dv=Point(U,V+.0001)-Point(U,V-.0001);
                Mesh.Vertices.Add(P*100.);
                Mesh.Colors.Add(Color);
                Mesh.Normals.Add((Du.GetSafeNormal(1e-20)^Dv.GetSafeNormal(1e-20)).GetSafeNormal());
                if (I && J)
                {
                    const int K=First+I*(Nv+1)+J;
                    Mesh.Triangles.Append({K-Nv-2,K,K-1,K-Nv-2,K-Nv-1,K});
                }
            }
        }
    }

    template<typename Fn>
    static void Tube(FMesh& Mesh,int Steps,int Sides,FLinearColor Color,Fn Spine,double Radius,double EndRadius)
    {
        // The entire support is a bent, tapered tube, including the neck
        // behind the bezel. Use the same reference axis along the bend.
        const auto Tangent=(Spine(1.)-Spine(0.)).GetSafeNormal();
        const FVector Ref=FMath::Abs(Tangent.Z)<.9?Up:FVector::ForwardVector;
        Sheet(Mesh,Steps,Sides,Color,[&](double U,double V) {
            const FVector T=(Spine(U+.001)-Spine(U-.001)).GetSafeNormal(1e-18);
            const FVector R=(T^Ref).GetSafeNormal();
            const double A=-2*UE_DOUBLE_PI*V;
            return Spine(U)+FMath::Lerp(Radius,EndRadius,U)*(R*FMath::Cos(A)+(T^R)*FMath::Sin(A));
        });
    }

    static void Bonnet(FMesh& Paint,FMesh& Trim)
    {
        const auto Enamel=Color(0xd6d6e1);
        const auto Seal=Color(0x14131b);
        Sheet(Paint,78,112,Enamel,[](double U,double V) {
            const double X=1.04+1.62*U;
            const double Y=(Joint(X)-Gap)*(V*2-1);
            return FVector(X,Y,Panel(X,Y));
        });
        for (int Side : {-1,1})
        {
            Sheet(Paint,78,55,Enamel,[Side](double U,double V) {
                const double X=1.04+1.62*U;
                const double Y=Side*FMath::Lerp(Joint(X)+Gap,.747,Side>0?V:1.-V);
                return FVector(X,Y,Wing(X,Y));
            });
            // Recess between the two actual edges. The outer lip is rolled.
            Sheet(Trim,78,6,Seal,[Side](double U,double V) {
                const double X=1.04+1.62*U;
                const double Y=Side*Joint(X);
                const double T=Side>0?V:1.-V;
                return FVector(X,Y+Side*Gap*(2*T-1),FMath::Lerp(Panel(X,Y-Side*Gap),Wing(X,Y+Side*Gap),T)-.002*FMath::Sin(UE_DOUBLE_PI*T));
            });
            Tube(Paint,60,8,Enamel,[Side](double U) {
                const double X=1.04+1.62*U, Y=Side*(Joint(X)+.0029);
                return FVector(X,Y,Wing(X,Y)-.00035);
            },.0013,.0013);
            // Small access hatch in the rear shoulder.
            Tube(Trim,32,6,Color(0x37333b),[Side](double U) {
                const double X=1.295+.091*FMath::Sin(1.57*U);
                const double Y=Side*(.442-.032*U*U*U);
                return FVector(X,Y,Wing(X,Y)+.00035);
            },.00095,.0007);
        }

        auto Cowl=[](double Y){return FVector(1.185-.032*Y*Y,Y,-.4655-.128*Y*Y);};
        Sheet(Paint,14,90,Enamel,[&](double U,double V){
            const double T=1-U;
            return Cowl((V-.5)*1.62)+FVector(-T*.35,0,.032*T-.035*T*T);
        });
        Tube(Trim,112,16,Seal,[&](double U){return Cowl((U-.5)*1.62);},.0061,.0061);
    }

    static void Mirror(FMesh& Trim,FMesh& Glass,int Side)
    {
        const FVector C=Lens(Side);
        const FVector Axis=FVector(-1,-.072*Side,.074).GetSafeNormal();
        const FVector R=(Axis^Up).GetSafeNormal(), Z=R^Axis;
        const auto Black=Color(0x121216);
        auto Radial=[&](double U) {return R*FMath::Cos(2*UE_DOUBLE_PI*U)+Z*FMath::Sin(2*UE_DOUBLE_PI*U);};
        Sheet(Trim,72,12,Black,[&](double U,double V){
            const double Angle=2*UE_DOUBLE_PI*V;
            return C+Radial(U)*(.04525+.0020*FMath::Cos(Angle))+Axis*(.0027*FMath::Sin(Angle));
        });
        Sheet(Trim,72,18,Black,[&](double U,double V){
            const double Angle=V*UE_DOUBLE_PI*.5;
            return C+Radial(U)*(.04575*FMath::Cos(Angle))-Axis*(.038*FMath::Sin(Angle)+.001);
        });
        // Each lens uses its own live camera. Flip horizontal texture
        // coordinates exactly once: an outward object stays on its own side.
        for (int I=0;I<72;I++)
        {
            const double A=I/72.,B=A+1./72;
            for (int J=0;J<10;J++)
            {
                const double Inner=J*.1,Outer=Inner+.1;
                auto Disc=[&](double U,double V){
                    return C+.04395*V*Radial(U)+Axis*(.001+.0014*(1-V*V));
                };
                Glass.Quad(Disc(A,Inner),Disc(B,Inner),Disc(B,Outer),Disc(A,Outer),FLinearColor::White,Axis);
                auto UV=[&](double U,double V){
                    const double D=V*(.48+.02*V*V);
                    return FVector2D(.5-D*FMath::Cos(2*UE_DOUBLE_PI*U),.5-D*FMath::Sin(2*UE_DOUBLE_PI*U));
                };
                Glass.UV.Append({UV(A,Inner),UV(B,Inner),UV(B,Outer),UV(A,Outer)});
            }
        }
        const double X=1.92,Y=.553*Side;
        const FVector Foot(X,Y,Wing(X,Y));
        Tube(Trim,14,18,Color(0x242127),[&](double T){
            return FMath::Lerp(Foot-Up*.005,C-Axis*.016,T)+FVector(.006,-.008*Side,.006)*(4*T*(1-T));
        },.014,.0068);
        Tube(Trim,2,20,Black,[&](double U){return Foot+Up*(U-.5)*.011;},.018,.015);
    }

    void Build(FMesh& Paint,FMesh& Trim,FMesh (&Glass)[2])
    {
        Bonnet(Paint,Trim);
        Mirror(Trim,Glass[0],-1);
        Mirror(Trim,Glass[1],1);
    }
}
