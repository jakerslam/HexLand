import test from 'node:test';
import assert from 'node:assert/strict';
import {commandRejectionReason,dispatch} from '../../../packages/engine/src/index';
import {createStandardMap} from './standardMaps';
import {classicChoices} from './classicChoices';

test('robber decisions expose only legal commands for the human',()=>{
 const map=createStandardMap({mode:'classic',scenario:'standard',seed:123,radius:3,geography:'legacy',binding:'flat'});
 assert.equal(map.kind,'game');if(map.kind!=='game')return;
 const state=structuredClone(map.state);
 state.activePlayerIndex=0;state.phase='playing';state.turnStep='moveRobber';
 const choices=classicChoices(state).filter(c=>c.command.type==='moveRobber');
 assert.ok(choices.length>0);
 for(const {command} of choices){
  assert.equal(commandRejectionReason(state,command),undefined);
  assert.equal(dispatch(state,command).ok,true);
 }
});
test('discard suggestions satisfy the required count without mutating state',()=>{
 const map=createStandardMap({mode:'classic',scenario:'standard',seed:123,radius:3,geography:'legacy',binding:'flat'});
 if(map.kind!=='game')throw Error('Expected game');
 const state=structuredClone(map.state);
 state.phase='playing';state.turnStep='discard';state.pendingDiscards={p1:4};
 state.players.find(p=>p.id==='p1')!.resources={wood:2,brick:2,ore:2,wheat:2,wool:2,water:0};
 const before=structuredClone(state),choices=classicChoices(state);
 assert.ok(choices.length>0);
 for(const {command} of choices)assert.equal(commandRejectionReason(state,command),undefined);
 assert.deepEqual(state,before);
});
