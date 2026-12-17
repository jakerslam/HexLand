import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {pirateLairNode} from './pirateLair';

test('ordinary pirate base uses its authoritative coastal node',()=>{
 const game=createGame({seed:42851,ruleset:'seafarers',seafarersPreset:'integrated'});
 assert.ok(game.expansion?.pirateFortressNodeId);
 assert.equal(pirateLairNode(game)?.id,game.expansion.pirateFortressNodeId);
});
test('naval scenario uses its own fortresses without an extra pirate base',()=>{
 const game=createGame({seed:42851,ruleset:'seafarers',seafarersPreset:'pirate'});
 assert.ok(game.naval);assert.equal(pirateLairNode(game),undefined);
});
