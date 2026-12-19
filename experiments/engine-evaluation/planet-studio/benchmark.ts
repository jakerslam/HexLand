import {performance} from 'node:perf_hooks';
import {createSphereTopology,generatePlanet,createRegionalView,spherePath,sphericalGeography,cellsWithinDistance} from '../../../packages/world/src/index';
import {createGame} from '../../../packages/engine/src/index';
const results=[];
for(const resolution of [1,2,3,4]){
 const before=process.memoryUsage().heapUsed,start=performance.now();
 const planet=generatePlanet({seed:42851,resolution});
 const generated=performance.now(),ids=Object.keys(planet.topology.cells);
 const graph=sphericalGeography(planet.topology);
 const regionStart=performance.now();
 for(let i=0;i<100;i++)cellsWithinDistance(graph,ids[i%ids.length]!,2);
 const queries=performance.now();
 const path=spherePath(planet.topology,ids[0]!,ids.at(-1)!);
 const pathEnd=performance.now();
 createRegionalView(planet,ids[0]!,2);
 const viewEnd=performance.now();
 let classicMs:number|null=null,saveMs:number|null=null;
 if(resolution>=3){
  const g=createGame({seed:42851,sphericalWorld:{seed:42851,resolution,radiusMeters:1000000}});
  const t=performance.now(),save=JSON.stringify(g);JSON.parse(save);
  saveMs=performance.now()-t;classicMs=t-viewEnd;
 }
 results.push({resolution,cells:ids.length,planetMs:generated-start,queries100Ms:queries-regionStart,
  pathMs:pathEnd-queries,pathLength:path?.length,regionMs:viewEnd-pathEnd,classicMs,saveMs,
  heapDeltaBytes:process.memoryUsage().heapUsed-before});
 // Topology generation is included in planetMs. Heap deltas include GC noise.
 void createSphereTopology;
}
console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,results},null,2));
