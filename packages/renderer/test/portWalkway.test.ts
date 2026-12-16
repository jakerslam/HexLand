import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {generateWorld,sampleTerrainHeight} from '@hexlands/world';
import {PORT_DOCK,portBerth} from '../src/nautical/portDock';
import {createPortWalkway,createWalkwayResources,DOCK_LANDING} from '../src/nautical/portWalkway';

test('port walkway has finite plank and support transforms from a settlement to the dock',()=>{
 const world=generateWorld(42851,2,{terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{4:1,6:1,8:1}}),edge=Object.values(world.connections).find(e=>e.kind==='perimeter'&&e.adjacentTileIds.length===1)!;
 const a=world.nodes[edge.fromNodeId]!,b=world.nodes[edge.toNodeId]!,tile=world.tiles[edge.adjacentTileIds[0]!]!;
 const berth=portBerth(a,b,{x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},.3);
 const resources=createWalkwayResources(),walkway=createPortWalkway(world,a,berth,resources);
 assert.equal(walkway.position.x,a.x);assert.equal(walkway.position.y,a.y);
 assert.equal(walkway.children.length,2);
 for(const child of walkway.children){
  if(child instanceof THREE.InstancedMesh){
   assert.ok(child.count>0);
   for(const value of child.instanceMatrix.array)assert.ok(Number.isFinite(value));
  }else{
   assert.ok(child instanceof THREE.Mesh);
   for(const value of child.geometry.getAttribute('position').array)assert.ok(Number.isFinite(value));
  }
 }
 const surface=(walkway.children[0] as THREE.Mesh).geometry.getAttribute('position');
 const out=berth.outward,along=-PORT_DOCK.length/2+DOCK_LANDING.landwardInset;
 const end={x:berth.dock.x+out.x*along-a.x,y:berth.dock.y+out.y*along-a.y};
 const length=Math.hypot(end.x,end.y),ux=end.x/length,uy=end.y/length;
 let endVertices=0;
 const startZ=sampleTerrainHeight(world,a.x,a.y)+.04;
 const endZ=PORT_DOCK.waterline+DOCK_LANDING.top-.0125;
 for(let i=0;i<surface.count;i++){
  const x=surface.getX(i),y=surface.getY(i),distance=x*ux+y*uy;
  const expectedZ=startZ+(endZ-startZ)*distance/length;
  assert.ok(surface.getZ(i)>=expectedZ-.0126,'deck must not sink below the city-to-dock slope');
  assert.ok(Math.abs(Math.abs(-x*uy+y*ux)-.09)<.0001);
  if(Math.abs(distance-length)<.0001)endVertices++;
 }
 assert.ok(endVertices>0);
 // A mid-span hill must lift only nearby planks, with clearance across the
 // entire width. This reproduces burial without raising the city endpoint.
 const groundAt=(x:number,y:number)=>{
  const t=((x-a.x)*ux+(y-a.y)*uy)/length;
  return -.3+.5*Math.pow(Math.sin(Math.PI*Math.max(0,Math.min(1,t))),2);
 };
 const raised=createPortWalkway(world,a,berth,resources,groundAt);
 const raisedSurface=(raised.children[0] as THREE.Mesh).geometry.getAttribute('position');
 for(let i=0;i<raisedSurface.count;i++){
  const x=raisedSurface.getX(i),y=raisedSurface.getY(i),t=(x*ux+y*uy)/length;
  if(t<.999)assert.ok(raisedSurface.getZ(i)>=groundAt(a.x+x,a.y+y)+.0149,'plank underside must clear terrain');
  if(Math.abs(t)<.0001)assert.ok(raisedSurface.getZ(i)<-.2,'mid-span hills must not lift the city endpoint');
  if(Math.abs(t-1)<.0001)assert.ok(Math.abs(Math.abs(raisedSurface.getZ(i)-endZ)-.0125)<.0001,'dock joint must remain flush');
 }
 resources.release(raised);
 resources.release(walkway);
 assert.equal(resources.surfaces.size,0);
 resources.dispose();
});
