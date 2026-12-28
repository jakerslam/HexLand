import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createGame} from '@hexlands/engine';
import {TERRAIN_TRANSITION_PRESETS} from '@hexlands/world';
import {InstancedMesh} from 'three';
import {createFarmlandLayer,useDistantCropGeometry} from './FarmlandTile';
import {fittedWorldView} from '../../cameraFit';

test('strategic crop preview has hysteresis, preserving existing production thresholds',()=>{
 assert.equal(useDistantCropGeometry(1.4,false),false);
 assert.equal(useDistantCropGeometry(1.05,false),true);
 assert.equal(useDistantCropGeometry(1.39,true),true);
 assert.equal(useDistantCropGeometry(1.4,true),false);
 assert.equal(useDistantCropGeometry(1.4,false,true),true);
 assert.equal(useDistantCropGeometry(1.7,true,true),true);
 assert.equal(useDistantCropGeometry(1.9,true,true),true);
 assert.equal(useDistantCropGeometry(2,true,true),false);
 assert.equal(useDistantCropGeometry(1.84,false,true),true);
 assert.equal(useDistantCropGeometry(1.85,false,true),false);
});

test('preview reuses the distant mesh without changing plant transforms, colors or world state',()=>{
 for(const seed of [123,42851,789]){
  const game=createGame({seed});
  const before=JSON.stringify(game);
  const options={paintover:true,transitions:TERRAIN_TRANSITION_PRESETS.classic,structures:game.structures};
  const base=createFarmlandLayer(game.world,game.roads,options);
  const preview=createFarmlandLayer(game.world,game.roads,{...options,strategicLodPreview:true});
  const meshes=(layer:typeof base)=>layer.group.children.filter((obj):obj is InstancedMesh=>obj instanceof InstancedMesh);
  const capture=(layer:typeof base)=>meshes(layer).map(mesh=>({count:mesh.count,matrices:Array.from(mesh.instanceMatrix.array),colors:Array.from(mesh.instanceColor?.array??[])}));
  const triangles=(layer:typeof base)=>meshes(layer).reduce((sum,mesh)=>sum+mesh.count*(mesh.geometry.index?.count??mesh.geometry.getAttribute('position').count)/3,0);
  const identical=capture(base);assert.ok(identical.length&&base.cropCount>0);
  assert.deepEqual(capture(preview),identical);
  base.update(0,0,0,1.4);preview.update(0,0,0,1.4);
  assert.ok(triangles(preview)<triangles(base)*.26);
  console.log(JSON.stringify({seed,crops:preview.cropCount,baselineTriangles:triangles(base),previewTriangles:triangles(preview)}));
  assert.deepEqual(capture(preview),identical);
  preview.update(0,0,0,1.7);assert.ok(triangles(preview)<triangles(base)*.26);
  preview.update(0,0,0,2);assert.equal(triangles(preview),triangles(base));
  assert.deepEqual(capture(preview),identical);assert.equal(JSON.stringify(game),before);
  for(const layer of [base,preview]){layer.geometries.forEach(g=>g.dispose());layer.materials.forEach(m=>m.dispose());}
 }
});

test('preview activates at actual fitted Classic desktop and landscape views, restoring near detail',()=>{
 for(const seed of [123,42851,789]){
  const {world}=createGame({seed});
  for(const [width,height] of [[800,600],[1920,1080],[844,390]] as const){
   const {zoom}=fittedWorldView(world,width,height,24,0);
   assert.ok(zoom>=1.4&&zoom<1.85);
   assert.equal(useDistantCropGeometry(zoom,false),false);
   assert.equal(useDistantCropGeometry(zoom,false,true),true);
   assert.equal(useDistantCropGeometry(2,true,true),false);
  }
  const {zoom}=fittedWorldView(world,390,844,24,0);
  assert.equal(useDistantCropGeometry(zoom,false),true);
  assert.equal(useDistantCropGeometry(zoom,false,true),true);
 }
});
