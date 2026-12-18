import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,createExplorationScenario} from '@hexlands/engine';
import {decodeGameSave,SAVE_STORAGE_VERSION} from '../src/gameSaves';

test('legacy and current saves retain authoritative state and pending decisions',()=>{
 const game=createGame({seed:73});
 const legacy={id:'a',name:'Game',updatedAt:100,game};
 assert.deepEqual(decodeGameSave(legacy),legacy);
 const current={...legacy,storageVersion:SAVE_STORAGE_VERSION};
 assert.deepEqual(decodeGameSave(current),current);
 const expedition=createExplorationScenario('spices',12,['p1','p2']);
 const expeditionSave={id:'b',name:'Expedition',updatedAt:101,expedition};
 assert.deepEqual(decodeGameSave(expeditionSave),expeditionSave);
});

test('unknown and malformed records are not interpreted as playable saves',()=>{
 const save={id:'a',name:'Game',updatedAt:100,game:createGame({seed:73})};
 assert.equal(decodeGameSave({...save,storageVersion:999}),null);
 assert.equal(decodeGameSave({...save,game:null}),null);
 assert.equal(decodeGameSave({...save,game:{world:{}}}),null);
 assert.equal(decodeGameSave({...save,expedition:{}}),null);
 assert.equal(decodeGameSave(null),null);
});
