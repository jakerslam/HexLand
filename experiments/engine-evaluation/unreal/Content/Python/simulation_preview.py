"""Local editor console helper. Requires run-bridge.sh on loopback."""
import json
import urllib.request
import urllib.error
import math
import unreal

BASE = "http://127.0.0.1:47933"
session_id = None
actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
assets = "/Game/Generated/Preview/"

def request(path, data):
    req = urllib.request.Request(BASE + path, json.dumps(data).encode(),
                                 {"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            return json.load(response)
    except urllib.error.HTTPError as exc:
        raise RuntimeError(exc.read().decode()) from exc

def position(x, y, z):
    return unreal.Vector(x * 100, -y * 100, z * 100)

def reconcile(data):
    # Only actors explicitly labeled by this helper are managed.
    existing = {a.get_actor_label(): a for a in actors.get_all_level_actors()
                if a.get_actor_label().startswith("HexSim_")}
    wanted = set()
    for item in data["structures"]:
        label = "HexSim_" + item["nodeId"]
        wanted.add(label)
        mesh_name = "city" if item["level"] == 2 else "village"
        mesh = unreal.load_asset(assets + mesh_name)
        if not mesh:
            raise RuntimeError("Missing mesh " + mesh_name)
        loc = position(item["x"], item["y"], item["z"])
        actor = existing.get(label)
        if not actor:
            actor = actors.spawn_actor_from_class(unreal.StaticMeshActor, loc)
            actor.set_actor_label(label)
        actor.set_actor_location(loc, False, False)
        actor.static_mesh_component.set_static_mesh(mesh)
        extent = mesh.get_bounds().box_extent
        factor = (105 if item["level"] == 2 else 72) / max(1, extent.x*2, extent.y*2, extent.z*2)
        actor.set_actor_scale3d(unreal.Vector(factor, factor, factor))
    for road in data["roads"]:
        label = "HexSim_road_" + road["connectionId"]
        wanted.add(label)
        a, b = road["from"], road["to"]
        loc = position((a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2 + .035)
        actor = existing.get(label)
        if not actor:
            actor = actors.spawn_actor_from_class(unreal.StaticMeshActor, loc)
            actor.set_actor_label(label)
        actor.set_actor_location(loc, False, False)
        actor.static_mesh_component.set_static_mesh(unreal.load_asset("/Engine/BasicShapes/Cube"))
        dx, dy = (b[0]-a[0])*100, -(b[1]-a[1])*100
        actor.set_actor_rotation(unreal.Rotator(0, math.degrees(math.atan2(dy, dx)), 0), False)
        actor.set_actor_scale3d(unreal.Vector(math.hypot(dx,dy)/100, .13, .04))
    for label, actor in existing.items():
        if label not in wanted:
            actors.destroy_actor(actor)

def start(seed=42851):
    global session_id
    data = request("/session", {"seed": seed})
    session_id = data["id"]
    reconcile(data)
    return actions()

def actions():
    if not session_id:
        raise RuntimeError("Call start first")
    return request("/actions", {"id": session_id})["actions"]

def submit(command):
    if not session_id:
        raise RuntimeError("Call start first")
    data = request("/command", {"id": session_id, "command": command})
    reconcile(data)
    return data
