import {createExplorationScenario} from '../src/explorationScenarios';
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, seededRandom, type HexTile } from '@hexlands/world';
import { createExplorationBoard, expeditionSailingPaths, expeditionSetupTargets, createExpeditionState, dispatchExpedition, explorationView, EXPLORATION_SCENARIOS,
  type ExpeditionCommand, type ExpeditionState } from '../src/explorationTransport';
import {createMissionTrack,missionPoints} from '../src/explorationMissions';

function fixture(){
 const world=generateWorld(42,2,{terrainCounts:{lake:19},productivityWeights:{6:1}});
 const land=(id:string,terrainId:HexTile['terrainId'])=>{
  const t=world.tiles[id]!;t.terrainId=terrainId;t.numberToken=6;t.deposits=[{id:id+':deposit',resourceId:'wood',productivity:6}];
 };
 land('0,0','forest');land('1,0','forest');land('-2,0','forest');
 const board=createExplorationBoard(world,{'1,0':'moon'},{moon:[8],sun:[]},7);
 const points=(r:string)=>board.routes[r]!.ends.some(n=>board.corners[n]?.tiles.includes('1,0'));
 const edges=Object.values(board.routes);
 const pair=edges.flatMap(a=>edges.filter(b=>a.id!==b.id&&a.ends.some(n=>b.ends.includes(n))&&!points(a.id)&&points(b.id))
  .map(b=>({a,b}))).find(({a})=>a.ends.some(n=>board.corners[n]?.tiles.includes('0,0')));
 assert.ok(pair);
 const node=pair.a.ends.find(n=>board.corners[n]?.tiles.includes('0,0'))!;
 const wallet=()=>({resources:{wood:5,brick:5,ore:5,wheat:5,wool:5},gold:2});
 const state=createExpeditionState({scenario:'landHo',startPhase:'tradeBuild',board,players:['p1','p2','p3'],wallets:{p1:wallet(),p2:wallet(),p3:wallet()},
  goldSupply:50,harbors:[{id:'h1',ownerId:'p1',nodeId:node}],ships:[{id:'s1',ownerId:'p1',routeId:pair.a.id,moved:0,boosted:false,stopped:false}],
  cargo:[{id:'settler1',kind:'settler',ownerId:'p1',location:{kind:'harbor',id:'h1'}}]});
 return {state,from:pair.a.id,to:pair.b.id,node};
}
function run(state:ExpeditionState,command:ExpeditionCommand){
 const result=dispatchExpedition(state,command);assert.equal(result.ok,true,result.ok?'':result.reason);
 if(!result.ok)throw Error(result.reason);return result.state;
}
function reject(state:ExpeditionState,command:ExpeditionCommand){
 const before=structuredClone(state),result=dispatchExpedition(state,command);
 assert.equal(result.ok,false);assert.deepEqual(state,before);
}
test('scenario scoring follows the official progression',()=>{
 assert.deepEqual(Object.values(EXPLORATION_SCENARIOS).map(s=>s.victory),[8,12,15,15,17]);
 assert.deepEqual(EXPLORATION_SCENARIOS.spices.missions,['fish','spices']);
});
test('views conceal terrain, token order and other wallets',()=>{
 const {state}=fixture(),view=explorationView(state,'p1');
 assert.deepEqual(view.board.unknownTileIds,['1,0']);
 assert.ok(!('concealed' in view.board));assert.ok(!('numberBags' in view.board));
 assert.ok(!('wallets' in view));assert.deepEqual(view.ownWallet,state.wallets.p1);
 assert.ok(!('1,0' in view.board.known));
});
test('discovery rewards once, assigns the regional token and ends movement',()=>{
 const {state,to,from}=fixture();
 let s=run(state,{type:'beginMovement',playerId:'p1'});
 s=run(s,{type:'move',playerId:'p1',shipId:'s1',routeId:to});
 assert.equal(s.board.known['1,0']?.numberToken,8);
 assert.equal(s.wallets.p1!.resources.wood,6);assert.equal(s.ships.s1!.stopped,true);
 reject(s,{type:'move',playerId:'p1',shipId:'s1',routeId:from});
 assert.ok(state.board.concealed['1,0']);assert.equal(state.wallets.p1!.resources.wood,5);
});
test('an exhausted resource supply does not prevent mandatory exploration',()=>{
 const {state,to}=fixture();
 state.resourceSupply.wood=0;
 const movement=run(state,{type:'beginMovement',playerId:'p1'});
 const next=run(movement,{type:'move',playerId:'p1',shipId:'s1',routeId:to});
 assert.equal(next.board.known['1,0']?.numberToken,8);
 assert.equal(next.ships.s1!.stopped,true);
 assert.equal(next.wallets.p1!.resources.wood,movement.wallets.p1!.resources.wood);
 assert.equal(next.resourceSupply.wood,0);
 assert.ok(movement.board.concealed['1,0']);
});
test('loading is free, capacity is enforced, and ships cannot transfer directly',()=>{
 const {state}=fixture();let s=run(state,{type:'beginMovement',playerId:'p1'});
 s=run(s,{type:'transfer',playerId:'p1',cargoId:'settler1',to:{kind:'ship',id:'s1'}});
 assert.equal(s.ships.s1!.moved,0);
 s.cargo.extra={id:'extra',kind:'crew',ownerId:'p1',location:{kind:'harbor',id:'h1'}};
 reject(s,{type:'transfer',playerId:'p1',cargoId:'extra',to:{kind:'ship',id:'s1'}});
 reject(s,{type:'transfer',playerId:'p1',cargoId:'settler1',to:{kind:'ship',id:'s1'}});
});
test('wool boost is paid once per ship and resets on its next turn',()=>{
 const {state}=fixture();let s=run(state,{type:'beginMovement',playerId:'p1'});
 s=run(s,{type:'boost',playerId:'p1',shipId:'s1'});
 assert.equal(s.wallets.p1!.resources.wool,4);
 reject(s,{type:'boost',playerId:'p1',shipId:'s1'});
 s=run(s,{type:'endTurn',playerId:'p1'});
 for(const p of ['p2','p3']){s.phase='tradeBuild';s=run(s,{type:'beginMovement',playerId:p});s=run(s,{type:'endTurn',playerId:p});}
 assert.equal(s.ships.s1!.boosted,false);
});
test('illegal commands leave state unchanged and serialized state replays identically',()=>{
 const {state,to}=fixture();
 reject(state,{type:'move',playerId:'p1',shipId:'s1',routeId:to});
 reject(state,{type:'beginMovement',playerId:'p2'});
 const commands:ExpeditionCommand[]=[{type:'beginMovement',playerId:'p1'},{type:'move',playerId:'p1',shipId:'s1',routeId:to}];
 const replay=(start:ExpeditionState)=>commands.reduce(run,start);
 assert.deepEqual(replay(state),replay(JSON.parse(JSON.stringify(state))));
});
test('build costs and phase restrictions are enforced atomically',()=>{
 const {state}=fixture();
 let s=run(state,{type:'buildSettler',playerId:'p1',at:{kind:'ship',id:'s1'}});
 assert.equal(s.wallets.p1!.resources.brick,4);assert.equal(s.wallets.p1!.resources.wheat,4);
 reject(s,{type:'buildSettler',playerId:'p1',at:{kind:'ship',id:'s1'}});
 s=run(s,{type:'beginMovement',playerId:'p1'});
 reject(s,{type:'buildShip',playerId:'p1',routeId:s.ships.s1!.routeId});
});
test('new ships require an empty sea edge even though moving ships may share one',()=>{
 const {state,from}=fixture();
 const occupied=state.ships.s1!.routeId;
 assert.equal(occupied,from);
 reject(state,{type:'buildShip',playerId:'p1',routeId:occupied});
 const harbor=state.harbors.h1!;
 const open=Object.values(state.board.routes).find(r=>r.id!==occupied&&r.ends.includes(harbor.nodeId)&&
  r.tiles.some(t=>state.board.known[t]?.terrainId==='lake')&&r.tiles.every(t=>!!state.board.known[t]));
 assert.ok(open);
 const next=run(state,{type:'buildShip',playerId:'p1',routeId:open.id});
 assert.equal(Object.values(next.ships).filter(ship=>ship.routeId===open.id).length,1);
 assert.equal(next.wallets.p1!.resources.wood,state.wallets.p1!.resources.wood-1);
});
test('settler deployment consumes the ship and settler and observes distance',()=>{
 const {state,to}=fixture();
 // The starting harbor is too close to the revealed tile in this small fixture.
 const harbor=state.harbors.h1!;
 harbor.nodeId=Object.values(state.board.corners).find(c=>c.tiles.includes('-2,0'))!.id;
 let s=run(state,{type:'beginMovement',playerId:'p1'});
 s.cargo.settler1!.location={kind:'ship',id:'s1'};
 s=run(s,{type:'move',playerId:'p1',shipId:'s1',routeId:to});
 const node=s.board.routes[to]!.ends.find(n=>s.board.corners[n]!.tiles.includes('1,0'))!;
 s=run(s,{type:'deploySettler',playerId:'p1',shipId:'s1',nodeId:node});
 assert.equal(s.settlements[node]!.ownerId,'p1');assert.equal(s.ships.s1,undefined);assert.equal(s.cargo.settler1,undefined);
});
test('gold exchanges conserve resources and limit purchases per turn',()=>{
 const {state}=fixture();let s=run(state,{type:'tradeResource',playerId:'p1',give:'wood',receive:'gold'});
 assert.equal(s.wallets.p1!.gold,3);assert.equal(s.resourceSupply.wood,state.resourceSupply.wood+3);
 s=run(s,{type:'buyResource',playerId:'p1',resource:'ore'});
 reject(s,{type:'buyResource',playerId:'p1',resource:'ore'});
 s=run(s,{type:'tradeResource',playerId:'p1',give:'brick',receive:'gold'});
 s=run(s,{type:'tradeResource',playerId:'p1',give:'wool',receive:'gold'});
 s=run(s,{type:'buyResource',playerId:'p1',resource:'ore'});
 reject(s,{type:'buyResource',playerId:'p1',resource:'ore'});
});
test('seven requires discards before pirate placement and keeps gold out of hand size',()=>{
 const {state}=fixture();state.phase='awaitRoll';state.scenario='fish';
 state.pirateSeaTileIds=Object.values(state.board.known).filter(t=>t.terrainId==='lake').map(t=>t.id);
 let seed=0;
 // The first two deterministic dice must total seven.
 while(1+Math.floor(seededRandom(seed)()*6)+1+Math.floor(seededRandom(seed+1)()*6)!==7)seed++;
 state.randomSeed=seed;
 let s=run(state,{type:'rollProduction',playerId:'p1'});assert.equal(s.phase,'discard');
 reject(s,{type:'placePirate',playerId:'p1',tileId:s.pirateSeaTileIds[0]!});
 for(const p of ['p1','p2','p3'])s=run(s,{type:'discard',playerId:p,resources:{wood:5,brick:5,ore:2}});
 assert.equal(s.phase,'placePirate');
 s=run(s,{type:'placePirate',playerId:'p1',tileId:s.pirateSeaTileIds[0]!});
 assert.equal(s.phase,'tradeBuild');assert.equal(s.pirateOwnerId,'p1');
});
test('pirate placement steals from an eligible opponent and requires a choice when tied',()=>{
 const {state}=fixture();
 const route=Object.values(state.board.routes).find(r=>r.id!==state.ships.s1!.routeId&&
  r.tiles.some(t=>state.board.known[t]?.terrainId==='lake'))!;
 const tile=route.tiles.find(t=>state.board.known[t]?.terrainId==='lake')!;
 state.phase='placePirate';state.pirateSeaTileIds=[tile];
 state.ships.s2={id:'s2',ownerId:'p2',routeId:route.id,moved:0,boosted:false,stopped:false};
 const single=run(state,{type:'placePirate',playerId:'p1',tileId:tile});
 assert.equal(Object.values(single.wallets.p1!.resources).reduce((n,v)=>n+v,0),26);
 assert.deepEqual(explorationView(state,'p1').pirateVictimsByTile[tile],['p2']);
 state.ships.s3={id:'s3',ownerId:'p3',routeId:route.id,moved:0,boosted:false,stopped:false};
 reject(state,{type:'placePirate',playerId:'p1',tileId:tile});
 const chosen=run(state,{type:'placePirate',playerId:'p1',tileId:tile,victimId:'p3'});
 assert.equal(Object.values(chosen.wallets.p3!.resources).reduce((n,v)=>n+v,0),24);
 assert.deepEqual(chosen.wallets.p2,state.wallets.p2);
});
test('pirate tribute is paid once per ship per turn',()=>{
 const {state,to,from}=fixture();state.scenario='fish';
 const tile=state.board.routes[to]!.tiles.find(t=>state.board.known[t]?.terrainId==='lake');
 assert.ok(tile);state.pirateTileId=tile;state.pirateOwnerId='p2';
 let s=run(state,{type:'beginMovement',playerId:'p1'});
 s=run(s,{type:'move',playerId:'p1',shipId:'s1',routeId:to});
 assert.equal(s.wallets.p1!.gold,1);assert.equal(s.ships.s1!.tributePaid,true);
 // Discovery stops the first ship, so test the return on a known edge in a fresh state.
 s.ships.s1!.stopped=false;s=run(s,{type:'move',playerId:'p1',shipId:'s1',routeId:from});
 assert.equal(s.wallets.p1!.gold,1);
});
test('lair capture rewards participants and resolves its mission at turn end',()=>{
 const {state,to}=fixture();state.scenario='pirateLairs';state.tracks.pirateLairs=createMissionTrack(state.players);
 state.sites['1,0']={kind:'lair',number:9,crews:[]};
 state.cargo.c1={id:'c1',kind:'crew',ownerId:'p1',location:{kind:'ship',id:'s1'}};
 state.cargo.c2={id:'c2',kind:'crew',ownerId:'p1',location:{kind:'ship',id:'s1'}};
 state.ships.s2={id:'s2',ownerId:'p2',routeId:to,moved:0,boosted:false,stopped:false};
 state.cargo.c3={id:'c3',kind:'crew',ownerId:'p2',location:{kind:'ship',id:'s2'}};
 assert.ok(!('1,0' in explorationView(state,'p1').sites));
 let s=run(state,{type:'beginMovement',playerId:'p1'});
 s=run(s,{type:'move',playerId:'p1',shipId:'s1',routeId:to});
 assert.equal(s.wallets.p1!.gold,4);
 const visible=explorationView(s,'p1').sites['1,0']!;
 assert.ok(!('number' in visible));assert.equal(s.board.known['1,0']!.numberToken,undefined);
 for(const cargoId of ['c1','c2'])s=run(s,{type:'placeCrew',playerId:'p1',cargoId,tileId:'1,0'});
 reject(s,{type:'placeCrew',playerId:'p1',cargoId:'c3',tileId:'1,0'});
 // The final crew is placed by its owner on a subsequent turn.
 s=run(s,{type:'endTurn',playerId:'p1'});
 s.phase='movement';s=run(s,{type:'placeCrew',playerId:'p2',cargoId:'c3',tileId:'1,0'});
 assert.equal(s.wallets.p1!.gold,4);assert.equal(s.wallets.p2!.gold,2);
 const supplyBefore=s.goldSupply;
 s=run(s,{type:'endTurn',playerId:'p2'});
 assert.equal(s.wallets.p1!.gold,6);assert.equal(s.wallets.p2!.gold,4);
 assert.equal(s.goldSupply,supplyBefore-4);
 assert.equal(s.sites['1,0']!.kind,'lair');
 assert.equal((s.sites['1,0'] as {resolved:boolean}).resolved,true);
 assert.equal(s.board.known['1,0']!.numberToken,9);
 const markers=s.tracks.pirateLairs!.markers;
 assert.equal(markers.p1!.steps+markers.p2!.steps,3);
 assert.ok(markers.p1!.steps>=1&&markers.p2!.steps>=1);
});
test('fish can be caught and delivered after movement stops',()=>{
 const {state,to}=fixture();state.scenario='fish';state.tracks.fish=createMissionTrack(state.players);
 state.sites['1,0']={kind:'fish',number:3,haul:true};
 state.councilDockNodeIds=[state.board.routes[to]!.ends[0]];
 let s=run(state,{type:'beginMovement',playerId:'p1'});
 s=run(s,{type:'move',playerId:'p1',shipId:'s1',routeId:to});
 s=run(s,{type:'catchFish',playerId:'p1',shipId:'s1',tileId:'1,0'});
 const fish=Object.values(s.cargo).find(c=>c.kind==='fish')!;
 s=run(s,{type:'deliverCargo',playerId:'p1',cargoId:fish.id});
 assert.equal(missionPoints(s.tracks.fish!,'p1'),2);assert.equal(s.cargo[fish.id],undefined);
});
test('spice friendship provides immediate Fast Gold and consumes one sack',()=>{
 const {state,to}=fixture();state.scenario='spices';state.tracks.spices=createMissionTrack(state.players);
 state.sites['1,0']={kind:'spice',advantage:'fastGold',remaining:3};
 state.cargo.c1={id:'c1',kind:'crew',ownerId:'p1',location:{kind:'ship',id:'s1'}};
 let s=run(state,{type:'beginMovement',playerId:'p1'});
 s=run(s,{type:'move',playerId:'p1',shipId:'s1',routeId:to});
 s=run(s,{type:'placeCrew',playerId:'p1',cargoId:'c1',tileId:'1,0'});
 assert.equal(s.cargo.c1!.kind,'spice');assert.equal((s.sites['1,0'] as {remaining:number}).remaining,2);
 s=run(s,{type:'endTurn',playerId:'p1'});s.phase='tradeBuild';s.activePlayerId='p1';
 const before=s.wallets.p1!.gold;s=run(s,{type:'fastGold',playerId:'p1',give:'wood'});
 assert.equal(s.wallets.p1!.gold,before+1);reject(s,{type:'fastGold',playerId:'p1',give:'wood'});
});

