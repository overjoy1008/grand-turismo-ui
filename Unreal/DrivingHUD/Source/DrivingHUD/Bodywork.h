#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"

struct FCircuit;
struct FDriveSession;
class USceneCaptureComponent2D;
class USceneCaptureComponentCube;

// Independent of the HUD. Components live on the car actor, including the
// render targets for the environment probe and both rear views.
struct FBodywork
{
    TWeakObjectPtr<AActor> Car;
    TWeakObjectPtr<USceneCaptureComponentCube> Surround;
    TWeakObjectPtr<USceneCaptureComponent2D> Mirrors[2];
    int LastSignal=-1;
    void Create(UWorld* World);
    void Update(const FCircuit& Track, const FDriveSession& State);
};
