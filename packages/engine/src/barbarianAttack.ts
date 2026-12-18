import {generateWorld,seededRandom,type WorldGraph,type TerrainId} from '@hexlands/world';
import {RULESET} from '@hexlands/content';

export const ATTACK_CASTLE='-2,1';
export const ATTACK_DESERT='2,-1';
export type AttackCard='capture'|'knighthood'|'swiftKnight'|'treason';
export interface AttackKnight {id:string;ownerId:string;edgeId:string}
export interface BarbarianAttackState {
 castleId:string;coastalIds:string[];barbarians:Record<string,number>;knights:Record<string,AttackKnight>;
 prisoners:Record<string,number>;gold:Record<string,number>;goldSupply:number;goldPurchases:Record<string,number>;
 discarded:AttackCard[];pendingCard?:AttackCard;moving?:{remaining:Record<string,number>};
}
export function createAttackWorld(seed:number){
 const rand=seededRandom(seed^0x42415242),shuffle=<T>(a:T[])=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j]!,a[i]!];}return a;};
 const layout:Record<string,TerrainId>={[ATTACK_CASTLE]:'desert',[ATTACK_DESERT]:'desert'};
 const coast:string[]=[],inner:string[]=[];
 for(let q=-2;q<=2;q++)for(let r=Math.max(-2,-q-2);r<=Math.min(2,-q+2);r++){
  const id=q+','+r;if(layout[id])continue;
  (Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))===2?coast:inner).push(id);
 }
 const coastalTerrain=shuffle<TerrainId>(['clay','clay','forest','forest','pasture','pasture','pasture','farmland','farmland','mountain']);
 const innerTerrain=shuffle<TerrainId>(['clay','forest','pasture','farmland','farmland','mountain','mountain']);
 coast.forEach((id,i)=>layout[id]=coastalTerrain[i]!);inner.forEach((id,i)=>layout[id]=innerTerrain[i]!);
 const world=generateWorld(seed,2,{terrainCounts:{desert:2,clay:3,forest:3,pasture:4,farmland:4,mountain:3},productivityWeights:RULESET.generation.productivityWeights,terrainLayout:layout});
 const numbers=shuffle([3,8,9,10,12,11,4,5,6,2]),inside=shuffle([4,5,6,10,8,9,3]);
 for(const [ids,values] of [[coast,numbers],[inner,inside]] as const)ids.forEach((id,i)=>{
  const tile=world.tiles[id]!;tile.numberToken=values[i]!;
  for(const d of tile.deposits)d.productivity=values[i]!;
 });
 return world;
}
export function createAttackState(world:WorldGraph,players:string[]):BarbarianAttackState{
 const coastalIds=Object.values(world.tiles).filter(t=>Math.max(Math.abs(t.q),Math.abs(t.r),Math.abs(t.q+t.r))===2&&t.id!==ATTACK_CASTLE&&t.id!==ATTACK_DESERT).map(t=>t.id)
  .sort((a,b)=>{const x=world.tiles[a]!,y=world.tiles[b]!;return Math.atan2(x.r+x.q/2,x.q)-Math.atan2(y.r+y.q/2,y.q);});
 return {castleId:ATTACK_CASTLE,coastalIds,barbarians:Object.fromEntries(coastalIds.map(id=>[id,[2,12].includes(world.tiles[id]!.numberToken!)?1:0])),
 knights:{},prisoners:Object.fromEntries(players.map(id=>[id,0])),gold:Object.fromEntries(players.map(id=>[id,0])),goldSupply:100,
 goldPurchases:Object.fromEntries(players.map(id=>[id,0])),discarded:[]};
}
export function attackConquered(s:BarbarianAttackState,tileId:string){return (s.barbarians[tileId]??0)>=3;}
export function attackBuildingConquered(world:WorldGraph,s:BarbarianAttackState,nodeId:string){
 const tiles=world.nodes[nodeId]?.adjacentTileIds??[];return tiles.length>0&&tiles.every(id=>attackConquered(s,id));
}
export function attackSupply(s:BarbarianAttackState){return 36-Object.values(s.barbarians).reduce((a,b)=>a+b,0)-Object.values(s.prisoners).reduce((a,b)=>a+b,0);}
export function attackGold(s:BarbarianAttackState,id:string,n:number){const paid=Math.min(s.goldSupply,n);s.gold[id]!+=paid;s.goldSupply-=paid;}
export function attackAfterBuilding(world:WorldGraph,s:BarbarianAttackState,roll:()=>number){
 const rolled=new Set<number>();
 for(let i=0;i<3&&attackSupply(s)>0;i++){
  let n=0;do{n=roll();}while(n===7||rolled.has(n));rolled.add(n);
  const tile=s.coastalIds.find(id=>world.tiles[id]?.numberToken===n);
  if(tile&&!attackConquered(s,tile))s.barbarians[tile]=(s.barbarians[tile]??0)+1;
 }
}
export function attackKnightReach(world:WorldGraph,from:string,max:number){
 const found=new Set<string>(),seen=new Set([from]);let frontier=[from];
 for(let i=0;i<max;i++){const next:string[]=[];for(const id of frontier){
  const edge=world.connections[id];if(!edge)continue;
  for(const other of Object.values(world.connections))if(other.kind==='perimeter'&&!seen.has(other.id)&&
   [edge.fromNodeId,edge.toNodeId].some(n=>n===other.fromNodeId||n===other.toNodeId)){
    seen.add(other.id);found.add(other.id);next.push(other.id);
   }
 }frontier=next;}return [...found];
}
export function attackResolve(world:WorldGraph,s:BarbarianAttackState,die:()=>number,roll:()=>number){
 for(const tileId of s.coastalIds){
  const count=s.barbarians[tileId]??0;if(!count)continue;
  const involved=Object.values(s.knights).filter(k=>world.connections[k.edgeId]?.adjacentTileIds.includes(tileId));
  if(involved.length<=count)continue;
  const players=[...new Set(involved.map(k=>k.ownerId))];
  const ranked=players.map(id=>({id,count:involved.filter(k=>k.ownerId===id).length,tie:roll()}))
   .sort((a,b)=>b.count-a.count||b.tie-a.tie||a.id.localeCompare(b.id));
  if(count>=players.length){
   for(const p of ranked)s.prisoners[p.id]!++;
   for(let i=players.length;i<count;i++)s.prisoners[ranked[0]!.id]!++;
  }else{
   ranked.sort((a,b)=>b.tie-a.tie||a.id.localeCompare(b.id));
   ranked.forEach((p,i)=>i<count?s.prisoners[p.id]!++:attackGold(s,p.id,3));
  }
  s.barbarians[tileId]=0;
  const face=die(),orientation=(e:string)=>{
   const edge=world.connections[e]!,a=world.nodes[edge.fromNodeId]!,b=world.nodes[edge.toNodeId]!;
   const angle=Math.atan2(b.y-a.y,b.x-a.x);return Math.round(((angle%Math.PI+Math.PI)%Math.PI)/(Math.PI/3))%3;
  };
  const selected=face===1||face===6?0:face===2||face===5?1:2;
  for(const k of involved)if(orientation(k.edgeId)===selected){delete s.knights[k.id];attackGold(s,k.ownerId,3);}
 }
}

