import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,commandRejectionReason,attackAfterBuilding,attackResolve,attackSupply,attackConquered,attackBuildingConquered,attackCardChoices,attackMoveOptions,type GameState,type GameCommand} from '../src/index';
function run(s:GameState,c:GameCommand){const r=dispatch(s,c);assert.ok(r.ok,r.ok?'':r.reason);return r.state;}
function setup(){
 let s=createGame({seed:33,ruleset:'tradersBarbarians',tradersScenario:'barbarianAttack'});
 while(s.phase==='setup'){
  const playerId=s.players[s.activePlayerIndex]!.id;
  const c=s.pendingSetupSettlementNodeId
   ?Object.keys(s.world.connections).map(connectionId=>({type:'buildRoad' as const,playerId,connectionId})).find(c=>!commandRejectionReason(s,c))
   :Object.keys(s.world.nodes).map(nodeId=>({type:'buildSettlement' as const,playerId,nodeId})).find(c=>!commandRejectionReason(s,c));
  assert.ok(c);s=run(s,c);
 }
 return s;
}
test('seeded coast, castle, starting cities and barbarian supply',()=>{
 const s=setup(),a=s.barbarianAttack!;
 assert.equal(a.coastalIds.length,10);assert.equal(attackSupply(a),34);
 assert.equal(s.robberTileId,'');assert.equal(Object.values(s.structures).filter(s=>s.level===2).length,4);
 assert.equal(s.developmentDeck.length,26);assert.deepEqual(s.world,setup().world);
 const rolls=[3,3,9,7,4];attackAfterBuilding(s.world,a,()=>rolls.shift()!);
 assert.equal(attackSupply(a),31);
});
test('conquest suppresses buildings and victories distribute prisoners and return knights',()=>{
 const s=setup(),a=s.barbarianAttack!,tile=a.coastalIds[0]!;
 a.barbarians[tile]=3;
 const node=Object.values(s.world.nodes).find(n=>n.type==='vertex'&&n.adjacentTileIds.length===1&&n.adjacentTileIds[0]===tile)!;
 assert.ok(node);assert.equal(attackConquered(a,tile),true);assert.equal(attackBuildingConquered(s.world,a,node.id),true);
 const edges=Object.values(s.world.connections).filter(e=>e.kind==='perimeter'&&e.adjacentTileIds.includes(tile)).slice(0,4);
 for(const [i,e] of edges.entries())a.knights['k'+i]={id:'k'+i,ownerId:i<2?'p1':'p2',edgeId:e.id};
 const before=attackSupply(a);attackResolve(s.world,a,()=>1,()=>8);
 assert.equal(a.barbarians[tile],0);assert.equal(a.prisoners.p1!+a.prisoners.p2!,3);
 assert.equal(attackSupply(a),before);
});
test('card purchase requires immediate resolution and movement is validated',()=>{
 let s=setup();s.turnStep='actions';const p=s.players[s.activePlayerIndex]!;
 p.resources.ore=1;p.resources.wheat=1;p.resources.wool=1;
 s.developmentDeck=['swiftKnight',...s.developmentDeck];
 s=run(s,{type:'buyDevelopmentCard',playerId:p.id});assert.equal(s.turnStep,'attackCard');
 const choices=attackCardChoices(s.world,s.barbarianAttack!,p.id);assert.ok(choices.length);
 assert.equal(dispatch(s,{type:'endTurn',playerId:p.id}).ok,false);
 s=run(s,{type:'playAttackCard',playerId:p.id,...choices[0]});
 s=run(s,{type:'endTurn',playerId:p.id});assert.equal(s.turnStep,'attackMove');
 const moves=attackMoveOptions(s.world,s.barbarianAttack!,p.id,0);assert.ok(moves.length);
 s=run(s,{type:'moveAttackKnight',playerId:p.id,...moves[0]!});
 assert.equal(dispatch(s,{type:'moveAttackKnight',playerId:p.id,...moves[0]!}).ok,false);
 s=run(s,{type:'finishAttack',playerId:p.id});assert.equal(s.turnStep,'awaitRoll');
});
