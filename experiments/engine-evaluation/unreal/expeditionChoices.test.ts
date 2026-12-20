import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatchExpedition} from '../../../packages/engine/src/index';
import {stepExpeditionAI} from '../../../packages/ai/src/index';
import {createStandardMap,standardWorld} from './standardMaps';
import {expeditionChoices} from './expeditionChoices';
import {choiceTarget} from './choiceTargets';

test('expedition menu offers executable movement and build commands without mutating state',()=>{
 const map=createStandardMap({mode:'explorersPirates',scenario:'landHo',seed:123,radius:3,geography:'legacy',binding:'flat'});
 if(map.kind!=='expedition')throw Error('Expected expedition');
 const state=structuredClone(map.state);state.phase='tradeBuild';
 for(const phase of ['tradeBuild','movement'] as const){
  state.phase=phase;
  const before=structuredClone(state),choices=expeditionChoices(state);
  assert.ok(choices.length>0);
  for(const {command} of choices)assert.equal(dispatchExpedition(state,command).ok,true);
  assert.deepEqual(state,before);
 }
});

test('all expedition scenarios support interactive, geographically selectable setup',()=>{
 for(const scenario of ['landHo','pirateLairs','fish','spices','explorersPirates']){
  const map=createStandardMap({mode:'explorersPirates',scenario,seed:123,radius:3,geography:'legacy',binding:'flat'},false,true);
  if(map.kind!=='expedition')throw Error('Expected expedition');
  let state=map.state;
  for(let i=0;state.phase==='setup'&&i<100;i++){
   const choices=expeditionChoices(state);
   assert.ok(choices.length>0,scenario);
   const world=standardWorld({...map,state});
   for(const {command} of choices){
    assert.equal(command.type,'setupPlace');
    assert.ok(choiceTarget(world,command),scenario+' '+JSON.stringify(command));
   }
   if(state.activePlayerId==='p1'){
    const result=dispatchExpedition(state,choices[0]!.command);
    assert.ok(result.ok);state=result.state;
   }else{
    const next=stepExpeditionAI(state);
    assert.ok(next.command);assert.notEqual(next.state,state);state=next.state;
   }
  }
  assert.equal(state.phase,'awaitRoll',scenario);
 }
});
