import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANDIT_ASSETS,SACK_ASSETS,BANDIT_CLIPS,SACK_SOCKETS} from './actor';

function glb(id:string){
 const data=readFileSync('apps/web/public/assets/robbers/'+id+'.glb');
 assert.equal(data.toString('ascii',0,4),'glTF');
 assert.equal(data.readUInt32LE(4),2);
 assert.equal(data.readUInt32LE(8),data.length);
 const size=data.readUInt32LE(12);
 return JSON.parse(data.toString('utf8',20,20+size)) as {nodes:{name?:string}[];animations?:{name:string;channels:unknown[]}[]};
}
test('bandit exports contain all motion clips and cargo attachment nodes',()=>{
 for(const id of BANDIT_ASSETS){
  const model=glb(id),names=model.nodes.map(n=>n.name);
  for(const clip of BANDIT_CLIPS)assert.ok(model.animations?.some(a=>a.name===clip&&a.channels.length>0),id+' '+clip);
  for(const socket of Object.values(SACK_SOCKETS))assert.ok(names.includes(socket),id+' '+socket);
 }
});
function isBlend(id:string){
 const bytes=readFileSync('assets/blender/robbers/'+id+'.blend');
 return bytes.subarray(0,7).toString()==='BLENDER'||bytes.subarray(0,4).toString('hex')==='28b52ffd';
}
test('independent sack exports and editable sources are present',()=>{
 for(const id of SACK_ASSETS){
  assert.ok(glb(id).nodes.some(n=>n.name==='CargoRoot'));
  assert.ok(isBlend(id),id);
 }
 for(const id of BANDIT_ASSETS)assert.ok(isBlend(id),id);
});

test('gait follows visual speed without flickering at the threshold',async()=>{
 const {banditGait}=await import('./actor');
 assert.equal(banditGait(.7,'Walk',false),'Walk');
 assert.equal(banditGait(1.4,'Walk',false),'Run');
 assert.equal(banditGait(1.1,'Run',false),'Run');
 assert.equal(banditGait(.8,'Run',false),'Walk');
 assert.equal(banditGait(.2,'Walk',true),'Run');
});
