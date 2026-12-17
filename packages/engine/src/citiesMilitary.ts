import type {GameState} from './index';
import type {Knight} from './citiesKnights';

export function knightAt(state:GameState,nodeId:string):Knight|undefined {
 return Object.values(state.citiesKnights?.knights??{}).find(k=>k.nodeId===nodeId);
}
export function knightSupply(state:GameState,ownerId:string,strength:number) {
 return 2-Object.values(state.citiesKnights?.knights??{}).filter(k=>k.ownerId===ownerId&&k.strength===strength).length;
}
export function onOwnedRoad(state:GameState,ownerId:string,nodeId:string) {
 return Object.values(state.roads).some(r=>r.ownerId===ownerId&&[state.world.connections[r.connectionId]?.fromNodeId,state.world.connections[r.connectionId]?.toNodeId].includes(nodeId));
}
export function knightDestinations(state:GameState,knight:Knight,allowDisplacement=true):string[] {
 const visited=new Set([knight.nodeId]),queue=[knight.nodeId],destinations:string[]=[];
 while(queue.length) {
  const node=queue.pop()!;
  for(const road of Object.values(state.roads)) {
   if(road.ownerId!==knight.ownerId)continue;
   const edge=state.world.connections[road.connectionId]!;
   if(edge.fromNodeId!==node&&edge.toNodeId!==node)continue;
   const next=edge.fromNodeId===node?edge.toNodeId:edge.fromNodeId;
   if(visited.has(next))continue;visited.add(next);
   const building=state.structures[next],other=knightAt(state,next);
   if(building||other) {
    if(building?.ownerId===knight.ownerId||other?.ownerId===knight.ownerId)queue.push(next);
    else if(!building&&other&&allowDisplacement&&knight.strength>other.strength)destinations.push(next);
   } else {destinations.push(next);queue.push(next);}
  }
 }
 return destinations.sort();
}
export function knightCanAct(state:GameState,knight:Knight) {
 return knight.active&&knight.activatedTurn!==state.turnCount;
}
export function metropolisAt(state:GameState,nodeId:string) {
 return Object.values(state.citiesKnights?.metropolises??{}).some(m=>m?.nodeId===nodeId);
}
export function invasionStrength(state:GameState) {
 const cities=Object.values(state.structures).filter(s=>s.level===2).length;
 const contributions=Object.fromEntries(state.players.map(p=>[p.id,0]));
 for(const k of Object.values(state.citiesKnights?.knights??{}))if(k.active)contributions[k.ownerId]!+=k.strength;
 const metropolises=Object.values(state.citiesKnights?.metropolises??{}).filter(Boolean).length;
 return {cities:cities+metropolises,contributions,defenders:Object.values(contributions).reduce((a,b)=>a+b,0)};
}
