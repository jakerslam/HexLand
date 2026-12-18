import type {GameState,DevelopmentCard} from './index';
import {PIRATE_SITES,PIRATE_FLEET_PATH,pirateDiagramNode} from './pirateIslands';
import {analyzeMaritimeGeography, type ResourceId} from '@hexlands/world';

export interface NavalFortress {nodeId:string;ownerId:string;remaining:number;beachheadNodeId?:string}
export interface NavalScenarioState {fleetPath:string[];fleetIndex:number;fortresses:Record<string,NavalFortress>;lastAttackTurn?:number}
const adjacent=(s:GameState,a:string,b:string)=>{
 const x=s.world.tiles[a],y=s.world.tiles[b];
 return !!x&&!!y&&Math.max(Math.abs(x.q-y.q),Math.abs(x.r-y.r),Math.abs(x.q+x.r-y.q-y.r))===1;
};
export function createNavalScenario(s:GameState):NavalScenarioState{
 if(s.expansion?.preset==='pirate'){
  const sites=s.players.length===3?[PIRATE_SITES[0],PIRATE_SITES[2],PIRATE_SITES[3]]:PIRATE_SITES;
  const fortresses:Record<string,NavalFortress>={};
  s.players.forEach((p,i)=>{const site=sites[i]!;fortresses[p.id]={ownerId:p.id,remaining:3,
   nodeId:pirateDiagramNode(s.world,site.fort[0],site.fort[1]),beachheadNodeId:pirateDiagramNode(s.world,site.beach[0],site.beach[1])};});
  return {fleetPath:[...PIRATE_FLEET_PATH],fleetIndex:7,fortresses};
 }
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
 const separated=(a:string,b:string)=>a!==b&&!Object.values(s.world.connections).some(e=>(e.fromNodeId===a&&e.toNodeId===b)||(e.fromNodeId===b&&e.toNodeId===a));
 const pairs=coast.flatMap(fort=>{
  const distances=navalDistanceToFortress(s,'',fort.id);
  return coast.filter(beach=>beach.id!==fort.id&&distances.has(beach.id)&&
   (reachable.get(beach.id)??Infinity)+(distances.get(beach.id)??Infinity)===reachable.get(fort.id))
   .map(beach=>({fort:fort.id,beach:beach.id,distance:reachable.get(fort.id)!,leg:distances.get(beach.id)!}));
 }).sort((a,b)=>a.distance-b.distance||a.leg-b.leg||a.fort.localeCompare(b.fort)||a.beach.localeCompare(b.beach));
 const choose=(selected:typeof pairs):typeof pairs|undefined=>{
  if(selected.length===s.players.length)return selected;
  for(const pair of pairs){
   if(selected.some(p=>!separated(p.fort,pair.fort)||p.beach===pair.beach||p.beach===pair.fort||p.fort===pair.beach))continue;
   const result=choose([...selected,pair]);if(result)return result;
  }
 };
 let sites=choose([]);
 if(!sites){
  // Some procedural islands have too few distinct shortest approaches.
  // Keep those older layouts playable and use the fortress as the waypoint.
  const forts:string[]=[];
  const select=(start:number):boolean=>{
   if(forts.length===s.players.length)return true;
   for(let i=start;i<coast.length;i++)if(forts.every(f=>separated(f,coast[i]!.id))){
    forts.push(coast[i]!.id);if(select(i+1))return true;forts.pop();
   }
   return false;
  };
  if(!select(0))throw Error('The pirate island has insufficient fortress sites.');
  const usedBeaches=new Set<string>();
  sites=forts.map(fort=>{
   const beach=pairs.find(p=>p.fort===fort&&!forts.includes(p.beach)&&!usedBeaches.has(p.beach))?.beach??'';
   if(beach)usedBeaches.add(beach);
   return {fort,beach,distance:0,leg:0};
  });
 }
 s.players.forEach((p,i)=>{const site=sites![i]!;fortresses[p.id]={nodeId:site.fort,...(site.beach?{beachheadNodeId:site.beach}:{}),ownerId:p.id,remaining:3};});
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
 const starts=Object.values(s.structures).filter(x=>x.ownerId===playerId&&navalHomeNode(s,x.nodeId)).map(x=>x.nodeId);
 const queue=starts.map(node=>({node,path:[] as string[],beach:node===fortress.beachheadNodeId})),seen=new Set(starts.map(n=>n+':false'));
 for(let i=0;i<queue.length;i++){
  const {node,path,beach}=queue[i]!;
  if(node===fortress.nodeId&&(beach||!fortress.beachheadNodeId))return path;
  if(s.structures[node]&&s.structures[node]!.ownerId!==playerId)continue;
  for(const ship of ships){
   const edge=s.world.connections[ship.connectionId];if(!edge)continue;
   const next=edge.fromNodeId===node?edge.toNodeId:edge.toNodeId===node?edge.fromNodeId:undefined;
   if(next){const visited=beach||next===fortress.beachheadNodeId,key=next+':'+visited;if(!seen.has(key)){seen.add(key);queue.push({node:next,path:[...path,ship.connectionId],beach:visited});}}
  }
 }
}
/** Distance from the player's starting land network along owned ships. */
export function convertibleShipIds(s:GameState,playerId:string):string[]{
 if(!s.naval)return [];
 const route=planNavalRoute(s,playerId);
 const first=route.find(id=>s.expansion?.ships[id]?.ownerId===playerId&&!s.expansion.ships[id]!.warship);
 if(first)return [first];
 return [];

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
export function navalDistanceToFortress(s:GameState,playerId:string,explicitNodeId?:string):Map<string,number>{
 const nodeId=explicitNodeId??s.naval?.fortresses[playerId]?.nodeId,dist=new Map<string,number>();if(!nodeId)return dist;
 const cache=fortressDistanceCache.get(s.world)??new Map<string,Map<string,number>>();
 fortressDistanceCache.set(s.world,cache);
 const cached=cache.get(nodeId);if(cached)return cached;
 const geography=analyzeMaritimeGeography(s.world),queue=[nodeId],adj=new Map<string,string[]>();dist.set(nodeId,0);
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
 cache.set(nodeId,dist);
 return dist;
}
/** Distances over currently available sea edges. Opposing buildings stop a
 * route and occupied edges cannot be used. The world-only cache above remains
 * useful when assigning the initial sites. */
const liveDistances=new WeakMap<GameState,Map<string,Map<string,number>>>();
export function navalLiveDistance(s:GameState,owner:string,goal:string):Map<string,number>{
 const cache=liveDistances.get(s)??new Map<string,Map<string,number>>(),key=owner+':'+goal;
 liveDistances.set(s,cache);const cached=cache.get(key);if(cached)return cached;
 const geo=analyzeMaritimeGeography(s.world),adj=new Map<string,string[]>();
 for(const e of Object.values(s.world.connections)){
  if(!['sea','coast'].includes(geo.connectionTypes[e.id]??'')||s.roads[e.id]||
   s.expansion?.ships[e.id]&&s.expansion.ships[e.id]!.ownerId!==owner||
   e.adjacentTileIds.includes(s.expansion?.pirateTileId??'')||
   e.adjacentTileIds.some(id=>!!s.expansion?.fogTiles?.[id]))continue;
  for(const n of [e.fromNodeId,e.toNodeId]){const a=adj.get(n)??[];a.push(e.fromNodeId===n?e.toNodeId:e.fromNodeId);adj.set(n,a);}
 }
 const dist=new Map([[goal,0]]),queue=[goal];
 for(let i=0;i<queue.length;i++){
  const n=queue[i]!;
  if(n!==goal&&s.structures[n]&&s.structures[n]!.ownerId!==owner)continue;
  for(const next of adj.get(n)??[])if(!dist.has(next)){
   dist.set(next,dist.get(n)!+1);queue.push(next);
  }
 }
 cache.set(key,dist);return dist;
}
export function navalResourceChoice(s:GameState):ResourceId|undefined{
 return (['wood','brick','ore','wheat','wool'] as ResourceId[]).find(r=>s.bank[r]>0);
}
/** Shortest navigable route, accounting for existing ships and known obstacles.
 * Only public geography is consulted. Existing ships cost zero new pieces. */
/** Plan a route through the beachhead using the same shortest-line constraints
 * as placement. Existing owned edges cost no additional ships. */
export function planNavalRoute(s:GameState,playerId:string):string[]{
 const fort=s.naval?.fortresses[playerId];if(!fort?.remaining)return [];
 const geo=analyzeMaritimeGeography(s.world),adj=new Map<string,string[]>();
 const beach=fort.beachheadNodeId??fort.nodeId;
 const toBeach=navalLiveDistance(s,playerId,beach),toFort=navalLiveDistance(s,playerId,fort.nodeId);
 for(const e of Object.values(s.world.connections)){
  if(!['sea','coast'].includes(geo.connectionTypes[e.id]??'')||s.roads[e.id]||
   s.expansion?.ships[e.id]&&s.expansion.ships[e.id]!.ownerId!==playerId||
   e.adjacentTileIds.includes(s.expansion?.pirateTileId??'')||
   e.adjacentTileIds.some(id=>!!s.expansion?.fogTiles?.[id]))continue;
  for(const node of [e.fromNodeId,e.toNodeId]){const a=adj.get(node)??[];a.push(e.id);adj.set(node,a);}
 }
 type Step={node:string;path:string[];offshore:boolean;beached:boolean;cost:number};
 const queue:Step[]=Object.values(s.structures).filter(x=>x.ownerId===playerId&&navalHomeNode(s,x.nodeId))
  .map(x=>({node:x.nodeId,path:[],offshore:false,beached:x.nodeId===beach,cost:0}));
 const best=new Map<string,number>();
 while(queue.length){
  queue.sort((a,b)=>a.cost-b.cost||a.node.localeCompare(b.node));
  const step=queue.shift()!,key=step.node+':'+step.offshore+':'+step.beached;
  if((best.get(key)??Infinity)<=step.cost)continue;best.set(key,step.cost);
  if(step.node===fort.nodeId&&step.beached)return step.path;
  if(s.structures[step.node]&&s.structures[step.node]!.ownerId!==playerId)continue;
  for(const id of adj.get(step.node)??[]){
   if(step.path.includes(id))continue;
   const edge=s.world.connections[id]!,next=edge.fromNodeId===step.node?edge.toNodeId:edge.fromNodeId;
   if(next===fort.nodeId&&!step.beached&&next!==beach)continue;
   const homeEdge=navalHomeNode(s,step.node)&&navalHomeNode(s,next);
   if(step.offshore&&homeEdge)continue;
   if(!homeEdge){
    if(!step.offshore&&s.structures[step.node]?.ownerId!==playerId&&
     !step.path.some(edgeId=>!!s.expansion?.ships[edgeId]&&
      [s.world.connections[edgeId]!.fromNodeId,s.world.connections[edgeId]!.toNodeId].includes(step.node)))continue;
    const distance=step.beached?toFort:toBeach;
    if((distance.get(step.node)??Infinity)!==(distance.get(next)??Infinity)+1)continue;
   }
   queue.push({node:next,path:[...step.path,id],offshore:step.offshore||!homeEdge,
    beached:step.beached||next===beach,cost:step.cost+(s.expansion?.ships[id]?0:1)+.001});
  }
 }
 return [];
}

/** The main island is the connected landmass containing the home tile. */
export function navalHomeNode(s:GameState,nodeId:string){
 const geo=analyzeMaritimeGeography(s.world),home=geo.islandByTile[s.expansion?.homeTileId??''];
 return !!home&&!!s.world.nodes[nodeId]?.adjacentTileIds.some(id=>geo.islandByTile[id]===home);
}
/** Enforce the single shortest offshore line in the Pirate Islands scenario.
 * Main-island coastal routes retain the ordinary shipping rules. */
export function navalShipPlacementReason(s:GameState,owner:string,id:string,removedId?:string){
 if(!s.naval)return;
 const edge=s.world.connections[id],fort=s.naval.fortresses[owner];
 if(!edge||!fort)return;
 const homeEdge=navalHomeNode(s,edge.fromNodeId)&&navalHomeNode(s,edge.toNodeId);
 if(homeEdge)return;
 const offshore=Object.values(s.expansion?.ships??{}).filter(ship=>ship.ownerId===owner&&ship.connectionId!==removedId)
  .map(ship=>s.world.connections[ship.connectionId]).filter((e):e is NonNullable<typeof e>=>!!e&&!(navalHomeNode(s,e.fromNodeId)&&navalHomeNode(s,e.toNodeId)));
 const endpoints=[edge.fromNodeId,edge.toNodeId];
 const reached=!!fort.beachheadNodeId&&offshore.some(e=>e.fromNodeId===fort.beachheadNodeId||e.toNodeId===fort.beachheadNodeId);
 const goal=!reached&&fort.beachheadNodeId?fort.beachheadNodeId:fort.nodeId;
 const distance=navalLiveDistance(s,owner,goal);
 if(!offshore.length){
  const roots=endpoints.filter(n=>navalHomeNode(s,n)&&(s.structures[n]?.ownerId===owner||
   Object.values(s.expansion?.ships??{}).some(ship=>ship.ownerId===owner&&ship.connectionId!==removedId&&
    [s.world.connections[ship.connectionId]!.fromNodeId,s.world.connections[ship.connectionId]!.toNodeId].includes(n))));
  if(!roots.length)return 'Start your pirate route at your coastal building on the main island.';
  if(!roots.some(root=>Number.isFinite(distance.get(root))&&distance.get(root)===distance.get(endpoints.find(n=>n!==root)!)!+1))
   return 'The pirate route must follow a shortest path to your fortress.';
  return;
 }
 const degree=new Map<string,number>();
 for(const e of offshore)for(const n of [e.fromNodeId,e.toNodeId])degree.set(n,(degree.get(n)??0)+1);
 const ends=endpoints.filter(n=>degree.get(n)===1&&!navalHomeNode(s,n));
 if(ends.length!==1||degree.has(endpoints.find(n=>n!==ends[0])!))return 'Your offshore shipping line cannot branch.';
 const end=ends[0]!,next=endpoints.find(n=>n!==end)!;
 if(!Number.isFinite(distance.get(end))||distance.get(end)!==distance.get(next)!+1)return 'The pirate route must follow a shortest path to your fortress.';
 return;
}

/** Whether the owner's continuous ship line reaches a specific node. */
export function navalReachesNode(s:GameState,owner:string,target:string){
 const queue=Object.values(s.structures).filter(x=>x.ownerId===owner&&navalHomeNode(s,x.nodeId)).map(x=>x.nodeId);
 const seen=new Set(queue),ships=Object.values(s.expansion?.ships??{}).filter(x=>x.ownerId===owner);
 for(let i=0;i<queue.length;i++){
  const node=queue[i]!;if(node===target)return true;
  if(s.structures[node]&&s.structures[node]!.ownerId!==owner)continue;
  for(const ship of ships){
   const edge=s.world.connections[ship.connectionId];if(!edge)continue;
   const next=edge.fromNodeId===node?edge.toNodeId:edge.toNodeId===node?edge.fromNodeId:undefined;
   if(next&&!seen.has(next)){seen.add(next);queue.push(next);}
  }
 }
 return false;
}

/** Seed the scenario's coastal settlement and ship before ordinary setup. */
export function placeNavalStartingHarbors(s:GameState){
 if(!s.naval||!s.expansion)return;
 const geo=analyzeMaritimeGeography(s.world);
 if(s.expansion.preset==='pirate'){
  const sites=s.players.length===3?[PIRATE_SITES[0],PIRATE_SITES[2],PIRATE_SITES[3]]:PIRATE_SITES;
  s.players.forEach((p,i)=>{
   const site=sites[i]!,node=pirateDiagramNode(s.world,site.start[0],site.start[1]),target=pirateDiagramNode(s.world,site.beach[0],site.beach[1]);
   const dest=s.world.nodes[target]!;
   const edges=Object.values(s.world.connections).filter(e=>e.kind==='perimeter'&&geo.connectionTypes[e.id]==='coast'&&[e.fromNodeId,e.toNodeId].includes(node));
   const distance=(id:string)=>{const e=s.world.connections[id]!,n=s.world.nodes[e.fromNodeId===node?e.toNodeId:e.fromNodeId]!;return Math.hypot(n.x-dest.x,n.y-dest.y);};
   edges.sort((a,b)=>distance(a.id)-distance(b.id)||a.id.localeCompare(b.id));
   if(!edges[0])throw Error('Missing printed Pirate Islands starting harbor.');
   s.structures[node]={id:'s:'+node,nodeId:node,ownerId:p.id,level:1};
   s.expansion!.ships[edges[0].id]={connectionId:edges[0].id,ownerId:p.id,builtTurn:-1};
   p.victoryPoints=1;
  });
  s.robberTileId='';return;
 }
 const coast=Object.values(s.world.nodes).filter(n=>n.type==='vertex'&&navalHomeNode(s,n.id))
  .flatMap(n=>Object.values(s.world.connections).filter(e=>[e.fromNodeId,e.toNodeId].includes(n.id)&&
   geo.connectionTypes[e.id]==='coast'&&navalHomeNode(s,e.fromNodeId)&&navalHomeNode(s,e.toNodeId)).map(e=>({node:n.id,edge:e.id})));
 const chosen:{node:string;edge:string}[]=[];
 const adjacentNodes=(a:string,b:string)=>Object.values(s.world.connections).some(e=>
  e.kind==='perimeter'&&((e.fromNodeId===a&&e.toNodeId===b)||(e.fromNodeId===b&&e.toNodeId===a)));
 const choose=(i:number):boolean=>{
  if(i===s.players.length)return true;
  const owner=s.players[i]!.id,fort=s.naval!.fortresses[owner]!,dist=navalDistanceToFortress(s,owner);
  const toBeach=navalDistanceToFortress(s,owner,fort.beachheadNodeId??fort.nodeId);
  const leg=dist.get(fort.beachheadNodeId??fort.nodeId)??Infinity;
  const viable=(n:string)=>{
   const distance=toBeach.get(n);
   return distance!==undefined&&dist.get(n)===distance+leg&&Object.values(s.world.connections).some(e=>{
    if(![e.fromNodeId,e.toNodeId].includes(n)||!['sea','coast'].includes(geo.connectionTypes[e.id]??''))return false;
    const next=e.fromNodeId===n?e.toNodeId:e.fromNodeId;
    return !navalHomeNode(s,next)&&toBeach.get(next)===distance-1;
   });
  };
  const candidates=[...coast].sort((a,b)=>{
   const spread=(n:string)=>chosen.length?Math.min(...chosen.map(c=>{
    const x=s.world.nodes[n]!,y=s.world.nodes[c.node]!;return Math.hypot(x.x-y.x,x.y-y.y);
   })):0;
   const edgeProgress=(c:{node:string;edge:string})=>{
    const e=s.world.connections[c.edge]!,other=e.fromNodeId===c.node?e.toNodeId:e.fromNodeId;
    return (toBeach.get(c.node)??Infinity)-(toBeach.get(other)??Infinity);
   };
   return Number(viable(b.node))-Number(viable(a.node))||(dist.get(a.node)??Infinity)-(dist.get(b.node)??Infinity)||
    edgeProgress(b)-edgeProgress(a)||spread(b.node)-spread(a.node)||a.node.localeCompare(b.node)||a.edge.localeCompare(b.edge);
  });
  for(const c of candidates){
   if(chosen.some(p=>p.node===c.node||p.edge===c.edge||adjacentNodes(p.node,c.node)))continue;
   chosen.push(c);if(choose(i+1))return true;chosen.pop();
  }
  return false;
 };
 if(!choose(0))throw new Error('The main island lacks starting coastal locations.');
 chosen.forEach((c,i)=>{
  const ownerId=s.players[i]!.id;
  s.structures[c.node]={id:'s:'+c.node,nodeId:c.node,ownerId,level:1};
  s.expansion!.ships[c.edge]={connectionId:c.edge,ownerId,builtTurn:-1};
  s.players[i]!.victoryPoints=1;
 });
 s.robberTileId='';
}
