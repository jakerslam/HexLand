using UnrealBuildTool;
public class HexLandLabTarget : TargetRules
{
    public HexLandLabTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V8;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("HexLandLab");
    }
}
