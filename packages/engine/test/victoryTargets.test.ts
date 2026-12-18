import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,victoryTargetForPlayer} from '../src';

test('scenario victory targets match player-specific conditions',()=>{
 const classic=createGame({seed:1});
 assert.equal(victoryTargetForPlayer(classic,'p1'),10);
 const cities=createGame({seed:1,ruleset:'citiesKnights'});
 assert.equal(victoryTargetForPlayer(cities,'p1'),13);
 const fog=createGame({seed:1,ruleset:'seafarers',seafarersPreset:'fogIslands'});
 assert.equal(victoryTargetForPlayer(fog,'p1'),12);
 const wagons=createGame({seed:1,ruleset:'tradersBarbarians',tradersScenario:'tradersTrade'});
 assert.equal(victoryTargetForPlayer(wagons,'p1'),13);
 const fishing=createGame({seed:1,ruleset:'tradersBarbarians',tradersScenario:'fishing'});
 fishing.fishing!.bootOwnerId='p2';
 assert.equal(victoryTargetForPlayer(fishing,'p1'),10);
 assert.equal(victoryTargetForPlayer(fishing,'p2'),11);
});
