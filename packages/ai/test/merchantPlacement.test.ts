import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {HeuristicController} from '../src/index';

test('the Cities & Knights AI chooses a productive merchant hex when available',()=>{
 const state=createGame({seed:50123,ruleset:'citiesKnights',players:['A','B','C'].map(name=>({name,controller:'ai'}))});
 state.phase='playing';state.turnStep='actions';state.activePlayerIndex=0;
 const player=state.players[0]!,node=Object.values(state.world.nodes).find(n=>n.type==='vertex'&&n.buildable&&n.adjacentTileIds.filter(id=>state.world.tiles[id]?.deposits.length).length>=2)!;
 state.structures[node.id]={id:'s:'+node.id,nodeId:node.id,ownerId:player.id,level:2};
 const desert=state.world.tiles[node.adjacentTileIds[0]!]!;
 desert.terrainId='desert';desert.deposits=[];delete desert.numberToken;
 const ck=state.citiesKnights!,index=ck.decks.trade.findIndex(c=>c.type==='merchant');
 const card=ck.decks.trade.splice(index,1)[0]!;ck.hands[player.id]!.push(card);
 const action=new HeuristicController().chooseAction(state);
 assert.equal(action.type,'playProgress');
 if(action.type==='playProgress')assert.ok(state.world.tiles[action.choices.tileIds![0]!]!.deposits.length);
});
