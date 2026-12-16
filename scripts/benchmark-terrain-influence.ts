import {performance} from 'node:perf_hooks';
import {generateWorld,sampleTerrainInfluences,TERRAIN_TRANSITION_PRESETS} from '../packages/world/src';
import {terrainTileGeometry} from '../packages/renderer/src/terrain/terrainSurface';
import {coastalTileShape} from '../packages/renderer/src/terrain/transitions/coastline';
const generation={terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{4:1,6:1,8:1}};
const percentile=(values:number[],p:number)=>Number([...values].sort((a,b)=>a-b)[Math.min(values.length-1,Math.floor(values.length*p))]!.toFixed(2));
for(const radius of [2,3,4,8]){
 const world=generateWorld(42851,radius,generation),samples:number[]=[],mesh:number[]=[];let vertices=0;
 for(let run=0;run<3;run++){
  let start=performance.now(),sum=0;
  for(let i=0;i<10000;i++)sum+=sampleTerrainInfluences(world,Math.sin(i*1.31)*radius,Math.cos(i*.73)*radius,TERRAIN_TRANSITION_PRESETS.classic).forest;
  if(!Number.isFinite(sum))throw Error('Non-finite weights');
  samples.push(performance.now()-start);start=performance.now();vertices=0;
  let pigment=0;
  for(const tile of Object.values(world.tiles)){
   if(tile.terrainId==='lake')continue;
   const geometry=terrainTileGeometry(world,tile.id,coastalTileShape(world,tile.id)),p=geometry.getAttribute('position'),cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2);
   vertices+=p.count;
   for(let i=0;i<p.count;i++)pigment+=sampleTerrainInfluences(world,cx+p.getX(i),cy+p.getY(i)).forest;
   geometry.dispose();
  }
  if(!Number.isFinite(pigment))throw Error('Invalid pigment weights');
  mesh.push(performance.now()-start);
 }
 console.log(JSON.stringify({tiles:Object.keys(world.tiles).length,vertices,samples10000P50Ms:percentile(samples,.5),samples10000P95Ms:percentile(samples,.95),groundP50Ms:percentile(mesh,.5),groundP95Ms:percentile(mesh,.95)}));
}
