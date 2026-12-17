import assert from 'node:assert/strict';
import {test} from 'node:test';
import {generateWorld,type WorldGraph} from '../../world/src/index';
import {coastalTileShape,coastlineForWorld} from '../src/terrain/transitions/coastline';
import {createCoastalBeachGeometry,createCoastalLandColorTransitionGeometry} from '../src/terrain/transitions/edgeTransitions';

type Point={x:number;y:number};
const generation={terrainCounts:{forest:4,clay:3,mountain:3,farmland:4,pasture:4,desert:1},productivityWeights:{5:1}};
const key=(point:Point)=>`${point.x.toFixed(7)},${point.y.toFixed(7)}`;
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
function segmentDistance(point:Point,a:Point,b:Point){
 const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy||1)));
 return distance(point,{x:a.x+dx*t,y:a.y+dy*t});
}
function polygonContains(point:Point,polygon:Point[]){
 let inside=false;
 for(let i=0;i<polygon.length;i++){
  const a=polygon[i]!,b=polygon[(i+1)%polygon.length]!;if(segmentDistance(point,a,b)<1e-7)return true;
  if((a.y>point.y)!==(b.y>point.y)&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
 }
 return inside;
}
function tileOutline(world:WorldGraph,tileId:string){
 const tile=world.tiles[tileId]!;
 return coastalTileShape(world,tileId).getPoints().slice(0,-1).map(point=>({x:point.x+1.5*tile.q,y:point.y+Math.sqrt(3)*(tile.r+tile.q/2)}));
}

test('the terrain silhouette and both shoreline offsets close without corner gaps',()=>{
 for(const radius of [0,1,2,4]){
  const world=generateWorld(42851,radius,generation),snapshot=JSON.stringify(world),coast=coastlineForWorld(world),outlines=Object.keys(world.tiles).map(id=>tileOutline(world,id));
  for(const offset of [-.4,0,.24]){
   const joins=new Map<string,number>();
   for(const section of coast.sections)for(const sample of [section[0]!,section.at(-1)!]){
    const point={x:sample.x+sample.normal.x*offset,y:sample.y+sample.normal.y*offset},id=key(point);joins.set(id,(joins.get(id)??0)+1);
   }
   for(const count of joins.values())assert.equal(count,2,`open join at radius ${radius}, offset ${offset}`);
  }
  // Every beach attachment is on the actual ground outline, including the
  // halves of inward arcs shared by two different terrain tiles.
  for(const section of coast.sections)for(const sample of section){
   const nearest=Math.min(...outlines.flatMap(polygon=>polygon.map((a,index)=>segmentDistance(sample,a,polygon[(index+1)%polygon.length]!))));
   assert.ok(nearest<1e-7,`beach detached from terrain at ${key(sample)}`);
  }
  // The complete original land remains covered; smoothing adds the inward
  // fill and never leaves a raw tip protruding outside the rounded silhouette.
  for(const [tileId,tile] of Object.entries(world.tiles)){
   const polygon=tileOutline(world,tileId);
   for(const node of Object.values(world.nodes).filter(node=>node.type==='vertex'&&node.adjacentTileIds.includes(tile.id)))assert.ok(polygonContains(node,polygon),`uncovered terrain vertex ${node.id}`);
  }
  assert.equal(JSON.stringify(world),snapshot,'presentation must not alter geographic nodes or connections');
 }
});

test('inward corners add a shared terrain fill and all six shoreline orientations use arcs',()=>{
 const world=generateWorld(42,2,generation),coast=coastlineForWorld(world),orientations=new Set<string>();let inwardCorners=0;
 for(const [nodeId,corner] of coast.corners){
  assert.ok(corner.samples.length>2);
  const middle=corner.samples[Math.floor(corner.samples.length/2)]!,node=world.nodes[nodeId]!;
  orientations.add(`${Math.round(middle.normal.x*10)},${Math.round(middle.normal.y*10)}`);
  if(corner.incoming!.tileId!==corner.outgoing!.tileId){
   inwardCorners++;
   const addedFill={x:(node.x+middle.x)/2,y:(node.y+middle.y)/2};
   assert.ok([corner.incoming!.tileId,corner.outgoing!.tileId].some(id=>polygonContains(addedFill,tileOutline(world,id))));
   assert.ok(distance(node,middle)>.15,'the inward fillet should extend into the notch');
  }
 }
 assert.ok(inwardCorners>=6);assert.ok(orientations.size>=6);
});

test('beach and gradient triangles never fold at inward or outward corners',()=>{
 const world=generateWorld(99,2,generation);
 for(const width of [.03,.16,.4]){
  const geometries=[createCoastalBeachGeometry(world,.24,()=>.025),createCoastalLandColorTransitionGeometry(world,width,()=>.025)];
  for(const geometry of geometries){
   assert.ok(geometry);const positions=geometry.getAttribute('position');
   for(let i=0;i<positions.count;i+=3){
    const ax=positions.getX(i),ay=positions.getY(i),bx=positions.getX(i+1),by=positions.getY(i+1),cx=positions.getX(i+2),cy=positions.getY(i+2),area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    assert.ok(Number.isFinite(area)&&area< -1e-9,`folded or collapsed shoreline triangle at width ${width}`);
   }
   geometry.dispose();
  }
 }
});

test('coastal lake endpoints produce finite terrain and beach geometry',()=>{
 const world=generateWorld(123,2,{terrainCounts:{forest:2,lake:1},productivityWeights:{5:1}});
 for(const tile of Object.values(world.tiles))for(const point of tileOutline(world,tile.id))assert.ok(Number.isFinite(point.x)&&Number.isFinite(point.y));
 const beach=createCoastalBeachGeometry(world,.24,()=>.025);assert.ok(beach);
 for(const value of beach.getAttribute('position').array)assert.ok(Number.isFinite(value));
 beach.dispose();
});

test('Seafarers ocean tiles share the exterior coastline and receive beaches on every land-facing edge',()=>{
 const terrainLayout:Record<string,'forest'|'lake'>={};
 for(let q=-3;q<=3;q++)for(let r=Math.max(-3,-q-3);r<=Math.min(3,-q+3);r++)terrainLayout[`${q},${r}`]=q===0&&r===0?'forest':'lake';
 const world=generateWorld(42851,3,{terrainCounts:{forest:1,lake:36},terrainLayout,productivityWeights:{5:1},nonProducingTerrains:['lake']});
 const classic=coastlineForWorld(world);
 assert.equal(classic.sections.length,0,'an interior lake is not an ocean coastline');
 const seaWorld={...world,oceanTiles:true},coast=coastlineForWorld(seaWorld);
 const shoreEdges=Object.values(seaWorld.connections).filter(connection=>connection.kind==='perimeter'&&connection.adjacentTileIds.filter(id=>seaWorld.tiles[id]?.terrainId!=='lake').length===1);
 const straightSections=coast.sections.filter(section=>section.length===9);
 assert.equal(straightSections.length,shoreEdges.length);
 assert.equal(straightSections.length,6);
 assert.ok(createCoastalBeachGeometry(seaWorld,.24,()=>.025));
 for(const section of coast.sections)for(const sample of section)assert.notEqual(seaWorld.tiles[sample.tileIds[0]]?.terrainId,'lake');
});
