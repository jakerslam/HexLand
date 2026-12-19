import test from 'node:test';
import assert from 'node:assert/strict';
import {EXTENDED_CLASSIC,validateClassicDefinition} from '@hexlands/content';
import {createGame,victoryTargetForPlayer} from './index';
test('validated classic variation persists its identity and victory target',()=>{
 const state=createGame({seed:123,classicDefinition:EXTENDED_CLASSIC});
 assert.equal(state.rulesetId,EXTENDED_CLASSIC.id);
 assert.equal(victoryTargetForPlayer(state,state.players[0]!.id),12);
 const restored=JSON.parse(JSON.stringify(state));
 assert.equal(victoryTargetForPlayer(restored,restored.players[0].id),12);
 assert.equal(victoryTargetForPlayer(createGame({seed:123}),'p1'),10);
 assert.throws(()=>createGame({ruleset:'seafarers',classicDefinition:EXTENDED_CLASSIC}));
});
test('reject unsupported or executable rule definitions',()=>{
 for(const value of [{...EXTENDED_CLASSIC,code:'return 1'},{...EXTENDED_CLASSIC,capabilities:[]},
  {...EXTENDED_CLASSIC,victory:{requiredPoints:NaN}},{...EXTENDED_CLASSIC,schemaVersion:2}]){
  assert.throws(()=>validateClassicDefinition(value));
 }
});
