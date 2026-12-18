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

test('expedition policy buys movement when useful and respects permanent sailing bonuses',()=>{
 let state=createExplorationScenario('explorersPirates',1,['a','b','c']);
 for(let i=0;i<150&&state.phase!=='movement';i++)state=stepExpeditionAI(state).state;
 assert.equal(state.phase,'movement');
 const view=explorationView(state,state.activePlayerId);
 assert.ok(view.ownWallet);
 view.ownWallet.resources.wool=1;
 for(const ship of Object.values(view.ships))if(ship.ownerId===state.activePlayerId)ship.moved=4;
 const boost=rankExpeditionActions(view).find(c=>c.type==='boost');
 assert.ok(boost&&boost.type==='boost');
 const ship=view.ships[boost.shipId]!;
 ship.boosted=true;
 const actions=rankExpeditionActions(view);
 assert.ok(actions.some(c=>c.type==='move'&&c.shipId===ship.id));
 assert.ok(!actions.some(c=>c.type==='boost'&&c.shipId===ship.id));
 ship.boosted=false;
 view.sites['test-spice']={kind:'spice',advantage:'swiftVoyage',remaining:1,friendId:state.activePlayerId};
 assert.ok(rankExpeditionActions(view).some(c=>c.type==='move'&&c.shipId===ship.id));
});
