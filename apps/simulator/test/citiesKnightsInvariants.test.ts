import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {citiesKnightsInvariantFailure} from '../src/standardInvariants';

test('commodity invariant checks bank and all player inventories without mutation',()=>{
 const state=createGame({ruleset:'citiesKnights',seed:77});
 const ck=state.citiesKnights!,id=state.players[0]!.id;
 assert.equal(citiesKnightsInvariantFailure(state),undefined);
 ck.commodityBank.paper--;ck.commodities[id]!.paper++;
 const before=structuredClone(state);
 assert.equal(citiesKnightsInvariantFailure(state),undefined);
 assert.deepEqual(state,before);
 ck.commodities[id]!.paper++;
 assert.equal(citiesKnightsInvariantFailure(state),'Commodity accounting: paper');
 ck.commodities[id]!.paper=-1;
 assert.equal(citiesKnightsInvariantFailure(state),'Commodity accounting: paper');
 assert.equal(citiesKnightsInvariantFailure(createGame()),undefined);
});
