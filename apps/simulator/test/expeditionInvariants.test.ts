import test from 'node:test';
import assert from 'node:assert/strict';
import {createExplorationScenario} from '@hexlands/engine';
import {expeditionInvariantFailure} from '../src/expeditionInvariants';

test('expedition checks detect cargo capacity, ownership, movement and gold corruption',()=>{
 const state=createExplorationScenario('explorersPirates',65000,['p1','p2','p3']);
 assert.equal(expeditionInvariantFailure(state),undefined);
 const routeId=Object.keys(state.board.routes)[0]!;
 state.ships.test={id:'test',ownerId:'p1',routeId,moved:0,boosted:false,stopped:false};
 state.cargo.a={id:'a',ownerId:'p1',kind:'settler',location:{kind:'ship',id:'test'}};
 assert.equal(expeditionInvariantFailure(state),undefined);
 state.cargo.b={id:'b',ownerId:'p1',kind:'crew',location:{kind:'ship',id:'test'}};
 assert.match(expeditionInvariantFailure(state)!,/capacity/);
 delete state.cargo.b;
 state.cargo.a.ownerId='p2';
 assert.match(expeditionInvariantFailure(state)!,/ownership/);
 state.cargo.a.ownerId='p1';
 state.ships.test.moved=100;
 assert.match(expeditionInvariantFailure(state)!,/movement/);
 state.ships.test.moved=0;
 state.goldSupply--;
 assert.match(expeditionInvariantFailure(state)!,/Gold/);
});
