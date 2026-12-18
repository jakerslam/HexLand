import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {tradeInvariantFailure} from '../src/standardInvariants';

test('trade invariant checker detects lost gold and cargo without mutating the game',()=>{
 const game=createGame({seed:65000,ruleset:'tradersBarbarians',tradersScenario:'tradersTrade'});
 const original=structuredClone(game);
 assert.equal(tradeInvariantFailure(game),undefined);
 const gold=structuredClone(game);gold.tradersTrade!.goldSupply--;
 assert.equal(tradeInvariantFailure(gold),'Trade gold accounting');
 const cargo=structuredClone(game);cargo.tradersTrade!.stacks.castle.pop();
 assert.equal(tradeInvariantFailure(cargo),'Trade cargo accounting');
 const wagon=structuredClone(game);wagon.tradersTrade!.wagons.p1!.remaining=-1;
 assert.match(tradeInvariantFailure(wagon)??'',/Invalid trade wagon/);
 assert.deepEqual(game,original);
});
