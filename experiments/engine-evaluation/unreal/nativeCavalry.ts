/** Shared source-space framing for the separately exported horse and rider.
 * Unreal imports the horse with a 291.15 cm longest dimension. Both assets
 * retain the same rig origin, so they must use the same scale and pivot.
 */
export const NATIVE_CAVALRY_REFERENCE_CM=291.15;
export const NATIVE_CAVALRY_SIZE_CM=580;
export function cavalryPlacement(x:number,y:number,z:number,active:boolean,groundAt?: (x:number,y:number)=>number){
 const scale=NATIVE_CAVALRY_SIZE_CM/NATIVE_CAVALRY_REFERENCE_CM;
 const horseX=x+(active?0:-.022*scale),riderX=x+(active?0:.068*scale);
 return {
  // Source rig offsets are in metres; one board unit is 10 metres.
  horse:{x:horseX,y,z:groundAt?.(horseX,y)??z},
  rider:{x:riderX,y,z:(groundAt?.(riderX,y)??z)+(active?0:-.138*scale)},
  size:NATIVE_CAVALRY_SIZE_CM,scaleReference:NATIVE_CAVALRY_REFERENCE_CM
 };
}

import type {GameState} from '../../../packages/engine/src/index';
/** Find the shortest visual route over the same owned roads used by the engine.
 * The engine has already validated the move. Failure only skips animation.
 */
export function cavalryRoadPath(state:GameState,ownerId:string,from:string,to:string):string[]{
 const previous=new Map<string,string|null>([[from,null]]),queue=[from];
 const occupied=new Set([
  ...Object.values(state.structures).filter(s=>s.ownerId!==ownerId).map(s=>s.nodeId),
  ...Object.values(state.citiesKnights?.knights??{}).filter(k=>k.ownerId!==ownerId).map(k=>k.nodeId)
 ]);
 while(queue.length){
  const node=queue.shift()!;
  if(node===to){const path:string[]=[];let cursor:string|null=node;
   while(cursor!==null){path.unshift(cursor);cursor=previous.get(cursor)??null;}return path;}
  for(const road of Object.values(state.roads)){
   if(road.ownerId!==ownerId)continue;
   const edge=state.world.connections[road.connectionId];if(!edge)continue;
   const next=edge.fromNodeId===node?edge.toNodeId:edge.toNodeId===node?edge.fromNodeId:undefined;
   if(!next||previous.has(next)||(next!==to&&occupied.has(next)))continue;
   previous.set(next,node);queue.push(next);
  }
 }
 return [];
}
