import assert from 'node:assert/strict';
import {test} from 'node:test';
import {axialToWorld,generateWorld} from '../../world/src/index';
import {pointInCanonicalHex,tileAtVegetationPoint,vegetationForWorld,TREE_DIMENSIONS} from '../src/terrain/forest/vegetationPlacement';
import {normalizeWoodlandSettings} from '../src/terrain/forest/woodlandSettings';
import {woodlandClearings,WoodlandSpatialIndex} from '../src/terrain/forest/woodlandClearings';
import {createWoodlandTree} from '../src/terrain/forest/woodlandModels';

const forest={terrainCounts:{forest:1},productivityWeights:{5:1}};
const mixed={terrainCounts:{forest:4,farmland:3,mountain:3,lake:2,clay:2,pasture:2},productivityWeights:{5:1}};
test('seeded woodland remains canonical and separated across many layouts',()=>{
 for(let seed=1;seed<=50;seed++){
  const world=generateWorld(seed,2,seed%2?forest:mixed);
  const trees=vegetationForWorld(world),again=vegetationForWorld(world);
  assert.deepEqual(trees,again);assert.equal(new Set(trees.map(tree=>tree.id)).size,trees.length);
  assert.ok(trees.length>0);
  for(const tree of trees){
   const tile=world.tiles[tree.tileId]!,center=axialToWorld(tile.q,tile.r);
   assert.equal(tile.terrainId,'forest');assert.equal(tileAtVegetationPoint(world,tree.x,tree.y)?.id,tile.id);
   assert.ok(pointInCanonicalHex(tree.x-center.x,tree.y-center.y));
   assert.ok([tree.x,tree.y,tree.radius,tree.trunkRadius,tree.height].every(Number.isFinite));
   assert.ok(tree.trunkRadius>0&&tree.radius>tree.trunkRadius);
  }
  for(let i=0;i<trees.length;i++)for(let j=i+1;j<trees.length;j++){
   const a=trees[i]!,b=trees[j]!,distance=Math.hypot(a.x-b.x,a.y-b.y);
   assert.ok(distance+1e-8>=(a.radius+b.radius)*.52);
   assert.ok(distance>a.trunkRadius+b.trunkRadius);
  }
 }
});
test('density, profiles and species controls affect presentation independently of tokens',()=>{
 const world=generateWorld(42851,2,forest),sparse=vegetationForWorld(world,{density:.3}),dense=vegetationForWorld(world,{density:1.7,profile:'dense'});
 assert.ok(dense.length>sparse.length);
 const pine=vegetationForWorld(world,{species:'pine'});assert.ok(pine.every(tree=>tree.species==='pine'));
 const birch=vegetationForWorld(world,{woodland:{oakWeight:0,pineWeight:0,birchWeight:2}});
 assert.ok(birch.every(tree=>tree.species==='birch'));
 for(const tile of Object.values(world.tiles))tile.numberToken=12;
 assert.deepEqual(vegetationForWorld(world),vegetationForWorld(generateWorld(42851,2,forest)));
});
test('infrastructure masks affect only the footprint and never resample trees',()=>{
 const world=generateWorld(42,2,forest),trees=vegetationForWorld(world);
 const node=Object.values(world.nodes).find(n=>n.type==='center')!,edge=Object.values(world.connections).find(e=>e.fromNodeId===node.id||e.toNodeId===node.id)!;
 const structure={id:'s',nodeId:node.id,ownerId:'p1',level:1 as const},road={id:'r',connectionId:edge.id,ownerId:'p1'};
 const settings=normalizeWoodlandSettings({});
 const clear=woodlandClearings(world,{[edge.id]:road},{[node.id]:structure},settings);
 assert.equal(clear.intersects(node.x,node.y,.01),true);
 assert.equal(clear.intersects(100,100,.1),false);
 assert.ok(trees.some(tree=>clear.intersects(tree.x,tree.y,tree.radius*.65)));
 assert.deepEqual(vegetationForWorld(world),trees);
 const empty=woodlandClearings(world,{}, {},settings);
 assert.ok(trees.every(tree=>!empty.intersects(tree.x,tree.y,tree.radius*.65)));
 const city=woodlandClearings(world,{}, {[node.id]:{...structure,level:2}},settings);
 assert.equal(city.intersects(node.x,node.y,.01),true);
});
test('spatial index returns nearby entries once and settings reject invalid values',()=>{
 const index=new WoodlandSpatialIndex<string>();index.insert('a',-.5,-.5,1.5,1.5);
 assert.deepEqual(index.near(.5,.5,1),['a']);assert.deepEqual(index.near(10,10,1),[]);
 const settings=normalizeWoodlandSettings({windStrength:Infinity,oakWeight:-100,cityClearance:900,unknown:7});
 assert.equal(settings.windStrength,1);assert.equal(settings.oakWeight,0);assert.equal(settings.cityClearance,2);
 assert.deepEqual(normalizeWoodlandSettings(JSON.parse(JSON.stringify(settings))),settings);
});
test('all nine species and ages produce finite, grounded geometry',()=>{
 for(const species of ['oak','pine','birch'] as const)for(const age of ['young','established','mature'] as const){
  const geometry=createWoodlandTree(species,age),position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal');
  assert.ok(position.count>0);assert.equal(position.count,normal.count);
  assert.ok(Array.from(position.array).every(Number.isFinite));assert.ok(Array.from(normal.array).every(Number.isFinite));
  geometry.computeBoundingBox();assert.ok(geometry.boundingBox!.min.z>=-.001);
  assert.ok(geometry.boundingBox!.max.z>TREE_DIMENSIONS[species][age].height*.8);geometry.dispose();
 }
});
