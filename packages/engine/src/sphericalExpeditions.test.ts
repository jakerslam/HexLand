import test from 'node:test';
import assert from 'node:assert/strict';
import {createExplorationScenario,explorationView,expeditionSetupTargets,dispatchExpedition,replayExpedition,
 type ExplorationScenario,type ExpeditionState} from './index';
test('all expedition scenarios retain hidden information and deterministic replay on a sphere',()=>{
 for(const scenario of ['landHo','pirateLairs','fish','spices','explorersPirates'] as ExplorationScenario[]){
  const sphericalWorld={seed:456,resolution:4,radiusMeters:1000000,centerCellId:'s:4:42'};
  const initial=createExplorationScenario(scenario,123,['p1','p2','p3'],sphericalWorld);
  const flat=createExplorationScenario(scenario,123,['p1','p2','p3']);
  assert.equal(Object.keys(initial.sphericalRegion!.tileToCell).length,
   Object.keys(initial.board.known).length+Object.keys(initial.board.concealed).length);
  const unbound=structuredClone(initial);delete unbound.sphericalRegion;
  assert.deepEqual(unbound,flat);
  assert.deepEqual(explorationView(initial,'p1'),explorationView(flat,'p1'));
  const step=initial.setup!.queue[initial.setup!.index]!;
  const targetId=expeditionSetupTargets(initial)[0]!;
  const command={type:'setupPlace' as const,playerId:step.playerId,kind:step.kind,targetId};
  const result=dispatchExpedition(initial,command);
  assert.ok(result.ok);
  const restored=replayExpedition({scenario,seed:123,players:initial.players,commands:[command],sphericalWorld});
  assert.deepEqual(restored,result.state);
  const saved=JSON.parse(JSON.stringify(result.state)) as ExpeditionState;
  assert.deepEqual(saved.sphericalRegion,initial.sphericalRegion);
 }
});
