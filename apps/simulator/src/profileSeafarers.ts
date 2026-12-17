import {performance} from 'node:perf_hooks';
import {createGame,dispatch,commandRejectionReason} from '@hexlands/engine';
import {generateElevation} from '@hexlands/world';
const count=Number(process.argv[2]??30),samples:{dispatchMs:number;cloneMs:number;elevationMs:number;serializeMs:number;bytes:number}[]=[];
for(let seed=0;seed<count;seed++){
 const s=createGame({seed:42851+seed,ruleset:'seafarers'});s.phase='playing';s.turnStep='actions';
 const fog=s.expansion!.fogTiles!,edge=Object.values(s.world.connections).find(e=>e.kind==='perimeter'&&!e.adjacentTileIds.some(id=>fog[id])&&[e.fromNodeId,e.toNodeId].some(n=>s.world.nodes[n]!.adjacentTileIds.some(t=>fog[t])));
 if(!edge)continue;
 s.structures[edge.fromNodeId]={id:'profile',nodeId:edge.fromNodeId,ownerId:'p1',level:1};
 s.players[0]!.resources.wood=1;s.players[0]!.resources.wool=1;
 const command={type:'buildShip' as const,playerId:'p1',connectionId:edge.id};
 if(commandRejectionReason(s,command))continue;
 let start=performance.now();const result=dispatch(s,command);const dispatchMs=performance.now()-start;
 if(!result.ok)continue;
 start=performance.now();structuredClone(s.world);const cloneMs=performance.now()-start;
 start=performance.now();generateElevation(s.world,s.world.elevation?.config);const elevationMs=performance.now()-start;
 start=performance.now();const serialized=JSON.stringify(result.state);const serializeMs=performance.now()-start;
 samples.push({dispatchMs,cloneMs,elevationMs,serializeMs,bytes:Buffer.byteLength(serialized)});
}
const summary=(key:keyof typeof samples[number])=>{const a=samples.map(s=>s[key]).sort((a,b)=>a-b);return {mean:a.reduce((x,y)=>x+y,0)/a.length,p95:a[Math.min(a.length-1,Math.floor(a.length*.95))]};};
console.log(JSON.stringify({samples:samples.length,metrics:Object.fromEntries((['dispatchMs','cloneMs','elevationMs','serializeMs','bytes'] as const).map(k=>[k,summary(k)])),memory:process.memoryUsage(),details:samples},null,2));