test('player trades require consent and preserve resources and gold',()=>{
 const initial=createExplorationScenario('landHo',1,['a','b','c']);
 initial.phase='tradeBuild';initial.activePlayerId='a';
 initial.wallets.b!.resources.wood=1;initial.resourceSupply.wood--;
 const offer=dispatchExpedition(initial,{type:'offerTrade',playerId:'a',to:'b',give:{gold:1},receive:{wood:1}});
 assert.equal(offer.ok,true);if(!offer.ok)return;
 assert.equal(offer.state.wallets.a!.gold,2);
 assert.equal(dispatchExpedition(offer.state,{type:'endTurn',playerId:'a'}).ok,false);
 assert.equal(dispatchExpedition(offer.state,{type:'respondTrade',playerId:'c',accept:true}).ok,false);
 const result=dispatchExpedition(offer.state,{type:'respondTrade',playerId:'b',accept:true});
 assert.equal(result.ok,true);if(!result.ok)return;
 assert.equal(result.state.wallets.a!.resources.wood,1);assert.equal(result.state.wallets.b!.gold,3);
 assert.equal(result.state.wallets.b!.resources.wood,0);assert.equal(result.state.pendingTrade,undefined);
 assert.equal(initial.wallets.b!.resources.wood,1);
});

test('unaffordable and invalid trade offers cannot mutate wallets',()=>{
 const initial=createExplorationScenario('landHo',2,['a','b','c']);
 initial.phase='tradeBuild';initial.activePlayerId='a';
 for(const command of [
  {type:'offerTrade' as const,playerId:'a',to:'b',give:{wood:1},receive:{gold:1}},
  {type:'offerTrade' as const,playerId:'a',to:'b',give:{gold:1},receive:{gold:1}},
  {type:'offerTrade' as const,playerId:'a',to:'b',give:{gold:-1},receive:{wood:1}}
 ])assert.equal(dispatchExpedition(initial,command).ok,false);
 const offer=dispatchExpedition(initial,{type:'offerTrade',playerId:'a',to:'b',give:{gold:1},receive:{wood:1}});
 assert.ok(offer.ok);if(!offer.ok)return;
 assert.equal(dispatchExpedition(offer.state,{type:'respondTrade',playerId:'b',accept:true}).ok,false);
 const rejected=dispatchExpedition(offer.state,{type:'respondTrade',playerId:'b',accept:false});
 assert.ok(rejected.ok);if(rejected.ok)assert.deepEqual(rejected.state.wallets,initial.wallets);
});

