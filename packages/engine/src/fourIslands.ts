import {seededRandom,type TerrainId,type ResourceId,type WorldGraph} from '@hexlands/world';
import {createCoastalWorld,shorePorts} from './headingNewShores';

/** The 2025 Four Islands diagram, with terrain and number discs shuffled
 * within the main island and the three outlined small islands. */
const main:readonly (readonly [string,TerrainId,number?])[]=[
 ['0,-2','pasture',5],['1,-2','forest',6],['2,-2','mountain',4],
 ['-1,-1','farmland',12],['0,-1','clay',11],['1,-1','farmland',3],['2,-1','pasture',9],
 ['-2,0','clay',6],['-1,0','forest',10],['0,0','desert'],['1,0','farmland',11],['2,0','forest',5],
 ['-2,1','mountain',3],['-1,1','pasture',4],['0,1','clay',9],['1,1','pasture',8],
 ['-2,2','farmland',8],['-1,2','forest',2],['0,2','mountain',10],
];
const small:readonly (readonly [string,TerrainId,number,boolean?])[]=[
 ['1,-4','mountain',8],['2,-4','pasture',11],
 ['4,-4','pasture',4,true],['4,-3','clay',5],['5,-3','mountain',2],['4,-2','forest',9],['4,-1','pasture',10,true],
 ['3,1','clay',3],['2,2','farmland',6],
];
export const FOUR_ISLANDS_HOME='0,-1';
export const FOUR_ISLANDS_PIRATE='5,-1';
export const FOUR_ISLANDS_SMALL=small.map(([id])=>id);
const portLocations:readonly (readonly [string,string])[]=[
 ['0,-2','-1,-2'],['2,-2','2,-3'],['2,-1','3,-2'],['-1,-1','-2,-1'],
 ['-2,0','-3,1'],['-2,2','-3,2'],['-1,2','-1,3'],['0,2','1,2'],['2,0','2,1'],
];
const portTypes:readonly (ResourceId|undefined)[]=['wood','brick','ore','wheat','wool',undefined,undefined,undefined,undefined];
export function createFourIslandsWorld(seed:number):WorldGraph{
 const random=seededRandom(seed^0x464f5552);
 function shuffle<T>(source:readonly T[]):T[]{
  const a=[...source];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j]!,a[i]!];}return a;
 }
 const groups=[main,small];
 for(let attempt=0;attempt<5000;attempt++){
  const land:(readonly [string,TerrainId,number?,boolean?])[]=[];
  for(const group of groups){
   const terrain=shuffle(group.map(([,t,,gold])=>({terrain:t,gold})));
   const numbers=shuffle(group.flatMap(([, ,n])=>n===undefined?[]:[n]));
   let index=0;
   group.forEach(([id],i)=>{
    const t=terrain[i]!;
    land.push([id,t.terrain,t.terrain==='desert'?undefined:numbers[index++],t.gold]);
   });
  }
  const red=land.filter(([, ,n])=>n===6||n===8).map(([id])=>id);
  const neighbors=(a:string,b:string)=>{
   const [q,r]=a.split(',').map(Number),[x,y]=b.split(',').map(Number);
   return Math.max(Math.abs(q!-x!),Math.abs(r!-y!),Math.abs(q!+r!-x!-y!))===1;
  };
  if(red.some((a,i)=>red.slice(i+1).some(b=>neighbors(a,b))))continue;
  return createCoastalWorld(seed,land);
 }
 throw Error('Unable to distribute Four Islands number discs.');
}
export function fourIslandsPorts(world:WorldGraph,seed:number){
 const random=seededRandom(seed^0x504f5254),types=[...portTypes];
 for(let i=types.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[types[i],types[j]]=[types[j],types[i]];}
 return shorePorts(world,portLocations.map(([a,b],i)=>[a,b,types[i]] as const));
}
