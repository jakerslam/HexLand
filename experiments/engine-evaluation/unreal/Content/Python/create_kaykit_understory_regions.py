"""Add KayKit understory PCG to copies of generated Classic regions 456/789."""
import json
import os
import unreal
from pathlib import Path

project = Path(unreal.Paths.project_dir()).resolve()
fbx_dir = Path(os.environ["HEX_UNDERSTORY_FBX_DIR"]).resolve()
editor = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
tools = unreal.AssetToolsHelpers.get_asset_tools()
models = {}
destination = "/Game/Tournament/Acquired/KayKitUnderstory"

for name in ("Bush_4_A_Color1", "Grass_2_A_Color1", "Rock_4_A_Color1"):
    asset_path = destination + "/" + name
    if not unreal.EditorAssetLibrary.does_asset_exist(asset_path):
        task = unreal.AssetImportTask()
        task.filename = str(fbx_dir / (name + ".fbx"))
        task.destination_path = destination
        task.destination_name = name
        task.automated = True
        task.save = True
        options = unreal.FbxImportUI()
        options.import_mesh = True
        options.import_as_skeletal = False
        options.import_animations = False
        options.import_materials = True
        options.import_textures = True
        task.options = options
        tools.import_asset_tasks([task])
    models[name] = unreal.load_asset(asset_path)
    assert isinstance(models[name], unreal.StaticMesh), asset_path

graph_folder = "/Game/Tournament/PCG"
graph_path = graph_folder + "/KayKitUnderstoryGraph"
if unreal.EditorAssetLibrary.does_asset_exist(graph_path):
    assert unreal.EditorAssetLibrary.delete_asset(graph_path)
graph = tools.create_asset("KayKitUnderstoryGraph", graph_folder, unreal.PCGGraph, None)
assert graph
query, query_settings = graph.add_node_of_type(unreal.PCGWorldRayHitSettings)
query_params = query_settings.get_editor_property("query_params")
query_params.set_editor_property("trace_complex", True)
query_params.set_editor_property("actor_tag_filter", unreal.PCGWorldQueryFilter.REQUIRE)
query_params.set_editor_property("actor_tags_list", "HexForestSurface")
query_settings.set_editor_property("query_params", query_params)
merge, _ = graph.add_node_of_type(unreal.PCGMergeSettings)

def sampler(mesh_name, density, extents):
    node, settings = graph.add_node_of_type(unreal.PCGSurfaceSamplerSettings)
    settings.set_editor_property("points_per_squared_meter", density)
    settings.set_editor_property("point_extents", unreal.Vector(extents, extents, 150))
    spawner, spawn_settings = graph.add_node_of_type(unreal.PCGStaticMeshSpawnerSettings)
    spawn_settings.set_mesh_selector_type(unreal.PCGMeshSelectorWeighted)
    selector = spawn_settings.get_editor_property("mesh_selector_parameters")
    entry = unreal.PCGMeshSelectorWeightedEntry()
    desc = entry.get_editor_property("descriptor")
    desc.set_editor_property("static_mesh", models[mesh_name])
    entry.set_editor_property("descriptor", desc)
    entry.set_editor_property("weight", 1.0)
    selector.set_editor_property("mesh_entries", [entry])
    assert graph.add_edge(query, "Out", node, "Surface")
    assert graph.add_edge(node, "Out", spawner, "In")
    assert graph.add_edge(spawner, "Out", merge, "In")

sampler("Grass_2_A_Color1", 0.055, 45)
sampler("Bush_4_A_Color1", 0.035, 80)
sampler("Rock_4_A_Color1", 0.012, 110)
assert graph.add_edge(merge, "Out", graph.get_output_node(), "Out")
unreal.EditorAssetLibrary.save_loaded_asset(graph)