export interface AttackCardChoice {tileId?:string;edgeId?:string;sourceIds?:string[];targetIds?:string[]}
export function attackCardChoices(world:WorldGraph,s:BarbarianAttackState,playerId:string):AttackCardChoice[]{
 const card=s.pendingCard;
 if(card==='capture')return s.coastalIds.filter(id=>s.barbarians[id]!>0).map(tileId=>({tileId}));
 if(card==='knighthood'||card==='swiftKnight'){
  if(Object.values(s.knights).filter(k=>k.ownerId===playerId).length>=6)return [];
  return Object.values(world.connections).filter(e=>e.kind==='perimeter'&&!Object.values(s.knights).some(k=>k.edgeId===e.id)&&
   (card!=='knighthood'||e.adjacentTileIds.includes(s.castleId))).map(e=>({edgeId:e.id}));
 }
 if(card==='treason'){
  const occupied=s.coastalIds.filter(id=>s.barbarians[id]!>0);
  const targets=s.coastalIds.filter(id=>!attackConquered(s,id));
  const sources=occupied.length>=2?occupied: [...occupied,'supply','supply'];
  const result:AttackCardChoice[]=[];
  for(let a=0;a<sources.length;a++)for(let b=a+1;b<sources.length;b++){
   const sourceIds=[sources[a]!,sources[b]!];
   for(let i=0;i<targets.length;i++)for(let j=i+1;j<targets.length;j++){
    if(sourceIds.includes(targets[i]!)||sourceIds.includes(targets[j]!))continue;
    result.push({sourceIds,targetIds:[targets[i]!,targets[j]!]});
   }
  }
  return result;
 }
 return [];
}
export function applyAttackCard(s:BarbarianAttackState,playerId:string,choice:AttackCardChoice,world:WorldGraph){
 const card=s.pendingCard!;
 if(card==='capture'&&choice.tileId){s.barbarians[choice.tileId]!--;s.prisoners[playerId]!++;}
 if((card==='knighthood'||card==='swiftKnight')&&choice.edgeId){
  const id=playerId+':attackKnight:'+Array.from({length:6},(_,i)=>i).find(i=>!s.knights[playerId+':attackKnight:'+i]);
  s.knights[id]={id,ownerId:playerId,edgeId:choice.edgeId};
 }
 if(card==='treason'){
  attackGold(s,playerId,2);
  for(const id of choice.sourceIds??[])if(id!=='supply')s.barbarians[id]!--;
  for(const id of choice.targetIds??[])s.barbarians[id]=(s.barbarians[id]??0)+1;
 }
 s.discarded.push(card);delete s.pendingCard;
}
export function sameAttackChoice(a:AttackCardChoice,b:AttackCardChoice){
 return a.tileId===b.tileId&&a.edgeId===b.edgeId&&JSON.stringify(a.sourceIds??[])===JSON.stringify(b.sourceIds??[])&&JSON.stringify(a.targetIds??[])===JSON.stringify(b.targetIds??[]);
}
export function attackMoveOptions(world:WorldGraph,s:BarbarianAttackState,playerId:string,wheat:number){
 const choices:{knightId:string;edgeId:string;fast?:boolean}[]=[];
 for(const k of Object.values(s.knights).filter(k=>k.ownerId===playerId&&s.moving?.remaining[k.id])){
  for(const fast of [false,true]){
   if(fast&&!wheat)continue;
   for(const edgeId of attackKnightReach(world,k.edgeId,fast?5:3)){
    if(world.connections[edgeId]!.adjacentTileIds.includes(s.castleId)||Object.values(s.knights).some(o=>o.edgeId===edgeId))continue;
    choices.push({knightId:k.id,edgeId,...(fast?{fast:true}:{})});
   }
  }
 }
 return choices;
}
