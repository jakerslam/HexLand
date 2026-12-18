import test from 'node:test';
import assert from 'node:assert/strict';
import {createExplorationScenario,dispatchExpedition,expeditionSetupTargets,replayExpedition,type ExpeditionReplay} from '../src/index';

test('a legacy expedition can record and replay from its restored position',()=>{
 const initial=createExplorationScenario('landHo',213,['p1','p2','p3']);
 const step=initial.setup!.queue[initial.setup!.index]!;
 const first={type:'setupPlace' as const,playerId:step.playerId,kind:step.kind,targetId:expeditionSetupTargets(initial)[0]!};
 const placed=dispatchExpedition(initial,first);if(!placed.ok)throw Error(placed.reason);
 const restored=placed.state,next=restored.setup!.queue[restored.setup!.index]!;
 const command={type:'setupPlace' as const,playerId:next.playerId,kind:next.kind,targetId:expeditionSetupTargets(restored)[0]!};
 const advanced=dispatchExpedition(restored,command);if(!advanced.ok)throw Error(advanced.reason);
 const replay:ExpeditionReplay={scenario:'landHo',seed:213,players:restored.players,initialState:restored,partial:true,commands:[command]};
 assert.deepEqual(replayExpedition(JSON.parse(JSON.stringify(replay))),JSON.parse(JSON.stringify(advanced.state)));
});