counts_by_seed = {}
region_bounds = {}
pending_components = []
for seed in (int(os.environ.get("HEX_UNDERSTORY_SEED", "456")),):
    source = f"/Game/Tournament/PCG/Region{seed}/WoodlandRegion"
    target = f"/Game/Tournament/Island_kaykit_understory_{seed}"
    assert unreal.EditorAssetLibrary.does_asset_exist(source), source
    if not unreal.EditorAssetLibrary.does_asset_exist(target):
        assert unreal.EditorAssetLibrary.duplicate_asset(source, target)
        assert unreal.EditorAssetLibrary.save_asset(target)
    assert editor.load_level(target)
    world_settings = unreal.EditorLevelLibrary.get_editor_world().get_world_settings()
    capture_mode = unreal.load_class(None, "/Script/HexLandLab.HexTournamentMode")
    if capture_mode:
        world_settings.set_editor_property("default_game_mode", capture_mode)

    region_actor = None
    forest_surface = None
    for actor in actors.get_all_level_actors():
        label = actor.get_actor_label()
        if label.startswith("Authoritative Classic region seed "):
            region_actor = actor
        elif label == "Forest cells for PCG sampling":
            forest_surface = actor
    assert region_actor and forest_surface
    origin, extent = region_actor.get_actor_bounds(False)
    terrain_material = unreal.load_asset("/Game/Tournament/Materials/M_IslandTerrainV3")
    if terrain_material:
        terrain_mesh_component = region_actor.get_component_by_class(unreal.StaticMeshComponent)
        if terrain_mesh_component:
            terrain_mesh_component.set_material(0, terrain_material)
    for existing in list(actors.get_all_level_actors()):
        if existing.get_actor_label() == "Generated region surrounding water":
            actors.destroy_actor(existing)
    plane = unreal.load_asset("/Engine/BasicShapes/Plane")
    water_material = unreal.load_asset("/Game/HexLand/WaterStudy/M_ocean_coastal")
    if plane and water_material:
        water = actors.spawn_actor_from_class(
            unreal.StaticMeshActor,
            unreal.Vector(0, 0, min(origin.z - extent.z - 20, -20)),
        )
        water.set_actor_label("Generated region surrounding water")
        water.static_mesh_component.set_static_mesh(plane)
        water.static_mesh_component.set_material(0, water_material)
        water.set_actor_scale3d(unreal.Vector(250, 250, 1))
    for existing in list(actors.get_all_level_actors()):
        if existing.get_actor_label() == "KayKit understory, seed " + str(seed):
            actors.destroy_actor(existing)
    volume = actors.spawn_actor_from_class(unreal.PCGVolume, unreal.Vector())
    volume.set_actor_label("KayKit understory, seed " + str(seed))
    origin, extent = region_actor.get_actor_bounds(False)
    region_bounds[str(seed)] = {
        "originCm": [origin.x, origin.y, origin.z],
        "extentCm": [extent.x, extent.y, extent.z],
    }
    _, volume_extent = volume.get_actor_bounds(False)
    volume.set_actor_scale3d(unreal.Vector(
        extent.x / max(volume_extent.x, 1),
        extent.y / max(volume_extent.y, 1),
        max(extent.z, 1000) / max(volume_extent.z, 1),
    ))
    volume.set_actor_location(origin, False, False)
    volume_origin, actual_extent = volume.get_actor_bounds(False)
    scale = volume.get_actor_scale3d()
    volume.set_actor_scale3d(unreal.Vector(
        scale.x * extent.x / max(actual_extent.x, 0.01),
        scale.y * extent.y / max(actual_extent.y, 0.01),
        scale.z * max(extent.z, 1000) / max(actual_extent.z, 0.01),
    ))
    volume_origin, _ = volume.get_actor_bounds(False)
    volume.set_actor_location(volume.get_actor_location() + origin - volume_origin, False, False)
    component = volume.get_component_by_class(unreal.PCGComponent)
    assert component
    component.set_graph(graph)
    component.set_editor_property("seed", seed)
    component.call_method("GenerateLocal", args=(True,))

    pending_components.append((str(seed), component))

_kaykit_elapsed = 0.0
def finish_when_generated(dt):
    # PCG runs over editor ticks. Allow the queued graph to settle before inspection.
    global _kaykit_elapsed
    _kaykit_elapsed += dt
    if _kaykit_elapsed < 8.0:
        return
    counts_by_seed.clear()
    seed, _component = pending_components[0]
    counts = {}
    for actor in actors.get_all_level_actors():
        for mesh_component in actor.get_components_by_class(unreal.InstancedStaticMeshComponent):
            mesh = mesh_component.get_editor_property("static_mesh")
            if mesh:
                counts[mesh.get_name()] = counts.get(mesh.get_name(), 0) + mesh_component.get_instance_count()
    counts_by_seed[seed] = counts
    unreal.EditorAssetLibrary.save_loaded_asset(graph)
    unreal.EditorLoadingAndSavingUtils.save_dirty_packages(True, True)
    out = project / "Saved" / f"kaykit-understory-region-{seed}.json"
    out.write_text(json.dumps(counts_by_seed, indent=2) + "\n")
    handle = globals().get("_kaykit_tick_handle")
    if handle is not None:
        unreal.unregister_slate_post_tick_callback(handle)
    unreal.log("HEX_KAYKIT_UNDERSTORY_REGIONS " + json.dumps({"counts": counts_by_seed, "bounds": region_bounds}))
    return

_kaykit_tick_handle = unreal.register_slate_post_tick_callback(finish_when_generated)
