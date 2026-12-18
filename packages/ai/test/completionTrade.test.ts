import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch} from '@hexlands/engine';
import {planCompletionTrade} from '../src/index';

function fixture(){
 const game=createGame({seed:901});
 game.phase='playing';game.turnStep='actions';
 const node=Object.values(game.world.nodes).find(n=>n.type==='vertex'&&n.buildable)!;
 game.structures[node.id]={id:'test',nodeId:node.id,ownerId:'p1',level:1};
 const p=game.players[0]!;
 p.resources={wood:8,brick:0,ore:0,wheat:2,wool:0,water:0};
 game.bank.wood-=8;game.bank.wheat-=2;
 return game;
}
test('completion trade preserves the resources reserved for an available city',()=>{
 const game=fixture();
 const trade=planCompletionTrade(game,'p1');
 assert.deepEqual(trade,{type:'bankTrade',playerId:'p1',give:'wood',receive:'ore'});
 const result=dispatch(game,trade!);
 assert.ok(result.ok);
 assert.equal(result.state.players[0]!.resources.wheat,2);
 assert.equal(result.state.players[0]!.resources.ore,1);
});
test('completion trade never spends cards reserved for the target',()=>{
 const game=fixture();
 game.players[0]!.resources.wood=0;
 assert.equal(planCompletionTrade(game,'p1'),undefined);
});
