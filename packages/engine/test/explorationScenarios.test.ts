import test from 'node:test';
import assert from 'node:assert/strict';
import {createExplorationScenario,dispatchExpedition,expeditionSetupTargets,explorationView,EXPLORATION_SCENARIOS,type ExplorationScenario} from '../src/index';

test('Council deliveries use only the two marked opposite coastal anchors',()=>{
 for(const scenario of ['fish','spices','explorersPirates'] as const){
  const state=createExplorationScenario(scenario,42,['a','b']);
  assert.deepEqual([...state.councilDockNodeIds].sort(),['v:-2,6','v:2,6']);
  for(const id of state.councilDockNodeIds)assert.ok(state.board.corners[id]);
 }
 for(const scenario of ['landHo','pirateLairs'] as const)
  assert.deepEqual(createExplorationScenario(scenario,42,['a','b']).councilDockNodeIds,[]);
});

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

test('Land Ho uses the printed harbor, settlement, road and ship positions',async()=>{
 const {expeditionSetupTargets}=await import('../src/explorationTransport');
 for(const count of [3,4]){
  let s=createExplorationScenario('landHo',42,['a','b','c','d'].slice(0,count));
  const expectedHarbors=['v:-7,5','v:7,5','v:-2,4','v:2,4'].slice(0,count);
  const expectedSettlements=['v:7,3','v:-7,3','v:-2,0','v:1,1'].slice(0,count);
  while(s.phase==='setup'){
   const step=s.setup!.queue[s.setup!.index]!,targets=expeditionSetupTargets(s);
   assert.equal(targets.length,1);
   if(step.kind==='harbor')assert.equal(targets[0],expectedHarbors[s.players.indexOf(step.playerId)]);
   if(step.kind==='settlement')assert.equal(targets[0],expectedSettlements[s.players.indexOf(step.playerId)]);
   const alternative=Object.keys(s.board.corners).find(id=>id!==targets[0])!;
   const rejected=dispatchExpedition(s,{type:'setupPlace',playerId:step.playerId,kind:step.kind,targetId:alternative});
   assert.equal(rejected.ok,false);
   const result=dispatchExpedition(s,{type:'setupPlace',playerId:step.playerId,kind:step.kind,targetId:targets[0]!});
   assert.ok(result.ok);s=result.state;
  }
  assert.equal(s.phase,'awaitRoll');
 }
 const free=createExplorationScenario('pirateLairs',42,['a','b','c']);
 assert.ok(expeditionSetupTargets(free).length>1);
});

test('two players leave two neutral colors as starting obstacles without ships',()=>{
 for(const scenario of Object.keys(EXPLORATION_SCENARIOS) as ExplorationScenario[]){
  let s=createExplorationScenario(scenario,42,['a','b']);
  while(s.phase==='setup'){
   assert.ok(s.players.includes(s.activePlayerId),'Neutral setup must be automatic');
   const step=s.setup!.queue[s.setup!.index]!,targetId=expeditionSetupTargets(s)[0];
   assert.ok(targetId,`${scenario}: ${step.kind}`);
   const result=dispatchExpedition(s,{type:'setupPlace',playerId:step.playerId,kind:step.kind,targetId});
   assert.ok(result.ok);s=result.state;
  }
  const neutral=s.setup!.neutralPlayerIds!;
  assert.equal(neutral.length,2);
  for(const id of neutral){
   assert.equal(Object.values(s.harbors).filter(h=>h.ownerId===id).length,1);
   assert.equal(Object.values(s.settlements).filter(h=>h.ownerId===id).length,1);
   assert.equal(Object.values(s.roads).filter(owner=>owner===id).length,1);
   assert.equal(Object.values(s.ships).filter(ship=>ship.ownerId===id).length,0);
  }
  assert.equal(Object.keys(s.ships).length,2);
  const result=dispatchExpedition(s,{type:'rollProduction',playerId:s.activePlayerId});
  assert.ok(result.ok,result.ok?'':result.reason);
 }
});
