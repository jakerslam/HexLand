import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,commandRejectionReason,type GameState,type GameCommand} from '../src';
import {RULESET} from '@hexlands/content';

function fixture(){
 const game=createGame({seed:42851});
 game.phase='playing';game.turnStep='actions';
 for(const resource of Object.keys(game.players[0]!.resources) as (keyof typeof game.players[0]['resources'])[]){
  game.players[0]!.resources[resource]=10;
 }
 return game;
}
function apply(game:GameState,command:GameCommand){
 const result=dispatch(game,command);
 if(!result.ok)throw Error(result.reason);
 return result.state;
}

test('an opposing settlement interrupts road extension at the shared intersection',()=>{
 const game=fixture();
 const edges=Object.values(game.world.connections).filter(e=>e.kind==='perimeter'&&e.buildable);
 const first=edges.find(a=>edges.some(b=>b.id!==a.id&&[b.fromNodeId,b.toNodeId].includes(a.toNodeId)))!;
 const second=edges.find(b=>b.id!==first.id&&[b.fromNodeId,b.toNodeId].includes(first.toNodeId))!;
 game.roads[first.id]={id:'r',connectionId:first.id,ownerId:'p1'};
 game.structures[first.toNodeId]={id:'s',nodeId:first.toNodeId,ownerId:'p2',level:1};
 const command={type:'buildRoad' as const,playerId:'p1',connectionId:second.id};
 const before=structuredClone(game);
 assert.match(commandRejectionReason(game,command)??'',/opponent settlement/);
 assert.equal(dispatch(game,command).ok,false);
 assert.deepEqual(game,before);
 game.structures[first.toNodeId]!.ownerId='p1';
 const next=apply(game,command);
 assert.equal(next.roads[second.id]?.ownerId,'p1');
 assert.equal(next.players[0]!.resources.wood,9);
 assert.equal(next.players[0]!.resources.brick,9);
});

test('road and city supply limits reject without charging resources',()=>{
 const game=fixture();
 const edges=Object.values(game.world.connections).filter(e=>e.kind==='perimeter'&&e.buildable);
 for(const e of edges.slice(0,RULESET.pieces.roads))game.roads[e.id]={id:e.id,connectionId:e.id,ownerId:'p1'};
 const candidate=edges.find(e=>!game.roads[e.id]&&edges.slice(0,RULESET.pieces.roads).some(r=>[r.fromNodeId,r.toNodeId].some(n=>[e.fromNodeId,e.toNodeId].includes(n))))!;
 const command={type:'buildRoad' as const,playerId:'p1',connectionId:candidate.id};
 const before=structuredClone(game);
 assert.match(commandRejectionReason(game,command)??'',/no roads left/);
 assert.equal(dispatch(game,command).ok,false);
 assert.deepEqual(game,before);
 const nodes=Object.values(game.world.nodes).filter(n=>n.type==='vertex'&&n.buildable);
 for(const node of nodes.slice(0,RULESET.pieces.cities))game.structures[node.id]={id:node.id,nodeId:node.id,ownerId:'p1',level:2};
 const target=nodes[RULESET.pieces.cities]!;
 game.structures[target.id]={id:target.id,nodeId:target.id,ownerId:'p1',level:1};
 assert.match(commandRejectionReason(game,{type:'upgrade',playerId:'p1',nodeId:target.id})??'',/no cities left/);
});

test('upgrading pays the city cost and returns the settlement piece',()=>{
 const game=fixture();
 const node=Object.values(game.world.nodes).find(n=>n.type==='vertex'&&n.buildable)!;
 game.structures[node.id]={id:'s',nodeId:node.id,ownerId:'p1',level:1};
 const next=apply(game,{type:'upgrade',playerId:'p1',nodeId:node.id});
 assert.equal(next.structures[node.id]?.level,2);
 for(const [resource,amount] of Object.entries(RULESET.construction.city))
  assert.equal(next.players[0]!.resources[resource as 'ore'|'wheat'],10-amount!);
});

test('seeded Classic boards have the standard terrain and number supplies',()=>{
 const expected={forest:4,farmland:4,pasture:4,mountain:3,clay:3,desert:1};
 const tokens=[2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12];
 for(let seed=1;seed<=30;seed++){
  const game=createGame({seed}),tiles=Object.values(game.world.tiles);
  const counts:Record<string,number>={};
  for(const tile of tiles)counts[tile.terrainId]=(counts[tile.terrainId]??0)+1;
  assert.deepEqual(counts,expected);
  assert.deepEqual(tiles.flatMap(t=>t.numberToken===undefined?[]:[t.numberToken]).sort((a,b)=>a-b),tokens);
  assert.equal(game.world.tiles[game.robberTileId]?.terrainId,'desert');
 }
});

test('settlement supply and affordability are enforced independently',()=>{
 const game=fixture();
 const edge=Object.values(game.world.connections).find(e=>e.kind==='perimeter'&&e.buildable)!;
 const target=edge.toNodeId;
 game.roads[edge.id]={id:'r',connectionId:edge.id,ownerId:'p1'};
 const neighbors=new Set(Object.values(game.world.connections).filter(e=>e.fromNodeId===target||e.toNodeId===target).flatMap(e=>[e.fromNodeId,e.toNodeId]));
 const nodes=Object.values(game.world.nodes).filter(n=>n.type==='vertex'&&n.buildable&&!neighbors.has(n.id));
 for(const n of nodes.slice(0,RULESET.pieces.settlements))game.structures[n.id]={id:n.id,nodeId:n.id,ownerId:'p1',level:1};
 const command={type:'buildSettlement' as const,playerId:'p1',nodeId:target};
 assert.match(commandRejectionReason(game,command)??'',/no settlements left/);
 delete game.structures[nodes[0]!.id];
 game.players[0]!.resources.wood=0;
 const before=structuredClone(game);
 assert.match(commandRejectionReason(game,command)??'',/wood, brick, wheat, and wool/);
 assert.equal(dispatch(game,command).ok,false);
 assert.deepEqual(game,before);
});

test('development purchases pay the bank, preserve deck order and reject shortages',()=>{
 const game=fixture();
 const player=game.players[0]!,cost=RULESET.construction.developmentCard;
 for(const resource of ['ore','wheat','wool'] as const)game.bank[resource]=9;
 const command={type:'buyDevelopmentCard' as const,playerId:player.id};
 const next=apply(game,command),card=next.players[0]!.developmentCards[0]!;
 assert.equal(card.type,game.developmentDeck[0]);
 assert.equal(card.boughtTurn,game.turnCount);
 assert.deepEqual(next.developmentDeck,game.developmentDeck.slice(1));
 for(const [resource,amount] of Object.entries(cost)){
  const r=resource as 'ore'|'wheat'|'wool';
  assert.equal(next.players[0]!.resources[r],player.resources[r]-amount!);
  assert.equal(next.bank[r],game.bank[r]+amount!);
 }
 player.resources.ore=0;
 const before=structuredClone(game);
 assert.equal(dispatch(game,command).ok,false);
 assert.deepEqual(game,before);
 game.developmentDeck=[];
 assert.match(commandRejectionReason(game,command)??'',/No development cards/);
});
