import type {GameState,DevelopmentCard} from './index';
import {analyzeMaritimeGeography, type ResourceId} from '@hexlands/world';

export interface NavalFortress {nodeId:string;ownerId:string;remaining:number}
export interface NavalScenarioState {fleetPath:string[];fleetIndex:number;fortresses:Record<string,NavalFortress>;lastAttackTurn?:number}
const adjacent=(s:GameState,a:string,b:string)=>{
 const x=s.world.tiles[a],y=s.world.tiles[b];
 return !!x&&!!y&&Math.max(Math.abs(x.q-y.q),Math.abs(x.r-y.r),Math.abs(x.q+x.r-y.q-y.r))===1;
};
export function createNavalScenario(s:GameState):NavalScenarioState{
 const island=new Set(s.expansion?.pirateIslandTileIds??[]);
 const geo=analyzeMaritimeGeography(s.world),home=geo.islandByTile[s.expansion?.homeTileId??''];
 const reachable=new Map<string,number>(),queue:string[]=[];
 for(const node of Object.values(s.world.nodes))if(node.adjacentTileIds.some(id=>geo.islandByTile[id]===home)){
  reachable.set(node.id,0);queue.push(node.id);
 }
 const adjacency=new Map<string,string[]>();
 for(const edge of Object.values(s.world.connections)){
  if(!['sea','coast'].includes(geo.connectionTypes[edge.id]??'')||edge.adjacentTileIds.some(id=>!!s.expansion?.fogTiles?.[id]))continue;
  for(const node of [edge.fromNodeId,edge.toNodeId]){const list=adjacency.get(node)??[];list.push(edge.fromNodeId===node?edge.toNodeId:edge.fromNodeId);adjacency.set(node,list);}
 }
 for(let i=0;i<queue.length;i++)for(const next of adjacency.get(queue[i]!)??[])if(!reachable.has(next)){reachable.set(next,reachable.get(queue[i]!)!+1);queue.push(next);}
 const coast=Object.values(s.world.nodes).filter(n=>n.type==='vertex'&&reachable.has(n.id)&&n.adjacentTileIds.some(t=>island.has(t))&&n.adjacentTileIds.some(t=>s.world.tiles[t]?.terrainId==='lake')).sort((a,b)=>(reachable.get(a.id)??Infinity)-(reachable.get(b.id)??Infinity)||a.id.localeCompare(b.id));
 const fortresses:Record<string,NavalFortress>={};
 const separated=(a:string,b:string)=>a!==b&&!Object.values(s.world.connections).some(e=>(e.fromNodeId===a&&e.toNodeId===b)||(e.toNodeId===a&&e.fromNodeId===b));
 const choose=(start:number,ids:string[]):string[]|undefined=>{
  if(ids.length===s.players.length)return ids;
  for(let i=start;i<coast.length;i++){const id=coast[i]!.id;if(ids.every(other=>separated(id,other))){const result=choose(i+1,[...ids,id]);if(result)return result;}}
 };
 const sites=choose(0,[]);if(!sites)throw Error('The pirate island has insufficient fortress sites.');
 s.players.forEach((p,i)=>{fortresses[p.id]={nodeId:sites[i]!,ownerId:p.id,remaining:3};});
 const waters=Object.values(s.world.tiles).filter(t=>t.terrainId==='lake'&&!s.expansion?.fogTiles?.[t.id]&&[...island].some(i=>adjacent(s,t.id,i))).map(t=>t.id).sort();
 // Find a closed, adjacent patrol circuit around the island.
 let path:string[]=[];
 const visit=(current:string,route:string[]):boolean=>{
  for(const next of waters){
   if(!adjacent(s,current,next))continue;
   if(next===route[0]&&route.length>=4){path=route;return true;}
   if(!route.includes(next)&&visit(next,[...route,next]))return true;
  }
  return false;
 };
 if(waters[0])visit(waters[0],[waters[0]]);
 if(!path.length&&waters[0]){
  const outward=[waters[0]];
  while(true){const next=waters.find(t=>!outward.includes(t)&&adjacent(s,outward[outward.length-1]!,t));if(!next)break;outward.push(next);}
  path=[...outward,...outward.slice(1,-1).reverse()];
 }
 if(path.length<2)throw Error('The pirate island lacks a navigable patrol route.');
 return {fleetPath:path,fleetIndex:0,fortresses};
}
export function fortressAt(s:GameState,nodeId:string){
 return Object.values(s.naval?.fortresses??{}).find(f=>f.nodeId===nodeId&&f.remaining>0);
}
export function navalRoute(s:GameState,playerId:string):string[]|undefined{
 const fortress=s.naval?.fortresses[playerId];if(!fortress)return;
 const ships=Object.values(s.expansion?.ships??{}).filter(x=>x.ownerId===playerId);
 const starts=Object.values(s.structures).filter(x=>x.ownerId===playerId).map(x=>x.nodeId);
 const queue=starts.map(node=>({node,path:[] as string[]})),seen=new Set(starts);
 for(let i=0;i<queue.length;i++){
  const {node,path}=queue[i]!;
  if(node===fortress.nodeId)return path;
  if(s.structures[node]&&s.structures[node]!.ownerId!==playerId)continue;
  for(const ship of ships){
   const edge=s.world.connections[ship.connectionId];if(!edge)continue;
   const next=edge.fromNodeId===node?edge.toNodeId:edge.toNodeId===node?edge.fromNodeId:undefined;
   if(next&&!seen.has(next)){seen.add(next);queue.push({node:next,path:[...path,ship.connectionId]});}
  }
 }
}
/** Distance from the player's starting land network along owned ships. */
export function convertibleShipIds(s:GameState,playerId:string):string[]{
 if(!s.naval)return [];
 const ships=Object.values(s.expansion?.ships??{}).filter(x=>x.ownerId===playerId);
 const nodes=new Set(Object.values(s.structures).filter(x=>x.ownerId===playerId&&s.world.nodes[x.nodeId]?.adjacentTileIds.some(t=>{
  const home=s.expansion?.homeTileId; if(!home)return false;
  const a=s.world.tiles[t],b=s.world.tiles[home];return !!a&&!!b&&a.terrainId!=='lake'&&!s.expansion?.pirateIslandTileIds?.includes(t)&&!s.expansion?.fogTiles?.[t];
 } )).map(x=>x.nodeId));
 const distance=new Map([...nodes].map(n=>[n,0])),queue=[...nodes];
 for(let i=0;i<queue.length;i++){
  const node=queue[i]!;
  for(const ship of ships){
   const edge=s.world.connections[ship.connectionId];if(!edge)continue;
   const next=edge.fromNodeId===node?edge.toNodeId:edge.toNodeId===node?edge.fromNodeId:undefined;
   if(next&&!distance.has(next)){distance.set(next,distance.get(node)!+1);queue.push(next);}
  }
 }
 const normal=ships.filter(x=>!x.warship).map(x=>{
  const e=s.world.connections[x.connectionId]!;
  return {id:x.connectionId,d:Math.min(distance.get(e.fromNodeId)??Infinity,distance.get(e.toNodeId)??Infinity)};
 }).filter(x=>Number.isFinite(x.d));
 const min=Math.min(...normal.map(x=>x.d));return normal.filter(x=>x.d===min).map(x=>x.id);
}
export function navalCardEligible(s:GameState,card:DevelopmentCard):boolean{
 return !!s.naval&&!card.played&&card.boughtTurn<s.turnCount&&(card.type==='knight'||card.type==='victoryPoint'&&s.players.length===4);
}
export function navalAttackReason(s:GameState,playerId:string):string|undefined{
 const f=s.naval?.fortresses[playerId];if(!f||f.remaining===0)return 'No active fortress.';
 if(!navalRoute(s,playerId)?.length)return 'Connect a shipping route to your fortress first.';
}
export function navalFleetPosition(s:GameState){return s.naval?.fleetPath[s.naval.fleetIndex];}
export function navalFleetTargets(s:GameState):string[]{
 const tile=navalFleetPosition(s);if(!tile)return [];
 return [...new Set(Object.values(s.structures).filter(x=>s.world.nodes[x.nodeId]?.adjacentTileIds.includes(tile)).map(x=>x.ownerId))];
}
export function navalWarshipCount(s:GameState,playerId:string){return Object.values(s.expansion?.ships??{}).filter(x=>x.ownerId===playerId&&x.warship).length;}
const fortressDistanceCache=new WeakMap<GameState['world'],Map<string,Map<string,number>>>();
export function navalDistanceToFortress(s:GameState,playerId:string):Map<string,number>{
 const fort=s.naval?.fortresses[playerId],dist=new Map<string,number>();if(!fort)return dist;
 const cache=fortressDistanceCache.get(s.world)??new Map<string,Map<string,number>>();
 fortressDistanceCache.set(s.world,cache);
 const cached=cache.get(fort.nodeId);if(cached)return cached;
 const geography=analyzeMaritimeGeography(s.world),queue=[fort.nodeId],adj=new Map<string,string[]>();dist.set(fort.nodeId,0);
 for(const edge of Object.values(s.world.connections)){
  if(!['sea','coast'].includes(geography.connectionTypes[edge.id]??''))continue;
  for(const [from,to] of [[edge.fromNodeId,edge.toNodeId],[edge.toNodeId,edge.fromNodeId]]){
   const neighbors=adj.get(from!)??[];neighbors.push(to!);adj.set(from!,neighbors);
  }
 }
 for(let i=0;i<queue.length;i++){
  const node=queue[i]!;
  for(const next of adj.get(node)??[])if(!dist.has(next)){dist.set(next,dist.get(node)!+1);queue.push(next);}
 }
 cache.set(fort.nodeId,dist);
 return dist;
}
export function navalResourceChoice(s:GameState):ResourceId|undefined{
 return (['wood','brick','ore','wheat','wool'] as ResourceId[]).find(r=>s.bank[r]>0);
}
/** Shortest navigable route, accounting for existing ships and known obstacles.
 * Only public geography is consulted. Existing ships cost zero new pieces. */
