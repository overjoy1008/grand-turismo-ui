using UnrealBuildTool;
public class DrivingHUDTarget : TargetRules
{
    public DrivingHUDTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V7;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_8;
        ExtraModuleNames.Add("DrivingHUD");
    }
}
