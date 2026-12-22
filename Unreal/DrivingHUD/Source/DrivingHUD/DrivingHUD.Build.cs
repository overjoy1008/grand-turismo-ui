using UnrealBuildTool;
public class DrivingHUD : ModuleRules
{
    public DrivingHUD(ReadOnlyTargetRules target) : base(target)
    {
        PCHUsage = PCHUsageMode.NoPCHs;
        PublicDependencyModuleNames.AddRange(new[] {"Core","CoreUObject","Engine","InputCore"});
        PrivateDependencyModuleNames.AddRange(new[] {"WebBrowser","Slate","SlateCore","Json","ProceduralMeshComponent"});
    }
}
