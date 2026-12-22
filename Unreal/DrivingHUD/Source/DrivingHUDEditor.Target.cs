using UnrealBuildTool;
public class DrivingHUDEditorTarget : TargetRules
{
    public DrivingHUDEditorTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V7;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_8;
        ExtraModuleNames.Add("DrivingHUD");
    }
}
