import {performance} from 'node:perf_hooks';
import {generateWorld,TERRAIN_TRANSITION_PRESETS,sampleTerrainInfluences} from '../packages/world/src';
import {terrainTileGeometry} from '../packages/renderer/src/terrain/terrainSurface';
import {coastalTileShape} from '../packages/renderer/src/terrain/transitions/coastline';

const generation={terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{4:1,6:1,8:1}};
const percentile=(values:number[],p:number)=>Number([...values].sort((a,b)=>a-b)[Math.min(values.length-1,Math.floor(values.length*p))]!.toFixed(2));
for(const radius of [2,3,4,8]){
 const world=generateWorld(42851,radius,generation);
 for(const organic of [false,true]){
  const times:number[]=[];let vertices=0;
  for(let run=-1;run<5;run++){
   const started=performance.now(),pigment=organic?((x:number,y:number)=>sampleTerrainInfluences(world,x,y,TERRAIN_TRANSITION_PRESETS.classic)):null;
   vertices=0;
   for(const tile of Object.values(world.tiles)){
    if(tile.terrainId==='lake')continue;
    const geometry=terrainTileGeometry(world,tile.id,coastalTileShape(world,tile.id)),p=geometry.getAttribute('position');
    vertices+=p.count;
    if(pigment){const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2);for(let i=0;i<p.count;i++)pigment(x+p.getX(i),y+p.getY(i));}
    geometry.dispose();
   }
   if(run>=0)times.push(performance.now()-started);
  }
  console.log(JSON.stringify({seed:42851,tiles:Object.keys(world.tiles).length,organic,vertices,groundP50Ms:percentile(times,.5),groundP95Ms:percentile(times,.95)}));
 }
}