export function planNavalRoute(s:GameState,playerId:string):string[]{
 const fort=s.naval?.fortresses[playerId];if(!fort?.remaining)return [];
 const geo=analyzeMaritimeGeography(s.world),adj=new Map<string,string[]>();
 for(const e of Object.values(s.world.connections)){
  if(!['sea','coast'].includes(geo.connectionTypes[e.id]??'')||s.roads[e.id]||
   s.expansion?.ships[e.id]&&s.expansion.ships[e.id]!.ownerId!==playerId||
   e.adjacentTileIds.includes(s.expansion?.pirateTileId??'')||
   e.adjacentTileIds.some(id=>!!s.expansion?.fogTiles?.[id]))continue;
  for(const node of [e.fromNodeId,e.toNodeId]){const a=adj.get(node)??[];a.push(e.id);adj.set(node,a);}
 }
 const queue=Object.values(s.structures).filter(x=>x.ownerId===playerId).map(x=>x.nodeId);
 const costs=new Map(queue.map(n=>[n,0])),paths=new Map<string,string[]>(queue.map(n=>[n,[]]));
 const visited=new Set<string>();
 while(true){
  let node:string|undefined,best=Infinity;
  for(const [n,c] of costs)if(!visited.has(n)&&c<best){node=n;best=c;}
  if(!node)return [];
  if(node===fort.nodeId)return paths.get(node)??[];
  visited.add(node);
  if(s.structures[node]&&s.structures[node]!.ownerId!==playerId)continue;
  for(const id of adj.get(node)??[]){
   const e=s.world.connections[id]!,next=e.fromNodeId===node?e.toNodeId:e.fromNodeId;
   const cost=best+(s.expansion?.ships[id]?0:1)+.001;
   if(cost<(costs.get(next)??Infinity)){costs.set(next,cost);paths.set(next,[...(paths.get(node)??[]),id]);}
  }
 }
}
