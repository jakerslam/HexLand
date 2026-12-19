using UnrealBuildTool;
public class HexLandLabEditorTarget : TargetRules
{
    public HexLandLabEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V8;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("HexLandLab");
    }
}
