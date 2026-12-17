import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {CITY_ARCHITECTURE_IDS,CITY_IMPROVEMENT_NAMES,DEVELOPMENT_TRACKS,cityImprovementArt} from '@hexlands/content';

const root=resolve(fileURLToPath(new URL('../../..',import.meta.url)));
const readGlb=(id:string)=>{
 const bytes=readFileSync(resolve(root,'apps/web/public/assets/cities-knights/models',id+'.glb'));
 assert.equal(bytes.toString('ascii',0,4),'glTF');
 assert.equal(bytes.readUInt32LE(4),2);
 assert.equal(bytes.readUInt32LE(8),bytes.length);
 const length=bytes.readUInt32LE(12);
 assert.equal(bytes.toString('ascii',16,20),'JSON');
 return JSON.parse(bytes.toString('utf8',20,20+length)) as {
  meshes?:unknown[];materials?:{name:string}[];animations?:{name:string}[];
 };
};
test('Cities & Knights library has unique, valid runtime models and source records',()=>{
 assert.equal(new Set(CITY_ARCHITECTURE_IDS).size,CITY_ARCHITECTURE_IDS.length);
 const manifest=JSON.parse(readFileSync(resolve(root,'assets/metadata/cities-knights-library.json'),'utf8')) as Record<string,{source:string;runtime:string;license:string}>;
 for(const id of CITY_ARCHITECTURE_IDS){
  const record=manifest[id];assert.ok(record,id);
  assert.ok(existsSync(resolve(root,record.source)),id+' source');
  assert.ok(existsSync(resolve(root,record.runtime)),id+' runtime');
  assert.ok(record.license,id+' provenance');
  assert.ok(readGlb(id).meshes?.length,id+' meshes');
 }
});
test('all fifteen improvement illustrations match named track levels',()=>{
 for(const track of DEVELOPMENT_TRACKS){
  assert.equal(CITY_IMPROVEMENT_NAMES[track].length,5);
  for(let level=1;level<=5;level++){
   const path=cityImprovementArt(track,level);
   const bytes=readFileSync(resolve(root,'apps/web/public',path.slice(1)));
   assert.equal(bytes.subarray(1,4).toString(),'PNG');
   assert.ok(readGlb(track+'-'+level).meshes?.length);
  }
 }
});
test('ownership cloth and animated rider clips are present',()=>{
 assert.ok(readGlb('city-walls').materials?.some(m=>m.name.includes('Beacon')));
 assert.ok(readGlb('metropolis-trade').materials?.some(m=>m.name.includes('Ownership cloth')));
 for(let tier=1;tier<=3;tier++){
  const animations=readGlb('rider-tier-'+tier).animations??[];
  assert.ok(animations.some(a=>a.name.includes('Rider_Idle')));
  assert.ok(animations.some(a=>a.name.includes('Rider_Dismounted')));
 }
});

test('strategic exports and naval attachment points are available',()=>{
 const manifest=JSON.parse(readFileSync(resolve(root,'assets/metadata/cities-knights-library.json'),'utf8')) as Record<string,{lod1?:string;attachments:Record<string,number[]>;animations:string[]}>;
 for(const id of ['city-walls','metropolis-trade','metropolis-politics','metropolis-science','barbarian-flagship','merchant-camp']){
  const low=manifest[id]?.lod1;assert.ok(low,id+' reduced model');assert.ok(existsSync(resolve(root,low)),id);
 }
 for(const id of ['barbarian-flagship','barbarian-longship','barbarian-escort']){
  for(const point of ['bow','stern','waterline','mass']){
   const position=manifest[id]?.attachments[point];assert.ok(position?.length===3&&position.every(Number.isFinite),id+' '+point);
  }
  assert.ok(manifest[id]?.animations.length,id+' oar motion');
 }
 for(const id of ['horse-batched','rider-tier-1','rider-tier-2','rider-tier-3'])
  assert.ok(existsSync(resolve(root,'apps/web/public/assets/cities-knights/lods',id+'.json')),id+' reduced indices');
});
