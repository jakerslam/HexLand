import {analyzeMaritimeGeography,seededRandom,type TerrainId,type ResourceId,type WorldGraph} from '@hexlands/world';
import type {Port} from './index';
import {createCoastalWorld} from './headingNewShores';

/** Fixed land layout from the 2025 Seafarers diagram, pages 18–19. */
const land:readonly (readonly [string,TerrainId,number?,boolean?])[]=[
 ['2,-2','pasture',8,true],['3,-2','clay',2],['5,-2','mountain',10],
 ['4,-1','forest',11],['6,-1','desert'],
 ['0,0','mountain',12],['1,0','farmland',6],['2,0','clay',11],['3,0','farmland',10],['4,0','pasture',3],['5,0','forest',9],['6,0','desert'],
 ['0,1','mountain',3],['1,1','farmland',4],['2,1','mountain',6],['3,1','pasture',5],['4,1','clay',4],['5,1','desert'],
 ['-1,2','clay',8],['0,2','pasture',9],['3,2','clay',10],['6,2','pasture',6,true],
 ['0,3','forest',3],['2,3','forest',8],['3,3','farmland',9],['5,3','forest',4],
 ['-1,4','mountain',5],['1,4','pasture',11],['2,4','pasture',2],['4,4','farmland',5],
];
export function createWondersWorld(seed:number){return createCoastalWorld(seed,land);}
// Canonical lattice vertices corresponding to the printed marker intersections.
export const WONDER_SITES={
 greatWall:['v:16,4','v:17,5','v:16,6','v:14,6','v:13,7'],
 greatBridge:['v:1,7','v:2,8'],
 excluded:['v:2,6','v:-1,7','v:4,8','v:1,9'],
} as const;

/** Port token positions are fixed in the diagram; their types are shuffled. */
export function wondersPorts(world:WorldGraph,seed:number):Port[]{
 const geo=analyzeMaritimeGeography(world),random=seededRandom(seed^0x574f4e44);
 const edges=Object.values(world.connections).filter(e=>e.kind==='perimeter'&&geo.connectionTypes[e.id]==='coast'&&e.adjacentTileIds.length===2);
 const midpoint=(edge:typeof edges[number])=>{
  const tiles=edge.adjacentTileIds.map(id=>world.tiles[id]!);
  const q=tiles.reduce((n,t)=>n+t.q,0)/2,r=tiles.reduce((n,t)=>n+t.r,0)/2;
  return [175+125*(q+r/2),363+108*r] as const;
 };
 const targets=[[250,280],[505,280],[720,280],[145,470],[405,550],[775,610],[275,680],[775,775],[590,875]];
 const chosen:typeof edges=[];
 for(const [x,y] of targets){
  const distance=(e:typeof edges[number])=>{const [a,b]=midpoint(e);return Math.hypot(a-x!,b-y!);};
  const edge=edges.filter(e=>!chosen.includes(e)).sort((a,b)=>distance(a)-distance(b))[0];
  if(!edge)throw Error('Missing Wonders port location.');
  chosen.push(edge);
 }
 const types:(ResourceId|undefined)[]=['wood','brick','ore','wheat','wool',undefined,undefined,undefined,undefined];
 for(let i=types.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[types[i],types[j]]=[types[j],types[i]];}
 return chosen.map((e,i)=>({id:'port:'+i,connectionId:e.id,ratio:types[i]?2:3,...(types[i]?{resourceId:types[i]}:{})}));
}
