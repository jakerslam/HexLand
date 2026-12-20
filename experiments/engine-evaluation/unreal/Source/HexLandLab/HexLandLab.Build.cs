using UnrealBuildTool;
public class HexLandLab : ModuleRules
{
    public HexLandLab(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "InputCore", "HTTP", "Json", "ProceduralMeshComponent", "GameplayAbilities", "GameplayTags", "GameplayTasks" });
    }
}
