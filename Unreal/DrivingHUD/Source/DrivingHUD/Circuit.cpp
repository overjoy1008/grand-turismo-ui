#include "Circuit.h"
#include "DrivingMode.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Engine/DirectionalLight.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Materials/MaterialInterface.h"
#include "ProceduralMeshComponent.h"

using namespace Circuit;

int FMesh::Quad(FVector A, FVector B, FVector C, FVector D, FLinearColor Tint, FVector N)
{
    const int I=Vertices.Num();
    Vertices.Append({A*100,B*100,C*100,D*100});
    if (N.IsNearlyZero()) N=FVector::CrossProduct(B-A,D-A).GetSafeNormal();
    Triangles.Append({I,I+2,I+1,I,I+3,I+2});
    for (int J=0;J<4;J++) {Normals.Add(N); Colors.Add(Tint);}
    return I;
}

void FMesh::Box(FVector C, FVector X, FVector Y, FVector Z, FLinearColor Tint)
{
    auto Face=[&](FVector W,FVector U,FVector V) {
        Quad(C+W-U-V,C+W+U-V,C+W+U+V,C+W-U+V,Tint);
        Quad(C-W-U-V,C-W-U+V,C-W+U+V,C-W+U-V,Tint);
    };
    Face(Z,X,Y); Face(X,Y,Z); Face(Y,Z,X);
}

void FMesh::Beam(FVector A, FVector B, double R, FLinearColor Tint)
{
    FVector U,V;
    (B-A).GetSafeNormal().FindBestAxisVectors(U,V);
    Box((A+B)*.5,U*R,V*R,(B-A)*.5,Tint);
}

UProceduralMeshComponent* FMesh::Upload(AActor* Owner, FName Name, const TCHAR* Material, bool Shadows)
{
    const FString Ref=Material[0]=='/' ? FString(Material) :
        FString::Printf(TEXT("/Game/Circuit/M_%s.M_%s"),Material,Material);
    auto* Mat=LoadObject<UMaterialInterface>(nullptr,*Ref);
    checkf(Mat,TEXT("Missing circuit material %s"),*Ref);
    // Block only for the circuit materials on first use, before the countdown.
    Mat->EnsureIsComplete();
    auto* Mesh=NewObject<UProceduralMeshComponent>(Owner,Name);
    if (!Owner->GetRootComponent()) Owner->SetRootComponent(Mesh);
    else Mesh->SetupAttachment(Owner->GetRootComponent());
    Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Mesh->SetCastShadow(Shadows);
    Mesh->SetCanEverAffectNavigation(false);
    Mesh->SetMaterial(0,Mat);
    Mesh->CreateMeshSection_LinearColor(0,Vertices,Triangles,Normals,UV,Line,{},{},Colors,{},false,false);
    Mesh->RegisterComponent();
    UE_LOG(LogTemp,Display,TEXT("Circuit %s %d triangles"),*Name.ToString(),Triangles.Num()/3);
    *this=FMesh{};
    return Mesh;
}

// Approximate the grades from the horizon in the bonnet footage. Keep both
// sides of the timing line flat. Smoothstep keeps the camera tangent continuous.
static double Elevation(double S)
{
    constexpr double Hills[][2]={{0,0},{85,0},{180,1.3},{206,1.3},{317,-2.3},
        {361,-2.2},{457,1.5},{541,6.4},{647,5.3},{731,8.7},{797,8.5},
        {923,1.6},{978,1.1},{1058,2.6},{1150,0},{1240,0}};
    for (int I=1;I<UE_ARRAY_COUNT(Hills);I++)
    {
        const auto &A=Hills[I-1], &B=Hills[I];
        if (S<=B[0]) return FMath::Lerp(A[1],B[1],FMath::SmoothStep(A[0],B[0],S));
    }
    return 0;
}

