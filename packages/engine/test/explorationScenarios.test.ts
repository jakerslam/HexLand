import test from 'node:test';
import assert from 'node:assert/strict';
import {createExplorationScenario,dispatchExpedition,explorationView,EXPLORATION_SCENARIOS,type ExplorationScenario} from '../src/index';

test('scenario layouts have the expected missions, hidden slots and deterministic setup',()=>{
 const expected:Record<ExplorationScenario,[number,number,number,number]>={
  landHo:[16,0,0,0],pirateLairs:[22,6,0,0],fish:[22,5,5,0],spices:[26,0,6,6],explorersPirates:[32,6,6,6]
 };
 for(const scenario of Object.keys(EXPLORATION_SCENARIOS) as ExplorationScenario[]){
  for(const seed of [1,42,987]){
   const s=createExplorationScenario(scenario,seed,['a','b','c','d']);
   assert.deepEqual(s,createExplorationScenario(scenario,seed,['a','b','c','d']));
   const sites=Object.values(s.sites);
   assert.deepEqual([Object.keys(s.board.concealed).length,sites.filter(x=>x.kind==='lair').length,
    sites.filter(x=>x.kind==='fish').length,sites.filter(x=>x.kind==='spice').length],expected[scenario]);
   const view=explorationView(s,'a');assert.equal(Object.keys(view.sites).length,0);
   assert.equal(s.phase,'setup');assert.equal(s.setup!.harborCandidates.length,14);
  }
 }
});
test('three- and four-player setup can finish in every scenario',()=>{
 for(const scenario of Object.keys(EXPLORATION_SCENARIOS) as ExplorationScenario[])for(const count of [3,4]){
  let s=createExplorationScenario(scenario,33,['a','b','c','d'].slice(0,count));
  while(s.phase==='setup'){
   const step=s.setup!.queue[s.setup!.index]!;
   const targets=step.kind==='road'||step.kind==='ship'?Object.keys(s.board.routes):Object.keys(s.board.corners);
   let placed=false;
   for(const targetId of targets){
    const result=dispatchExpedition(s,{type:'setupPlace',playerId:step.playerId,kind:step.kind,targetId});
    if(result.ok){s=result.state;placed=true;break;}
   }
   assert.ok(placed,`No placement for ${scenario} ${step.kind}`);
  }
  assert.equal(s.phase,'awaitRoll');assert.equal(Object.keys(s.harbors).length,count);
  assert.equal(Object.keys(s.settlements).length,count);assert.equal(Object.keys(s.ships).length,count);
  assert.equal(Object.values(s.cargo).filter(c=>c.kind==='settler').length,count);
 }
});
