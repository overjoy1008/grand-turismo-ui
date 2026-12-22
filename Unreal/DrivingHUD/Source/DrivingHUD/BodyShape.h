#pragma once

#include "Circuit.h"

namespace BodyShape
{
    // The lens centres are 1.92 m ahead of the fixed bonnet camera.
    inline FVector Lens(int Side) { return FVector(1.92, Side*.634, -.556); }
    void Build(Circuit::FMesh& Paint, Circuit::FMesh& Trim, Circuit::FMesh (&Glass)[2]);
}
