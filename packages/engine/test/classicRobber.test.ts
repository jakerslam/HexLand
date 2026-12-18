import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,commandRejectionReason,robberVictimsForTile,type GameState,type GameCommand} from '../src/index';

function apply(state:GameState,command:GameCommand){
 const result=dispatch(state,command);
 if(!result.ok)throw Error(result.reason);
 return result.state;
}
function seven(state:GameState){
 for(let seed=0;seed<1000;seed++){
  const candidate={...state,randomState:seed};
  const result=dispatch(candidate,{type:'rollDice',playerId:state.players[state.activePlayerIndex]!.id});
  if(result.ok&&result.state.lastRoll?.reduce((a,b)=>a+b,0)===7)return result.state;
 }
 throw Error('No seeded seven');
}

test('seven requires one rounded-down discard per over-limit player before moving the robber',()=>{
 const game=createGame({seed:1102});
 game.phase='playing';game.turnStep='awaitRoll';
 for(const p of game.players)for(const r of Object.keys(p.resources) as (keyof typeof p.resources)[])p.resources[r]=0;
 game.players[0]!.resources.wood=19;
 game.players[1]!.resources.brick=9;
 game.players[2]!.resources.ore=7;
 let state=seven(game);
 assert.equal(state.turnStep,'discard');
 assert.deepEqual(state.pendingDiscards,{p1:9,p2:4});
 assert.equal(dispatch(state,{type:'discardResources',playerId:'p1',resources:{wood:8}}).ok,false);
 state=apply(state,{type:'discardResources',playerId:'p2',resources:{brick:4}});
 assert.equal(state.turnStep,'discard');
 state=apply(state,{type:'discardResources',playerId:'p1',resources:{wood:9}});
 assert.equal(state.turnStep,'moveRobber');
 assert.equal(state.players[0]!.resources.wood,10);
 assert.equal(dispatch(state,{type:'discardResources',playerId:'p1',resources:{wood:5}}).ok,false);
});

test('moving the robber requires a different hex and a real opponent, then steals one seeded card',()=>{
 const game=createGame({seed:1103});
 game.phase='playing';game.turnStep='moveRobber';game.structures={};
 const tile=Object.values(game.world.tiles).find(t=>t.id!==game.robberTileId&&t.terrainId!=='lake')!;
 const node=Object.values(game.world.nodes).find(n=>n.type==='vertex'&&n.adjacentTileIds.includes(tile.id))!;
 game.structures[node.id]={id:'victim',nodeId:node.id,ownerId:'p2',level:1};
 for(const r of Object.keys(game.players[1]!.resources) as (keyof typeof game.players[1]['resources'])[])game.players[1]!.resources[r]=0;
 game.players[1]!.resources.wool=2;
 assert.deepEqual(robberVictimsForTile(game,'p1',tile.id).map(p=>p.id),['p2']);
 assert.ok(commandRejectionReason(game,{type:'moveRobber',playerId:'p1',tileId:game.robberTileId}));
 assert.ok(commandRejectionReason(game,{type:'moveRobber',playerId:'p1',tileId:tile.id}));
 assert.ok(commandRejectionReason(game,{type:'moveRobber',playerId:'p1',tileId:tile.id,stealFromPlayerId:'p3'}));
 const command:GameCommand={type:'moveRobber',playerId:'p1',tileId:tile.id,stealFromPlayerId:'p2'};
 const next=apply(game,command);
 assert.deepEqual(apply(game,command),next);
 assert.equal(next.robberTileId,tile.id);
 assert.equal(next.players[1]!.resources.wool,1);
 assert.equal(next.players[0]!.resources.wool,game.players[0]!.resources.wool+1);
 assert.equal(next.turnStep,game.robberResumeStep);
});
