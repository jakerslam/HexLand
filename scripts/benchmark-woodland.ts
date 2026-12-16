import {performance} from 'node:perf_hooks';
import {generateWorld} from '../packages/world/src/index';
import {vegetationForWorld} from '../packages/renderer/src/terrain/forest/vegetationPlacement';
import {woodlandClearings} from '../packages/renderer/src/terrain/forest/woodlandClearings';
import {normalizeWoodlandSettings} from '../packages/renderer/src/terrain/forest/woodlandSettings';

const settings=normalizeWoodlandSettings({});
const summarize=(samples:number[])=>{
 const sorted=[...samples].sort((a,b)=>a-b),p=(fraction:number)=>Number(sorted[Math.min(sorted.length-1,Math.ceil(fraction*sorted.length)-1)]!.toFixed(3));
 return {p50:p(.5),p95:p(.95),p99:p(.99)};
};
const measure=(fn:()=>void)=>{
 for(let i=0;i<5;i++)fn();
 const times:number[]=[];
 for(let i=0;i<30;i++){const start=performance.now();fn();times.push(performance.now()-start);}
 return summarize(times);
};
const results=[2,3,4].map(radius=>{
 const world=generateWorld(42851,radius,{terrainCounts:{forest:1},productivityWeights:{5:1}});
 const trees=vegetationForWorld(world),node=Object.values(world.nodes).find(n=>n.type==='center')!;
 const edge=Object.values(world.connections).find(e=>e.fromNodeId===node.id||e.toNodeId===node.id)!;
 const roads={[edge.id]:{id:'bench-road',connectionId:edge.id,ownerId:'p1'}},structures={[node.id]:{id:'bench-village',nodeId:node.id,ownerId:'p1',level:1 as const}};
 return {tiles:Object.keys(world.tiles).length,trees:trees.length,placementMs:measure(()=>{vegetationForWorld(world);}),clearanceMs:measure(()=>{
  const clear=woodlandClearings(world,roads,structures,settings);
  for(const tree of trees)clear.intersects(tree.x,tree.y,tree.radius*.65);
 })};
});
console.log(JSON.stringify({seed:42851,iterations:30,scope:'Node CPU only, no WebGL',results},null,2));
