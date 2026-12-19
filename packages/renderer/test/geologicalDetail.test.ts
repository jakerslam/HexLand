import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld,DEFAULT_GEOLOGY,sampleGeologicalRelief,logicalTerrainAt} from '@hexlands/world';
import {createMountainLayer} from '../src/terrain/mountain/MountainTile';
import {createClayLayer} from '../src/terrain/clay/ClayTile';
import {terrainSurfaceHeight} from '../src/terrain/terrainPlacement';
import type * as THREE from 'three';

function make(kind:'mountain'|'clay'){
 const w=generateWorld(42851,1,{terrainCounts:{pasture:7},productivityWeights:{6:1}});
 w.tiles['0,0']!.terrainId=kind;w.tiles['1,0']!.terrainId=kind;return w;
}
function count(group:THREE.Group){
 let vertices=0;
 group.traverse(o=>{const mesh=o as THREE.Mesh;if(mesh.isMesh&&!('isInstancedMesh' in mesh&&mesh.isInstancedMesh))vertices+=mesh.geometry.getAttribute('position')?.count??0;});
 return vertices;
}
function dispose(layer:{geometries:THREE.BufferGeometry[];materials:THREE.Material[]}){
 for(const g of layer.geometries)g.dispose();for(const m of layer.materials)m.dispose();
}
for(const kind of ['mountain','clay'] as const)test(kind+' retains its detailed mesh in connected mode',()=>{
 const w=make(kind);
 const build=()=>kind==='mountain'?createMountainLayer(w,{},{}):createClayLayer(w,{});
 w.geology={...structuredClone(DEFAULT_GEOLOGY),mode:'original'};
 const original=build(),originalCount=count(original.group);
 const x=.75,y=Math.sqrt(3)/4;
 const points=Array.from({length:81},(_,i)=>[.5+(i%9)*.06,.05+Math.floor(i/9)*.085] as const)
  .filter(([px,py])=>logicalTerrainAt(w,px,py)?.terrainId===kind);
 const at=(px:number,py:number)=>terrainSurfaceHeight(w,px,py,[logicalTerrainAt(w,px,py)!.id]);
 const originalHeights=points.map(([px,py])=>at(px,py));
 w.geology={...structuredClone(DEFAULT_GEOLOGY),mode:'connected'};
 const connected=build();
 assert.ok(originalCount>1000);
 assert.equal(count(connected.group),originalCount);
 assert.ok(sampleGeologicalRelief(w,x,y)>0);
 const connectedHeights=points.map(([px,py])=>at(px,py));
 assert.ok(connectedHeights.some((h,i)=>Math.abs(h-originalHeights[i]!)<1e-8),'existing faces retain their height');
 assert.ok(connectedHeights.some((h,i)=>h>originalHeights[i]!+.01),'low gaps receive infill');
 assert.ok(connectedHeights.every((h,i)=>h>=originalHeights[i]!-1e-8));
 dispose(original);dispose(connected);
});
