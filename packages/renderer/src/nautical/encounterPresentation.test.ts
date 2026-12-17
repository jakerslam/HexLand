import test from 'node:test';
import assert from 'node:assert/strict';
import {createEncounterPresentations,sampleEncounter,type EncounterPresentation} from './encounterPresentation';

const encounter:EncounterPresentation={id:'first',participantIds:['route-a'],locationId:'fort',startedAt:1000,seed:1};
test('immediately resolved encounters progress through withdrawal and aftermath',()=>{
 assert.equal(sampleEncounter(encounter,1100).phase,'resolution');
 assert.equal(sampleEncounter(encounter,2000).phase,'withdrawal');
 assert.equal(sampleEncounter(encounter,4000).phase,'aftermath');
 assert.equal(sampleEncounter(encounter,9000).phase,'complete');
 assert.equal(sampleEncounter(encounter,1000,true).phase,'complete');
 assert.equal(sampleEncounter(encounter,1100).sinkingProgress,0);
 assert.equal(sampleEncounter(encounter,3600).sinkingProgress,1);
});
test('overlapping encounters retain independent clocks during cleanup',()=>{
 const presentations=createEncounterPresentations();
 presentations.begin(encounter);
 presentations.begin({...encounter,id:'second',startedAt:6000});
 presentations.prune(9000);
 assert.equal(presentations.sample('first',9000),undefined);
 assert.equal(presentations.sample('second',9000)?.phase,'aftermath');
 presentations.clear();
 assert.equal(presentations.sample('second',9000),undefined);
});
