import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,type GameState} from '../src/index';

function fixture(multipleOwners:boolean):GameState{
 const game=createGame({seed:42851,players:[{name:'A',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 game.phase='playing';game.turnStep='awaitRoll';game.structures={};
 const tile=Object.values(game.world.tiles).find(t=>t.terrainId==='farmland')!;
 for(const t of Object.values(game.world.tiles))t.numberToken=undefined;
 tile.numberToken=6;tile.deposits=[{id:'test',resourceId:'wheat',productivity:6}];
 game.robberTileId='elsewhere';
 const nodes=Object.values(game.world.nodes).filter(n=>n.type==='vertex'&&n.adjacentTileIds.includes(tile.id));
 const [a,b]=game.players;
 game.structures[nodes[0]!.id]={id:'a',nodeId:nodes[0]!.id,ownerId:a!.id,level:2};
 if(multipleOwners)game.structures[nodes[2]!.id]={id:'b',nodeId:nodes[2]!.id,ownerId:b!.id,level:1};
 for(const p of game.players)for(const key of Object.keys(p.resources) as (keyof typeof p.resources)[])p.resources[key]=0;
 game.bank.wheat=1;
 return game;
}
function rollSix(game:GameState){
 for(let seed=0;seed<1000;seed++){
  const candidate={...game,randomState:seed};
  const result=dispatch(candidate,{type:'rollDice',playerId:game.players[game.activePlayerIndex]!.id});
  if(result.ok&&result.state.lastRoll?.reduce((a,b)=>a+b,0)===6)return result.state;
 }
 throw new Error('No seeded roll found');
}
test('a sole recipient takes the remaining resource cards',()=>{
 const state=rollSix(fixture(false));
 assert.equal(state.players[0]!.resources.wheat,1);assert.equal(state.bank.wheat,0);
});
test('a shortage affecting multiple players withholds that resource',()=>{
 const state=rollSix(fixture(true));
 assert.equal(state.players[0]!.resources.wheat,0);assert.equal(state.players[1]!.resources.wheat,0);
 assert.equal(state.bank.wheat,1);assert.ok(state.events.some(e=>e.type==='ResourcesShortage'));
});

test('cities produce twice, settlements once, and the robber blocks both',()=>{
 const game=fixture(false);
 const tile=Object.values(game.world.tiles).find(t=>t.numberToken===6)!;
 const node=Object.values(game.world.nodes).find(n=>n.type==='vertex'&&n.adjacentTileIds.includes(tile.id)&&!game.structures[n.id])!;
 game.structures[node.id]={id:'extra',nodeId:node.id,ownerId:'p2',level:1};
 game.bank.wheat=10;
 const produced=rollSix(game);
 assert.equal(produced.players[0]!.resources.wheat,2);
 assert.equal(produced.players[1]!.resources.wheat,1);
 assert.equal(produced.bank.wheat,7);
 game.robberTileId=tile.id;
 const blocked=rollSix(game);
 assert.equal(blocked.players[0]!.resources.wheat,0);
 assert.equal(blocked.players[1]!.resources.wheat,0);
 assert.equal(blocked.bank.wheat,10);
});
