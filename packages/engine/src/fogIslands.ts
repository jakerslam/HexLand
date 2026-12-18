import {seededRandom,type TerrainId,type WorldGraph,type ResourceId} from '@hexlands/world';
import {createCoastalWorld,shorePorts} from './headingNewShores';

const visible:readonly (readonly [string,TerrainId,number])[]=[
 ['0,0','clay',6],['1,0','forest',11],['0,1','forest',5],['1,1','farmland',3],
 ['0,2','pasture',8],['1,2','pasture',9],['0,3','mountain',4],
 ['-5,3','forest',6],['-4,3','pasture',5],['-5,4','clay',11],['-4,4','forest',9],
 ['-5,5','mountain',8],['-4,5','farmland',10],['-5,6','pasture',12],
];
export const FOG_POSITIONS=['-3,0','-2,0','-4,1','-3,1','-2,1','-2,2','-2,3','-2,4','-2,5','-1,5','-3,6','-2,6'];
export const FOG_HOME='-5,3',FOG_ROBBER='-5,6',FOG_PIRATE='-1,6';
const ports:readonly (readonly [string,string,ResourceId?])[]=[
 ['0,0','0,-1'],['1,0','2,0','wool'],['1,1','2,1','wheat'],['0,3','1,3'],
 ['-5,3','-6,4','ore'],['-5,4','-6,5','wood'],['-4,5','-3,5','brick'],['-5,6','-6,6'],
];
export function createFogIslandsWorld(seed:number):WorldGraph{
 const random=seededRandom(seed^0x464f4749);
 const shuffle=<T>(input:readonly T[])=>{const a=[...input];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j]!,a[i]!];}return a;};
 const terrain=shuffle<(readonly [TerrainId,boolean?])>([
  ['lake'],['lake'],['pasture',true],['pasture',true],['clay'],['clay'],
  ['forest'],['pasture'],['farmland'],['farmland'],['mountain'],['mountain'],
 ]);
 const numbers=shuffle([3,3,4,5,6,8,9,10,11,12]);let n=0;
 const land:(readonly [string,TerrainId,number?,boolean?])[]=[...visible];
 FOG_POSITIONS.forEach((id,i)=>{const [t,gold]=terrain[i]!;land.push([id,t,t==='lake'?undefined:numbers[n++],gold]);});
 return createCoastalWorld(seed,land);
}
export const fogPorts=(world:WorldGraph)=>shorePorts(world,ports);
