import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {generateWorld,TERRAIN_TRANSITION_PRESETS,sampleTerrainInfluences} from '@hexlands/world';
import {terrainTileGeometry,conformTerrainRelief} from '../src/terrain/terrainSurface';
import {coastalTileShape} from '../src/terrain/transitions/coastline';
import {composeFarmland} from '../src/terrain/farmland/farmlandComposition';

const generation={terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{4:1,6:1,8:1}};
test('terrain mesh has finite positions and shared pigment skirts bury exposed edges',()=>{
 const world=generateWorld(42851,2,generation);
 const tile=Object.values(world.tiles).find(t=>t.terrainId==='mountain')!;
 const geometry=terrainTileGeometry(world,tile.id,coastalTileShape(world,tile.id));
 for(const value of geometry.getAttribute('position').array)assert.ok(Number.isFinite(value));
 const group=new THREE.Group(),source=new THREE.BufferGeometry(),cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2);
 source.setAttribute('position',new THREE.Float32BufferAttribute([cx,cy,.2,cx+.4,cy,.025,cx,cy+.4,.025],3));
 source.setAttribute('color',new THREE.Float32BufferAttribute([1,1,1,1,1,1,1,1,1],3));
 const mesh=new THREE.Mesh(source,new THREE.MeshBasicMaterial());group.add(mesh);
 const owned:THREE.BufferGeometry[]=[];
 conformTerrainRelief(world,group,owned,()=>({r:.2,g:.3,b:.1}),'mountain',.3);
 assert.equal(owned.length,1);
 const pigment=mesh.geometry.getAttribute('color');
 // Geological infill may shade the shared pigment while preserving its hue.
 assert.ok(pigment.getX(1)>0);
 assert.ok(Math.abs(pigment.getY(1)/pigment.getX(1)-1.5)<1e-5);
 assert.ok(Math.abs(pigment.getZ(1)/pigment.getX(1)-.5)<1e-5);
 for(const g of [geometry,source,...owned])g.dispose();(mesh.material as THREE.Material).dispose();
});
test('crop placement is deterministic and may extend into adjacent pasture without changing terrain',()=>{
 const world=generateWorld(42851,2,generation);
 const edge=Object.values(world.connections).find(e=>e.kind==='perimeter'&&e.adjacentTileIds.length===2&&e.adjacentTileIds.some(id=>world.tiles[id]?.terrainId==='farmland')&&e.adjacentTileIds.some(id=>world.tiles[id]?.terrainId==='pasture'));
 assert.ok(edge);
 const pasture=world.tiles[edge.adjacentTileIds.find(id=>world.tiles[id]?.terrainId==='pasture')!]!;
 const settings=TERRAIN_TRANSITION_PRESETS.cinematic;
 const a=composeFarmland(world,pasture,{transitions:settings}),b=composeFarmland(world,pasture,{transitions:settings});
 assert.deepEqual(a,b);assert.ok(a.plants.length>0);
 assert.ok(a.plants.every(p=>sampleTerrainInfluences(world,p.x,p.y,settings).farmland>0));
 assert.equal(world.tiles[pasture.id]?.terrainId,'pasture');
});
