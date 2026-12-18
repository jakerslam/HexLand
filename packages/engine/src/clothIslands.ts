import type {TerrainId,WorldGraph} from '@hexlands/world';
import {createCoastalWorld,shorePorts} from './headingNewShores';
import {seededRandom} from '@hexlands/world';
import type {ClothState} from './clothTrade';

const main:readonly (readonly [string,TerrainId,number])[]=[
 ['-2,0','forest',4],['-1,0','pasture',6],['0,0','clay',5],['1,0','pasture',11],['2,0','farmland',8],
 ['-3,1','farmland',3],['-2,1','forest',12],['1,1','forest',3],['2,1','mountain',9],
 ['-4,2','farmland',12],['1,4','mountain',2],
 ['-5,5','clay',9],['-4,5','farmland',2],['-1,5','pasture',11],['0,5','mountain',4],
 ['-5,6','pasture',10],['-4,6','forest',6],['-3,6','mountain',5],['-2,6','farmland',10],['-1,6','clay',8]
];
const small:readonly (readonly [string,number,number,boolean])[]=[
 ['-1,2',11,8,true],['-3,3',10,9,false],['0,3',4,5,false],['-2,4',6,3,true]
];
export const CLOTH_MAIN=main.map(([id])=>id);
export const CLOTH_SMALL=small.map(([id])=>id);
export const CLOTH_ROBBER='-4,2',CLOTH_PIRATE='2,3';
const ports:readonly (readonly [string,string])[]=[
 ['-2,0','-1,-1'],['0,0','1,-1'],['-3,1','-4,1'],['2,1','3,1'],['-5,5','-6,5'],
 ['-4,6','-5,7'],['-2,6','-2,7'],['1,4','2,4'],['0,5','0,6']
];
export function createClothWorld(seed:number,variable=false){
 let mainland:readonly (readonly [string,TerrainId,number])[]=main;
 if(variable){
  const random=seededRandom(seed^0x434c4f54);
  function shuffle<T>(values:readonly T[]):T[]{
   const result=[...values];
   for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j]!,result[i]!];}
   return result;
  }
  const terrain=shuffle(main.map(([,t])=>t));
  const adjacent=(a:string,b:string)=>{
   const [q,r]=a.split(',').map(Number),[x,y]=b.split(',').map(Number);
   return Math.max(Math.abs(q!-x!),Math.abs(r!-y!),Math.abs(q!+r!-x!-y!))===1;
  };
  let numbers:number[]=[];
  for(let attempt=0;attempt<5000;attempt++){
   numbers=shuffle(main.map(([,,n])=>n));
   const red=main.filter((_,i)=>numbers[i]===6||numbers[i]===8).map(([id])=>id);
   if(!red.some((a,i)=>red.slice(i+1).some(b=>adjacent(a,b))))break;
   if(attempt===4999)throw Error('Unable to distribute Cloth for Catan number discs.');
  }
  mainland=main.map(([id],i)=>[id,terrain[i]!,numbers[i]!] as const);
 }
 return createCoastalWorld(seed,[...mainland,...small.map(([id,,,gold])=>[id,gold?'pasture':'desert',undefined,gold] as const)]);
}
export function clothPorts(world:WorldGraph,seed:number){
 const result=shorePorts(world,ports),kinds:(('wood'|'brick'|'ore'|'wheat'|'wool')|undefined)[]=['wood','brick','ore','wheat','wool',undefined,undefined,undefined,undefined];
 const random=seededRandom(seed^0x434c4f54);
 for(let i=kinds.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[kinds[i],kinds[j]]=[kinds[j],kinds[i]];}
 return result.map((p,i)=>({...p,ratio:kinds[i]?2 as const:3 as const,...(kinds[i]?{resourceId:kinds[i]}:{})}));
}
export function createOfficialCloth(world:WorldGraph):ClothState{
 const villages:ClothState['villages']=[];
 for(const [tileId,top,bottom] of small){
  const [q,r]=tileId.split(',').map(Number) as [number,number];
  for(const [neighborIds,number] of [
   [[tileId,`${q},${r-1}`,`${q+1},${r-1}`],top],
   [[tileId,`${q-1},${r+1}`,`${q},${r+1}`],bottom]
  ] as const){
   const node=Object.values(world.nodes).find(n=>n.type==='vertex'&&neighborIds.every(id=>n.adjacentTileIds.includes(id)));
   if(!node)throw Error('Missing cloth village vertex '+tileId);
   villages.push({nodeId:node.id,tileId,number,remaining:5,connectedPlayerIds:[]});
  }
 }
 return {official:true,villages,reserve:10,holdings:{}};
}
