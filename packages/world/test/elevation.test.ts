import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld,generateElevation,updateWorldElevation,worldElevation,getTileElevation,getNodeElevation,getConnectionElevation,sampleTerrainHeight,sampleGeologicalRelief,sampleTerrainNormal,sampleTerrainSlope,getDownhillDirection,getSurfaceDistance,getDirectionalSlope,getWaterDepth} from '../src';

const generation={terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{4:1,6:1,8:1}};
const close=(a:number,b:number,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<tolerance,`${a} != ${b}`);
test('elevation is deterministic, configurable and independent of terrain and token RNG',()=>{
 const a=generateWorld(42851,2,generation),b=generateWorld(42851,2,generation,{seed:123,verticalScale:.22});
 assert.deepEqual(a,generateWorld(42851,2,generation));
 assert.deepEqual(a.tiles,b.tiles);assert.deepEqual(a.nodes,b.nodes);assert.deepEqual(a.connections,b.connections);
 assert.notDeepEqual(a.elevation?.tiles,b.elevation?.tiles);
 for(const tile of Object.values(a.tiles)){
  const range=a.elevation!.config.terrain[tile.terrainId],h=getTileElevation(a,tile.id);
  assert.ok(h>=range.min&&h<=range.max);
 }
 const flat=generateElevation(a,{variation:0,neighborhood:0});
 for(const tile of Object.values(a.tiles))close(flat.tiles[tile.id]!,flat.config.terrain[tile.terrainId].default);
});
test('shared vertices, edges and sampled surface agree continuously',()=>{
 const world=generateWorld(42851,3,generation),scale=world.elevation!.config.verticalScale;
 for(const node of Object.values(world.nodes))close(sampleTerrainHeight(world,node.x,node.y),getNodeElevation(world,node.id)*scale+sampleGeologicalRelief(world,node.x,node.y));
 for(const edge of Object.values(world.connections)){
  const a=world.nodes[edge.fromNodeId]!,b=world.nodes[edge.toNodeId]!;
  close(getConnectionElevation(world,edge.id,.5),sampleTerrainHeight(world,(a.x+b.x)/2,(a.y+b.y)/2));
  if(edge.kind!=='perimeter'||edge.adjacentTileIds.length!==2)continue;
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  const centers=edge.adjacentTileIds.map(id=>world.tiles[id]!).map(t=>({x:1.5*t.q,y:Math.sqrt(3)*(t.r+t.q/2)}));
  for(const c of centers)close(sampleTerrainHeight(world,x+(c.x-x)*1e-7,y+(c.y-y)*1e-7),sampleTerrainHeight(world,x,y),1e-6);
 }
});
test('queries provide finite slopes, normals, distances, and depth',()=>{
 const world=generateWorld(42,3,generation);
 for(const node of Object.values(world.nodes)){
  const normal=sampleTerrainNormal(world,node.x,node.y),slope=sampleTerrainSlope(world,node.x,node.y);
  close(Math.hypot(normal.x,normal.y,normal.z),1);assert.ok(Number.isFinite(slope.gradient));
  const down=getDownhillDirection(world,node.x,node.y);assert.ok(Math.hypot(down.x,down.y)<=1.000001);
 }
 const a={x:0,y:0},b={x:1,y:0};assert.ok(getSurfaceDistance(world,a,b)>=1);
 close(getDirectionalSlope(world,a,b).gradient,-getDirectionalSlope(world,b,a).gradient);
 assert.ok(getWaterDepth(world,100,100)>0);
});
test('old worlds derive the same versioned field without changing topology',()=>{
 const world=generateWorld(12,2,generation),expected=world.elevation;delete world.elevation;
 assert.deepEqual(worldElevation(world),expected);assert.equal(world.elevation,undefined);
 assert.deepEqual(worldElevation(JSON.parse(JSON.stringify(world))),expected);
});
test('base curved surface stays within the canonical heights of its containing tile',()=>{
 const world=generateWorld(18,3,generation),scale=world.elevation!.config.verticalScale;
 for(const tile of Object.values(world.tiles)){
  const center=Object.values(world.nodes).find(n=>n.type==='center'&&n.adjacentTileIds.includes(tile.id))!;
  const corners=Object.values(world.nodes).filter(n=>n.type==='vertex'&&n.adjacentTileIds.includes(tile.id));
  const heights=[getNodeElevation(world,center.id),...corners.map(n=>getNodeElevation(world,n.id))].map(h=>h*scale);
  for(const corner of corners)for(const t of [.2,.5,.8]){
   const x=center.x+(corner.x-center.x)*t,y=center.y+(corner.y-center.y)*t;
   const h=sampleTerrainHeight(world,x,y)-sampleGeologicalRelief(world,x,y);
   assert.ok(h>=Math.min(...heights)-1e-8&&h<=Math.max(...heights)+1e-8);
  }
 }
});

test('local elevation updates match a complete rebuild and preserve distant values',()=>{
 const world=generateWorld(42851,3,generation),previous=world.elevation!;
 const changed=Object.values(world.tiles).find(t=>t.terrainId==='forest')!;
 const next={...world,tiles:{...world.tiles,[changed.id]:{...changed,terrainId:'mountain' as const}}};
 const updated=updateWorldElevation(next,previous,[changed.id]),full=generateElevation(next,previous.config);
 assert.deepEqual(updated,full);
 assert.notEqual(updated.tiles[changed.id],previous.tiles[changed.id]);
 assert.deepEqual(world.elevation,previous);
});