test('scenario replay reconstructs setup and production without changing rejected state',async()=>{
 const {replayExpedition}=await import('../src/explorationScenarios');
 const seed=731,players=['p1','p2','p3'],commands:ExpeditionCommand[]=[];
 let state=createExplorationScenario('landHo',seed,players);
 while(state.phase==='setup'){
  const step=state.setup!.queue[state.setup!.index]!;
  const command:ExpeditionCommand={type:'setupPlace',playerId:step.playerId,kind:step.kind,targetId:expeditionSetupTargets(state)[0]!};
  state=run(state,command);commands.push(command);
 }
 const roll:ExpeditionCommand={type:'rollProduction',playerId:'p1'};
 state=run(state,roll);commands.push(roll);
 assert.deepEqual(replayExpedition({scenario:'landHo',seed,players,commands}),state);
 assert.throws(()=>replayExpedition({scenario:'landHo',seed,players,commands:[{type:'endTurn',playerId:'p1'}]}),/rejected/);
});

test('ships may sail through full edges but cannot stop there or cross a discovery',()=>{
 const {state}=fixture();
 const routes=Object.values(state.board.routes);
 const reveals=(id:string)=>state.board.routes[id]!.ends.some(n=>
  state.board.corners[n]?.tiles.some(t=>!!state.board.concealed[t]));
 const touches=(a:typeof routes[number],b:typeof routes[number])=>a.id!==b.id&&a.ends.some(n=>b.ends.includes(n));
 const triple=routes.flatMap(a=>routes.filter(b=>touches(a,b)&&!reveals(b.id))
  .flatMap(b=>routes.filter(c=>c.id!==a.id&&touches(b,c)&&!touches(a,c)).map(c=>[a,b,c] as const)))[0];
 assert.ok(triple);
 const [a,b,c]=triple;
 state.ships.s1!.routeId=a.id;
 for(const [id,ownerId] of [['s2','p2'],['s3','p3']] as const)
  state.ships[id]={id,ownerId,routeId:b.id,moved:0,boosted:false,stopped:false};
 const movement=run(state,{type:'beginMovement',playerId:'p1'});
 assert.deepEqual(expeditionSailingPaths(explorationView(movement,'p1'),movement.ships.s1!,2)[c.id],[b.id,c.id]);
 reject(movement,{type:'move',playerId:'p1',shipId:'s1',routeId:b.id});
 reject(movement,{type:'move',playerId:'p1',shipId:'s1',routeId:c.id});
 const next=run(movement,{type:'move',playerId:'p1',shipId:'s1',routeId:c.id,viaRouteIds:[b.id]});
 assert.equal(next.ships.s1!.routeId,c.id);assert.equal(next.ships.s1!.moved,2);
 const exhausted=structuredClone(movement);exhausted.ships.s1!.moved=3;
 reject(exhausted,{type:'move',playerId:'p1',shipId:'s1',routeId:c.id,viaRouteIds:[b.id]});
 const unknown=Object.values(state.board.routes).find(r=>reveals(r.id)&&routes.some(a=>touches(a,r)));
 assert.ok(unknown);
 const before=routes.find(r=>touches(r,unknown));const after=routes.find(r=>r.id!==before?.id&&touches(r,unknown));
 assert.ok(before&&after);
 const blocked=structuredClone(movement);blocked.ships.s1!.routeId=before.id;
 reject(blocked,{type:'move',playerId:'p1',shipId:'s1',routeId:after.id,viaRouteIds:[unknown.id]});
});