bool FCircuit::Create(UWorld* World, const TArray<double>& Heading, const TArray<FString>& Profile)
{
    if (Heading.Num()!=Length || Profile.Num()!=3*Length+2) return false;
    RedAt=FCString::Atoi(*Profile[3*Length]);
    GreenAt=FCString::Atoi(*Profile[3*Length+1]);
    FVector Pos=FVector::ZeroVector;
    for (int I=0;I<Length;I++)
    {
        const double A=Heading[I], B=I+1==Length?2*UE_DOUBLE_PI:Heading[I+1];
        Pos.Z=Elevation(I);
        Route.Add({Pos, FVector(-FMath::Sin(A),FMath::Cos(A),0), FCString::Atod(*Profile[3*I]),
            FCString::Atod(*Profile[3*I+1]), FCString::Atoi(*Profile[3*I+2])});
        Pos+=FVector(FMath::Cos((A+B)*.5),FMath::Sin((A+B)*.5),0);
    }
    // The fitted headings do not integrate to zero. Absorb the drift on
    // the back of the course so the start and the last straight meet exactly.
    for (int I=0;I<Length;I++)
    {
        Route[I].Center-=Pos*FMath::SmoothStep(150.,1100.,double(I));
        const double Crossfall=FMath::Clamp((Heading[I]-Heading[(I+1)%Length])*1.15,-.045,.045);
        Route[I].Right.Z=I==Length-1 ? 0 : Crossfall;
    }

    AActor* Owner=World->SpawnActor<AActor>();
    FBuilder Builder{Owner,*this};
    Builder.Surface();
    Builder.Roadside();
    Builder.Pits();
    Builder.Landscape();

    auto* Sun=World->SpawnActor<ADirectionalLight>();
    Sun->GetLightComponent()->SetMobility(EComponentMobility::Movable);
    auto* Light=CastChecked<UDirectionalLightComponent>(Sun->GetLightComponent());
    Light->SetIntensity(4.8f);
    Light->SetLightColor(FLinearColor(1.f,.914f,.803f));
    Light->SetDynamicShadowDistanceMovableLight(17000);
    Light->SetDynamicShadowCascades(4);
    Sun->SetActorRotation(FRotator(-34,79,0));

    Camera=World->SpawnActor<ACameraActor>();
    auto* Lens=Camera->GetCameraComponent();
    Lens->SetConstraintAspectRatio(true);
    Lens->SetAspectRatio(16.f/9);
    Lens->SetFieldOfView(75.49f);
    Lens->PostProcessSettings.bOverride_AutoExposureBias=true;
    Lens->PostProcessSettings.AutoExposureBias=0;
    auto* PC=World->GetFirstPlayerController();
    PC->bAutoManageActiveCameraTarget=false;
    PC->SetViewTarget(Camera.Get());
    return true;
}

FVector FCircuit::At(double S,double X,double H) const
{
    const int I=FMath::FloorToInt(S);
    const int Index=(I%Length+Length)%Length;
    const auto &A=Route[Index], &B=Route[(Index+1)%Length];
    return FMath::Lerp(A.Center+A.Right*X,B.Center+B.Right*X,S-I)+FVector(0,0,H);
}

void FCircuit::Follow(const FDriveSession& Car) const
{
    const double S=Car.Station, X=Car.Offset;
    const double D=S-Length*FMath::RoundToDouble(S/Length);
    const double Motion=FMath::Min(1.,Car.V*.06);
    const double Bounce=Motion*(FMath::Sin(2*S)+.4*FMath::Sin(3.4*S));
    const double Shift=4+26*FMath::Exp(-FMath::Pow(D/73.,4.))+23*FMath::Exp(-FMath::Square((D-495)/64.));
    const double Pitch=Motion*(12*Car.Brake-4*Car.Accel);
    FRotator Rotation=(At(S+2)-At(S-2)).Rotation();
    Rotation.Yaw+=FMath::RadiansToDegrees(Car.Yaw);
    Rotation.Pitch+=FMath::RadiansToDegrees(FMath::Atan((Shift-Pitch+Bounce)/1240.));
    Rotation.Roll=FMath::RadiansToDegrees((At(S,1)-At(S)).Z)*-.72;
    Camera->SetActorLocationAndRotation(At(S,X,1.52+.003*Bounce)*100,Rotation);
    const int Frame=Car.Frame-1;
    Red->SetVisibility(Frame>=RedAt && Frame<GreenAt);
    Green->SetVisibility(Frame>=GreenAt && Frame<630);
}
