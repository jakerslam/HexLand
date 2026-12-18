import {generateWorld,type WorldGraph} from '@hexlands/world';
import {RULESET} from '@hexlands/content';

export interface TrainWagon {edgeId:string;tail:string;head:string}
export interface WagonVote {playerId:string;wheat:number;wool:number;edgeId?:string}
export interface WagonBallot {activeId:string;votes:WagonVote[];allocating?:boolean;chooserId?:string}
export interface MerchantTrainsState {
 variant?:'caravans';wateringHoleId:string;wagons:Record<string,TrainWagon>;builtThisTurn:boolean;ballot?:WagonBallot;
}
export function createMerchantTrainsWorld(seed:number){
 const world=generateWorld(seed,2,RULESET.generation);
 const center=world.tiles['0,0']!,desert=Object.values(world.tiles).find(t=>t.terrainId==='desert')!;
 if(center.id!==desert.id){
  const a={terrainId:center.terrainId,numberToken:center.numberToken,deposits:center.deposits};
  center.terrainId=desert.terrainId;center.numberToken=desert.numberToken;center.deposits=desert.deposits;
  desert.terrainId=a.terrainId;desert.numberToken=a.numberToken;desert.deposits=a.deposits;
 }
 return world;
}
export function createMerchantTrainsState(variant?:'caravans'):MerchantTrainsState{
 return {...(variant?{variant}:{}),wateringHoleId:'0,0',wagons:{},builtThisTurn:false};
}
/** Wagons leave alternating corners of the watering hole and extend from a free head. */
export function wagonDestinations(world:WorldGraph,trains:MerchantTrainsState):TrainWagon[]{
 if(Object.keys(trains.wagons).length>=22)return [];
 const corners=Object.values(world.nodes).filter(n=>n.type==='vertex'&&n.adjacentTileIds.includes(trains.wateringHoleId))
  .sort((a,b)=>Math.atan2(a.y,a.x)-Math.atan2(b.y,b.x));
 const start=new Set(corners.filter((_,i)=>i%2===0).map(n=>n.id));
 const occupied=Object.values(trains.wagons);
 const degree=(id:string)=>occupied.filter(w=>w.head===id||w.tail===id).length;
 const origins=new Set([...start].filter(id=>degree(id)===0));
 for(const wagon of occupied)if(degree(wagon.head)===1&&!occupied.some(w=>w.tail===wagon.head))origins.add(wagon.head);
 const result:TrainWagon[]=[];
 for(const edge of Object.values(world.connections)){
  if(!edge.buildable||edge.kind!=='perimeter'||trains.wagons[edge.id])continue;
  for(const [tail,head] of [[edge.fromNodeId,edge.toNodeId],[edge.toNodeId,edge.fromNodeId]]){
   if(!origins.has(tail!)||degree(head!)>=2)continue;
   if(degree(tail!)===0&&edge.adjacentTileIds.includes(trains.wateringHoleId))continue;
   result.push({edgeId:edge.id,tail:tail!,head:head!});
  }
 }
 return result;
}
export function resolveWagonVotes(votes:WagonVote[],activeId:string):{edgeId?:string;chooserId?:string}{
 const totals=new Map<string,number>();
 for(const vote of votes)if(vote.edgeId&&vote.wheat+vote.wool>0)totals.set(vote.edgeId,(totals.get(vote.edgeId)??0)+vote.wheat+vote.wool);
 const highest=Math.max(0,...totals.values()),leaders=[...totals].filter(([,n])=>n===highest);
 if(leaders.length===1)return {edgeId:leaders[0]![0]};
 const maxBid=Math.max(0,...votes.map(v=>v.wheat+v.wool)),voters=votes.filter(v=>v.wheat+v.wool===maxBid&&maxBid>0);
 return {chooserId:voters.length===1?voters[0]!.playerId:activeId};
}
export function wagonBuildingBonus(world:WorldGraph,trains:MerchantTrainsState,nodeId:string){
 return Object.values(trains.wagons).filter(w=>w.head===nodeId||w.tail===nodeId).length>=2?1:0;
}

/** A majority bidder chooses directly. Otherwise each positive bid is assigned as a whole. */
export function beginWagonAllocation(ballot:WagonBallot):{chooserId?:string;allocating?:true;edgeId?:string}{
 const total=ballot.votes.reduce((n,v)=>n+v.wheat+v.wool,0);
 const majority=ballot.votes.find(v=>2*(v.wheat+v.wool)>total);
 if(!total)return {chooserId:ballot.activeId};
 if(majority&&!majority.edgeId)return {chooserId:majority.playerId};
 if(ballot.votes.some(v=>v.wheat+v.wool>0&&!v.edgeId))return {allocating:true};
 return resolveWagonVotes(ballot.votes,ballot.activeId);
}
export function unassignedWagonVoter(ballot:WagonBallot){
 return ballot.votes.find(v=>v.wheat+v.wool>0&&!v.edgeId)?.playerId;
}
