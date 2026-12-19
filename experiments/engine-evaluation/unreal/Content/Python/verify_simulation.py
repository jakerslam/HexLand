"""Editor commandlet smoke test against the local TypeScript bridge."""
import sys
from pathlib import Path
import unreal
sys.path.insert(0,str(Path(__file__).resolve().parent))
import simulation_preview as sim
assert unreal.get_editor_subsystem(unreal.LevelEditorSubsystem).load_level('/Game/Generated/HexLandPreview')
actions=sim.start()
command=next(a for a in actions if a['type']=='upgrade')
before=sim.request('/snapshot',{'id':sim.session_id})
try:
    sim.submit({**command,'nodeId':'invalid'})
    raise AssertionError('Invalid upgrade accepted')
except RuntimeError:
    pass
assert sim.request('/snapshot',{'id':sim.session_id})==before
after=sim.submit(command)
node=command['nodeId']
old=next(s['level'] for s in before['structures'] if s['nodeId']==node)
new=next(s['level'] for s in after['structures'] if s['nodeId']==node)
assert new==old+1
labels={a.get_actor_label() for a in sim.actors.get_all_level_actors()}
assert 'HexSim_'+node in labels
unreal.log_warning('HEX_SIM_TEST passed: upgrade, rejection, actor reconciliation')
