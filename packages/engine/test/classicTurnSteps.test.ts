import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch} from '../src';

test('Classic cannot advance or mutate state before resolving the roll and seven',()=>{
 const state=createGame({seed:34});
 state.phase='playing';
 const playerId=state.players[state.activePlayerIndex]!.id;
 for(const step of ['awaitRoll','discard','moveRobber'] as const){
  state.turnStep=step;
  const before=structuredClone(state);
  assert.equal(dispatch(state,{type:'endTurn',playerId}).ok,false,step);
  assert.deepEqual(state,before,step);
 }
 state.turnStep='actions';
 const result=dispatch(state,{type:'endTurn',playerId});
 assert.equal(result.ok,true);
 if(result.ok)assert.notEqual(result.state.activePlayerIndex,state.activePlayerIndex);
});
