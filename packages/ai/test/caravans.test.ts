import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,commandRejectionReason} from '@hexlands/engine';
import {HeuristicController} from '../src/index';

test('Caravans AI never places the robber on the unnumbered oasis',()=>{
 for(const strategy of ['balanced','strong']){
  const game=createGame({seed:42853,ruleset:'tradersBarbarians',tradersScenario:'caravans',players:Array.from({length:3},(_,i)=>({name:'AI '+i,controller:'ai' as const,strategy}))});
  game.phase='playing';game.turnStep='moveRobber';
  const command=new HeuristicController().chooseAction(game);
  assert.equal(command.type,'moveRobber');
  if(command.type==='moveRobber')assert.ok(game.world.tiles[command.tileId]?.numberToken);
  assert.equal(commandRejectionReason(game,command),undefined);
 }
});
