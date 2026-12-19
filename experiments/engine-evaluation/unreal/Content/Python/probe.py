"""Run in Unreal Editor after build_benchmark.py and with run-bridge.sh running.
Editor API usage is unverified until Unreal is installed.
"""
import json
import urllib.request
import unreal

def post(path, data):
    request = urllib.request.Request(
        'http://127.0.0.1:47933' + path,
        data=json.dumps(data).encode(),
        headers={'Content-Type': 'application/json'},
        method='POST')
    with urllib.request.urlopen(request, timeout=15) as response:
        return json.load(response)

session = post('/session', {'seed': 42851})
actions = post('/actions', {'id': session['id']})['actions']
if not actions:
    raise RuntimeError('No legal upgrade in fixture')
command = actions[0]
before = next(s for s in session['structures'] if s['nodeId'] == command['nodeId'])
result = post('/command', {'id': session['id'], 'command': command})
after = next(s for s in result['structures'] if s['nodeId'] == command['nodeId'])
assert after['level'] == before['level'] + 1
mesh = unreal.load_asset('/Game/Generated/city')
if not mesh:
    raise RuntimeError('Import benchmark assets first')
actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
actor = actors.spawn_actor_from_class(unreal.StaticMeshActor, unreal.Vector(after['x']*100, -after['y']*100, after['z']*100))
actor.static_mesh_component.set_static_mesh(mesh)
unreal.log('Authoritative upgrade reflected in editor: ' + after['nodeId'])
