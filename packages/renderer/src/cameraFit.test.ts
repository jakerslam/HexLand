import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld} from '@hexlands/world';
import * as THREE from 'three';
import {fittedWorldView,playableMapBounds,clampMapTarget,setOrthographicViewport} from './cameraFit';

const world=()=>generateWorld(42,2,{terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{5:1}});
test('top-down hex edges retain equal screen lengths across viewport sizes',()=>{
 const w=world(),tile=Object.values(w.tiles)[0]!,cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2);
 const corners=Object.values(w.nodes).filter(n=>n.type==='vertex'&&n.adjacentTileIds.includes(tile.id)).sort((a,b)=>Math.atan2(a.y-cy,a.x-cx)-Math.atan2(b.y-cy,b.x-cx));
 assert.equal(corners.length,6);
 for(const [width,height] of [[844,390],[390,844],[1280,800],[1920,1080]] as const){
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,100);
  setOrthographicViewport(camera,width,height,0.3);
  camera.position.set(0,0,30);camera.up.set(0,1,0);camera.lookAt(0,0,0);
  camera.zoom=1.4;camera.updateProjectionMatrix();camera.updateMatrixWorld();
  const points=corners.map(p=>new THREE.Vector3(p.x,p.y,0).project(camera));
  const lengths=points.map((p,i)=>{const next=points[(i+1)%points.length]!;return Math.hypot((p.x-next.x)*width/2,(p.y-next.y)*height/2);});
  assert.ok(Math.max(...lengths)-Math.min(...lengths)<1e-8);
 }
});
test('map fit is centered and independent of rotation for top-down gameplay',()=>{
 const w=world(),a=fittedWorldView(w,900,420,0,0),b=fittedWorldView(w,900,420,0,90);
 assert.deepEqual(a,b);assert.ok(a.zoom>0);
});
test('a starting-island focus can be closer than the full playable map',()=>{
 const w=world(),focus=Object.keys(w.tiles).slice(0,2);
 const start=fittedWorldView(w,900,420,0,0,[],focus);
 const full=fittedWorldView(w,900,420,0,0);
 assert.ok(start.zoom>full.zoom);
});
test('decorative ocean does not shrink the view, but unexplored hexes remain in frame',()=>{
 const w=world(),tiles=Object.values(w.tiles);
 for(const tile of tiles)if(Math.max(Math.abs(tile.q),Math.abs(tile.r),Math.abs(tile.q+tile.r))===2)tile.terrainId='lake';
 w.oceanTiles=true;
 const land=fittedWorldView(w,300,700,0,0),fog=fittedWorldView(w,300,700,0,0,[tiles.find(t=>t.q===2&&t.r===0)!.id]);
 assert.ok(land.zoom>fog.zoom);
});

test('panning stays within the board and centers axes wider than the map',()=>{
 const bounds=playableMapBounds(world());
 const far=clampMapTarget({x:1000,y:-1000},bounds,2,2,0,0);
 assert.ok(far.x<=bounds.maxX+1-2);
 assert.ok(far.y>=bounds.minY-1+2);
 const wide=clampMapTarget({x:1000,y:-1000},bounds,100,100,0,0);
 assert.equal(wide.x,(bounds.minX+bounds.maxX)/2);
 assert.equal(wide.y,(bounds.minY+bounds.maxY)/2);
});
test('tilted and rotated panning remains bounded',()=>{
 const bounds=playableMapBounds(world()),a=clampMapTarget({x:999,y:999},bounds,2,1,.7,1.2);
 assert.ok(a.x<bounds.maxX+1&&a.y<bounds.maxY+1);
});

test('rotated top-down views use the rotated viewport extent',()=>{
 const bounds=playableMapBounds(world());
 const a=clampMapTarget({x:999,y:0},bounds,3,1,0,0);
 const b=clampMapTarget({x:999,y:0},bounds,3,1,0,Math.PI/2);
 assert.ok(b.x>a.x);
});

test('focus tiles frame the starting island without restricting map bounds',()=>{
 const w=world();
 const all=Object.keys(w.tiles);
 const one=fittedWorldView(w,844,390,0,0,[],[all[0]!]);
 const full=fittedWorldView(w,844,390,0,0);
 assert.ok(one.zoom>full.zoom);
 const tile=w.tiles[all[0]!]!;
 assert.ok(Math.abs(one.x-1.5*tile.q)<.001);
 assert.ok(playableMapBounds(w).maxX>playableMapBounds(w).minX);
});
