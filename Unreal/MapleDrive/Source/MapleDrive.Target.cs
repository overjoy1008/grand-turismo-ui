using UnrealBuildTool;

public class MapleDriveTarget : TargetRules
{
    public MapleDriveTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V7;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_8;
        ExtraModuleNames.Add("MapleDrive");
    }
}
