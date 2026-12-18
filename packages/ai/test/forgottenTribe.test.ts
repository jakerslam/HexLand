import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,commandRejectionReason,currentPlayer} from '@hexlands/engine';
import {HeuristicController} from '../src/index';

test('Forgotten Tribe AI moves the robber only onto numbered land',()=>{
 const controller=new HeuristicController();
 for(let seed=1;seed<=30;seed++){
  const state=createGame({seed,ruleset:'seafarers',seafarersPreset:'forgottenTribe'});
  state.phase='playing';state.turnStep='moveRobber';
  const command=controller.chooseAction(state);
  assert.equal(command.type,'moveRobber');
  if(command.type!=='moveRobber')continue;
  assert.notEqual(state.world.tiles[command.tileId]?.numberToken,undefined);
  assert.equal(commandRejectionReason(state,command),undefined);
 }
});
