import test from 'node:test';
import assert from 'node:assert/strict';
import {createExplorationScenario,explorationView,EXPLORATION_SCENARIOS,type ExplorationScenario} from '@hexlands/engine';
import {rankExpeditionActions,stepExpeditionAI} from '../src/exploration';

test('expedition policy is deterministic and consumes only the player projection',()=>{
 const s=createExplorationScenario('explorersPirates',42,['a','b','c']);
 const view=explorationView(s,'a'),original=structuredClone(view);
 assert.deepEqual(rankExpeditionActions(view),rankExpeditionActions(structuredClone(view)));
 assert.deepEqual(view,original);
 assert.ok(!('concealed' in view.board));assert.ok(!('randomSeed' in view));
 const step=stepExpeditionAI(s);assert.ok(step.command);assert.notDeepEqual(step.state,s);
});
test('computer completes setup and takes legal turns in every scenario',()=>{
 for(const scenario of Object.keys(EXPLORATION_SCENARIOS) as ExplorationScenario[]){
  let s=createExplorationScenario(scenario,42,['a','b','c']);
  for(let i=0;i<150&&s.turnNumber<3;i++){
   const step=stepExpeditionAI(s);assert.equal(step.error,undefined,`${scenario}: ${step.error}`);s=step.state;
  }
  assert.ok(s.turnNumber>=3,scenario);
 }
});
