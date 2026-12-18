import test from 'node:test';
import assert from 'node:assert/strict';
import {createSerialSaveQueue} from '../src/serialSaveQueue';

test('save writes execute in order even when the first is slow',async()=>{
 const enqueue=createSerialSaveQueue();
 const events:string[]=[];
 let release!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve;});
 const first=enqueue(async()=>{events.push('start old');await gate;events.push('finish old');});
 const second=enqueue(async()=>{events.push('new');});
 await Promise.resolve();
 assert.deepEqual(events,['start old']);
 release();
 await Promise.all([first,second]);
 assert.deepEqual(events,['start old','finish old','new']);
});

test('a failed write is reported without preventing subsequent saves',async()=>{
 const enqueue=createSerialSaveQueue();
 await assert.rejects(enqueue(async()=>{throw new Error('storage unavailable');}),/storage unavailable/);
 let saved=false;
 await enqueue(async()=>{saved=true;});
 assert.equal(saved,true);
});
