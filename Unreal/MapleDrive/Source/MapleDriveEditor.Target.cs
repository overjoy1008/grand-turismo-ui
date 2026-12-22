using UnrealBuildTool;

public class MapleDriveEditorTarget : TargetRules
{
    public MapleDriveEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V7;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_8;
        ExtraModuleNames.Add("MapleDrive");
    }
}
