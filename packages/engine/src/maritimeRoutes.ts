import {analyzeMaritimeGeography,type WorldGraph} from '@hexlands/world';
export interface ShipRoute {connectionId:string;ownerId:string;builtTurn:number;warship?:boolean}
export interface MaritimeRouteState {
 world:WorldGraph;
 structures:Record<string,{ownerId:string}>;
 roads:Record<string,{ownerId:string}>;
 ships:Record<string,ShipRoute>;
 pirateTileId:string;
 neutralVillageNodeIds?:string[];
 turnCount:number;
}
const ends=(world:WorldGraph,id:string)=>{const e=world.connections[id];return e?[e.fromNodeId,e.toNodeId]:[];};
const other=(world:WorldGraph,id:string,node:string)=>{const e=world.connections[id]!;return e.fromNodeId===node?e.toNodeId:e.fromNodeId;};
/** A road and a ship meet only at their owner's building. */
export function longestMaritimeRoutePath(s:MaritimeRouteState,owner:string){
 const edges=[...Object.entries(s.roads).filter(([,r])=>r.ownerId===owner).map(([id])=>({id,kind:'road'})),
  ...Object.values(s.ships).filter(r=>r.ownerId===owner).map(r=>({id:r.connectionId,kind:'ship'}))];
 let bestPath:string[]=[];
 const walk=(node:string,used:Set<string>,path:string[],kind?:string)=>{
  if(path.length>bestPath.length)bestPath=path;
  const building=s.structures[node];if(used.size&&building&&building.ownerId!==owner)return;
  for(const edge of edges){
   if(used.has(edge.id)||!ends(s.world,edge.id).includes(node)||kind&&kind!==edge.kind&&building?.ownerId!==owner)continue;
   const next=new Set(used);next.add(edge.id);walk(other(s.world,edge.id,node),next,[...path,edge.id],edge.kind);
  }
 };
 for(const edge of edges)for(const node of ends(s.world,edge.id))walk(node,new Set(),[]);
 return bestPath;
}
export function longestMaritimeRoute(s:MaritimeRouteState,owner:string){return longestMaritimeRoutePath(s,owner).length;}
/** Ships on any continuous ship-only line between two owned buildings are closed,
 * including when an opponent's building interrupts that line. */
export function closedShipRoutes(s:MaritimeRouteState,owner:string){
 const ships=Object.values(s.ships).filter(r=>r.ownerId===owner),closed=new Set<string>();
 const starts=Object.keys(s.structures).filter(n=>s.structures[n]!.ownerId===owner);
 const walk=(node:string,start:string,visited:Set<string>,path:string[])=>{
  if(node!==start&&(s.structures[node]?.ownerId===owner||s.neutralVillageNodeIds?.includes(node))){for(const id of path)closed.add(id);return;}
  for(const ship of ships){
   const id=ship.connectionId;if(path.includes(id)||!ends(s.world,id).includes(node))continue;
   const next=other(s.world,id,node);if(visited.has(next))continue;
   const seen=new Set(visited);seen.add(next);walk(next,start,seen,[...path,id]);
  }
 };
 for(const start of starts)walk(start,start,new Set([start]),[]);
 return closed;
}
export function shipPlacementReason(s:MaritimeRouteState,owner:string,id:string){
 const edge=s.world.connections[id],geo=analyzeMaritimeGeography(s.world);
 if(!edge||!['sea','coast'].includes(geo.connectionTypes[id]??''))return 'Choose a sea or coastal edge.';
 if(s.roads[id]||s.ships[id])return 'This edge is occupied.';
 if(edge.adjacentTileIds.includes(s.pirateTileId))return 'The pirate blocks this edge.';
 const connected=ends(s.world,id).some(node=>{
  const building=s.structures[node];if(building)return building.ownerId===owner;
  return Object.values(s.ships).some(ship=>ship.ownerId===owner&&ends(s.world,ship.connectionId).includes(node));
 });
 return connected?undefined:'Connect the ship to your building or shipping route.';
}
export function shipMovementReason(s:MaritimeRouteState,owner:string,id:string){
 const ship=s.ships[id],edge=s.world.connections[id];
 if(!ship||ship.ownerId!==owner||!edge)return 'Choose one of your ships.';
 if(ship.builtTurn===s.turnCount)return 'A ship built this turn cannot move.';
 if(edge.adjacentTileIds.includes(s.pirateTileId))return 'The pirate blocks this ship.';
 if(closedShipRoutes(s,owner).has(id))return 'A closed shipping route cannot move.';
 const others=Object.values(s.ships).filter(r=>r.ownerId===owner&&r.connectionId!==id);
 const endpoints=ends(s.world,id);
 let open=endpoints.some(node=>s.structures[node]?.ownerId!==owner&&!others.some(ship=>ends(s.world,ship.connectionId).includes(node)));
 if(!open){
  // A loop returning to its sole settlement may move either ship beside it.
  // A loop with no settlement may move any ship in the loop.
  const visited=new Set<string>([endpoints[0]!]),queue=[endpoints[0]!];
  while(queue.length){
   const node=queue.pop()!;
   for(const ship of others){
    const pair=ends(s.world,ship.connectionId);if(!pair.includes(node))continue;
    const next=other(s.world,ship.connectionId,node);
    if(!visited.has(next)){visited.add(next);queue.push(next);}
   }
  }
  if(visited.has(endpoints[1]!)){
   const anchors=[...visited].filter(n=>s.structures[n]?.ownerId===owner||s.neutralVillageNodeIds?.includes(n));
   open=anchors.length===0||anchors.length===1&&endpoints.includes(anchors[0]!);
  }
 }
 return open?undefined:'Only an open end ship may move.';
}
