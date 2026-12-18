import test from 'node:test';
import assert from 'node:assert/strict';
import {seededRandom} from '@hexlands/world';
import {createGame,dispatch} from '../src/index';

test('Classic rolls two independent seeded six-sided dice and replays the same roll',()=>{
 const game=createGame({seed:491});
 game.phase='playing';game.turnStep='awaitRoll';
 const pairs=new Set<string>();
 for(let seed=0;seed<500;seed++){
  const state={...game,randomState:seed},random=seededRandom(seed);
  const expected=[1+Math.floor(random()*6),1+Math.floor(random()*6)];
  const command={type:'rollDice' as const,playerId:state.players[state.activePlayerIndex]!.id};
  const result=dispatch(state,command),replay=dispatch(state,command);
  assert.ok(result.ok&&replay.ok);
  assert.deepEqual(result.state.lastRoll,expected);
  assert.deepEqual(replay.state.lastRoll,expected);
  assert.equal(state.randomState,seed);
  pairs.add(expected.join(','));
 }
 assert.equal(pairs.size,36);
});
