import {seededRandom,type WorldGraph} from '@hexlands/world';
import {createMerchantTrainsWorld} from './merchantTrains';

export interface FishingGround {id:string;number:number;nodeIds:string[];x:number;y:number}
export interface FishingState {
 grounds:FishingGround[];deck:number[];discard:number[];hands:Record<string,number[]>;
 bootOwnerId?:string;replacementTurn:Record<string,number>;
}
export const FISH_COSTS={removeRobber:2,steal:3,takeResource:4,road:5,development:7} as const;
export type FishAction=keyof typeof FISH_COSTS;
export function fishSpendSelection(hand:number[],cost:number):number[]|undefined{
 let best:number[]|undefined,bestValue=Infinity;
 for(let mask=1;mask<1<<hand.length;mask++){
  const indices=hand.flatMap((_,i)=>mask&(1<<i)?[i]:[]),value=indices.reduce((n,i)=>n+hand[i]!,0);
  if(value>=cost&&(value<bestValue||value===bestValue&&indices.length<(best?.length??Infinity))){best=indices;bestValue=value;}
 }
 return best;
}

export function createFishingWorld(seed:number){
 const world=createMerchantTrainsWorld(seed),lake=world.tiles['0,0']!;
 lake.terrainId='lake';lake.numberToken=2;lake.additionalNumbers=[3,11,12];lake.deposits=[];
 return world;
}
export function createFishingState(world:WorldGraph,seed:number,players:string[]):FishingState{
 const random=seededRandom(seed^0x46495348);
 const shuffle=<T>(items:T[])=>{for(let i=items.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[items[i],items[j]]=[items[j]!,items[i]!];}return items;};
 const coast=Object.values(world.nodes).filter(n=>n.type==='vertex'&&n.adjacentTileIds.length===2);
 const chosen:string[]=[];
 const grounds=shuffle([4,5,6,8,9,10]).map((number,i)=>{
  const angle=i*Math.PI/3,center=coast.filter(n=>!chosen.includes(n.id)).sort((a,b)=>{
   const score=(n:typeof a)=>Math.cos(Math.atan2(n.y,n.x)-angle)*10-Math.abs(Math.hypot(n.x,n.y)-4);
   return score(b)-score(a);
  })[0]!;
  chosen.push(center.id);
  const neighbors=Object.values(world.connections).filter(e=>e.kind==='perimeter'&&e.adjacentTileIds.length===1&&(e.fromNodeId===center.id||e.toNodeId===center.id))
   .map(e=>e.fromNodeId===center.id?e.toNodeId:e.fromNodeId);
  return {id:'fish:'+i,number,nodeIds:[center.id,...neighbors],x:center.x*1.12,y:center.y*1.12};
 });
 return {grounds,deck:shuffle([...Array<number>(11).fill(1),...Array<number>(10).fill(2),...Array<number>(8).fill(3),0]),
  discard:[],hands:Object.fromEntries(players.map(id=>[id,[]])),replacementTurn:{}};
}
/** Draws are private. At the seven-token limit, exchange a low token at most once per turn. */
export function drawFish(f: FishingState,playerId:string,turn:number,random:()=>number){
 const hand=f.hands[playerId];if(!hand)return;
 if(hand.length>=7){
  const lowest=Math.min(...hand);
  if(lowest>=2||f.replacementTurn[playerId]===turn)return;
  hand.splice(hand.indexOf(lowest),1);f.discard.push(lowest);f.replacementTurn[playerId]=turn;
 }
 if(!f.deck.length&&f.discard.length){
  f.deck=f.discard.splice(0);
  for(let i=f.deck.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[f.deck[i],f.deck[j]]=[f.deck[j]!,f.deck[i]!];}
 }
 const token=f.deck.pop();if(token===undefined)return;
 if(token===0)f.bootOwnerId=playerId;else hand.push(token);
}
