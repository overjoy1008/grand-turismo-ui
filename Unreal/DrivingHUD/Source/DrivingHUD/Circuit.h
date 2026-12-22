#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Math/RandomStream.h"

class ACameraActor;
class UProceduralMeshComponent;
struct FDriveSession;

// Distances stay in metres up to the boundary with Unreal (centimetres).
struct FCircuit
{
    static constexpr int Length=1240;
    struct FSample
    {
        FVector Center, Right;
        double RubberLine, RubberWeight;
        int Edges;
    };
    TArray<FSample> Route;
    int RedAt=0, GreenAt=0;
    TWeakObjectPtr<ACameraActor> Camera;
    TWeakObjectPtr<UProceduralMeshComponent> Red, Green;

    bool Create(UWorld* World, const TArray<double>& Heading, const TArray<FString>& Profile);
    FVector At(double S, double Side=0, double Height=0) const;
    void Follow(const FDriveSession& Car) const;
};

namespace Circuit
{
    inline FLinearColor Color(uint32 RGB, float Intensity=1)
    {
        auto C=FLinearColor::FromSRGBColor(FColor(RGB>>16,(RGB>>8)&255,RGB&255));
        return FLinearColor(C.R*Intensity,C.G*Intensity,C.B*Intensity);
    }

    // Batch by material and feature, not one actor per kerbstone or tree.
    struct FMesh
    {
        TArray<FVector> Vertices, Normals;
        TArray<int32> Triangles;
        TArray<FVector2D> UV, Line;
        TArray<FLinearColor> Colors;
        int Quad(FVector A, FVector B, FVector C, FVector D, FLinearColor Tint, FVector Normal=FVector::ZeroVector);
        void Box(FVector Center, FVector X, FVector Y, FVector Z, FLinearColor Tint);
        void Beam(FVector A, FVector B, double Radius, FLinearColor Tint);
        UProceduralMeshComponent* Upload(AActor* Owner, FName Name, const TCHAR* Material, bool Shadows=true);
    };

    struct FBuilder
    {
        AActor* Owner;
        FCircuit& Path;
        FRandomStream Random{410};
        FVector P(double S, double X=0, double H=0) const {return Path.At(S,X,H);}
        FVector Along(double S) const {return (P(S+.5)-P(S-.5)).GetSafeNormal();}
        double Range(double Low, double High) const {return Random.FRandRange(Low,High);}
        void Surface();
        void Roadside();
        void Pits();
        void Landscape();
    };
}
