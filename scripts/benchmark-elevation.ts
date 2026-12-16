import {performance} from 'node:perf_hooks';
import {generateWorld,sampleTerrainHeight} from '../packages/world/src';
const generation={terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{4:1,6:1,8:1}};
for(const radius of [2,3,4,8]){
 const times:number[]=[],samples:number[]=[];
 for(let run=0;run<10;run++){
  const start=performance.now(),world=generateWorld(42851,radius,generation);times.push(performance.now()-start);
  const t=performance.now();let sum=0;
  for(let i=0;i<10000;i++)sum+=sampleTerrainHeight(world,Math.sin(i*1.31)*radius,Math.cos(i*.73)*radius);
  samples.push(performance.now()-t);if(!Number.isFinite(sum))throw Error('Invalid height');
 }
 const percentile=(a:number[],p:number)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))]!.toFixed(2);
 console.log(JSON.stringify({radius,tiles:1+3*radius*(radius+1),generationP50Ms:percentile(times,.5),generationP95Ms:percentile(times,.95),samples10000P50Ms:percentile(samples,.5),samples10000P95Ms:percentile(samples,.95)}));
}

import {terrainTileGeometry} from '../packages/renderer/src/terrain/terrainSurface';
import {coastalTileShape} from '../packages/renderer/src/terrain/transitions/coastline';
for(const radius of [2,3,4,8]){
 const world=generateWorld(42851,radius,generation),times:number[]=[];
 let triangles=0;
 for(let run=0;run<5;run++){
  const start=performance.now();triangles=0;
  for(const tile of Object.values(world.tiles)){
   if(tile.terrainId==='lake')continue;
   const geometry=terrainTileGeometry(world,tile.id,coastalTileShape(world,tile.id));
   triangles+=(geometry.getIndex()?.count??0)/3;geometry.dispose();
  }
  times.push(performance.now()-start);
 }
 times.sort((a,b)=>a-b);
 console.log(JSON.stringify({radius,tiles:Object.keys(world.tiles).length,terrainTriangles:triangles,meshP50Ms:times[2]!.toFixed(2),meshP95Ms:times[4]!.toFixed(2)}));
}
