import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld,axialToWorld} from '../../../packages/world/src/index';
import {nativeSurfaceHeight} from './nativeTerrain';
import {nativeMountainPigment,nativeMountainMesh} from './nativeMountain';

test('mountain study samples deterministic, varying linear pigments on the shared surface',()=>{
 const world=generateWorld(123,2,{terrainCounts:{forest:4,farmland:4,pasture:4,clay:3,mountain:3,desert:1},productivityWeights:{5:1}});
 const tile=Object.values(world.tiles).find(t=>t.terrainId==='mountain')!;
 const {x,y}=axialToWorld(tile.q,tile.r);
 const pigment=nativeMountainPigment(world,tile);
 const samples=Array.from({length:12},(_,i)=>{
  const px=x+.55*Math.cos(i*Math.PI/6),py=y+.55*Math.sin(i*Math.PI/6);
  const h=nativeSurfaceHeight(world,px,py,[tile.id]);
  const color=pigment(px,py,h);
  assert.deepEqual(color,nativeMountainPigment(world,tile)(px,py,h));
  assert.ok(color.every(c=>Number.isFinite(c)&&c>=0&&c<=1));
  return color.join(',');
 });
 assert.ok(new Set(samples).size>3);
});

test('native mountain exports production triangles and flat face pigments',()=>{
 const world=generateWorld(123,2,{terrainCounts:{forest:4,farmland:4,pasture:4,clay:3,mountain:3,desert:1},productivityWeights:{5:1}});
 const tile=Object.values(world.tiles).find(t=>t.terrainId==='mountain')!;
 const mesh=nativeMountainMesh(world,tile);
 assert.equal(mesh.vertices.length,mesh.pigments.length);
 assert.equal(mesh.triangles.length*3,mesh.vertices.length);
 assert.ok(mesh.vertices.every(v=>v.every(Number.isFinite)));
 assert.deepEqual(mesh.pigments[0],mesh.pigments[1]);
 assert.deepEqual(mesh.pigments[1],mesh.pigments[2]);
 assert.ok(new Set(mesh.pigments.map(v=>v.join(','))).size>100);
});
