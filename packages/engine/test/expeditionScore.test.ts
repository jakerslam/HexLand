import test from 'node:test';
import assert from 'node:assert/strict';
import {createExplorationScenario,expeditionVictoryBreakdown,expeditionVictoryPoints,advanceMission} from '../src';

test('expedition score breakdown matches victory checks and contains public components only',()=>{
 const game=createExplorationScenario('explorersPirates',42,['p1','p2','p3']);
 game.tracks.fish=advanceMission(game.tracks.fish!,'p1',3);
 const before=structuredClone(game);
 for(const player of game.players){
  const score=expeditionVictoryBreakdown(game,player);
  assert.equal(score.total,expeditionVictoryPoints(game,player));
  assert.equal(score.total,score.settlements+score.harbors+Object.values(score.missions).reduce((a,b)=>a+b,0));
  assert.deepEqual(Object.keys(score).sort(),['harbors','missions','settlements','total']);
 }
 assert.equal(expeditionVictoryBreakdown(game,'p1').missions.fish,3);
 assert.deepEqual(game,before);
});
