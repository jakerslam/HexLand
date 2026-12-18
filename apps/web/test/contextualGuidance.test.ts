import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {contextualGuidance} from '../src/contextualGuidance';

test('guidance follows setup and required turn steps',()=>{
 const game=createGame({seed:42851});
 assert.equal(contextualGuidance(game,'settlement')?.id,'setup-settlement');
 game.pendingSetupSettlementNodeId=Object.keys(game.world.nodes)[0];
 assert.equal(contextualGuidance(game,'road')?.id,'setup-route');
 game.phase='playing';game.turnStep='awaitRoll';
 assert.equal(contextualGuidance(game,'inspect')?.required,true);
 game.turnStep='actions';
 assert.equal(contextualGuidance(game,'road')?.id,'place-road');
 assert.equal(contextualGuidance(game,'inspect')?.id,'classic-actions');
 game.phase='finished';assert.equal(contextualGuidance(game,'inspect'),null);
});

test('expedition guidance follows scenario and public phase',async()=>{
 const {createExplorationScenario}=await import('@hexlands/engine');
 const {expeditionGuidance}=await import('../src/contextualGuidance');
 const game=createExplorationScenario('fish',42,['p1','p2','p3']);
 assert.equal(expeditionGuidance(game),null);
 game.phase='tradeBuild';
 assert.equal(expeditionGuidance(game)?.id,'expedition-trade-build');
 game.phase='movement';
 assert.match(expeditionGuidance(game)!.text,/fish/);
 game.scenario='spices';
 assert.match(expeditionGuidance(game)!.text,/spice/);
 game.phase='finished';
 assert.equal(expeditionGuidance(game),null);
});
