export interface ScreenPoint {x:number;y:number}
export interface ScreenNode {id:string;point:ScreenPoint}
export interface ScreenConnection {id:string;from:ScreenPoint;to:ScreenPoint;path?:ScreenPoint[]}
export const NODE_PICK_TOLERANCE_PX=24;
export const CONNECTION_PICK_TOLERANCE_PX=24;

function distanceToSegment(point:ScreenPoint,a:ScreenPoint,b:ScreenPoint){
 const dx=b.x-a.x,dy=b.y-a.y,lengthSquared=dx*dx+dy*dy;
 if(lengthSquared===0)return Math.hypot(point.x-a.x,point.y-a.y);
 const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/lengthSquared));
 return Math.hypot(point.x-(a.x+t*dx),point.y-(a.y+t*dy));
}
function unambiguousNearest<T extends {id:string;distance:number}>(candidates:T[],tolerance:number,ambiguity=Math.max(2,tolerance*.25)){
 candidates.sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));
 const best=candidates[0],next=candidates[1];
 if(!best||best.distance>tolerance)return null;
 // At junctions several objects meet. Refuse a click that cannot identify one
 // connection clearly instead of arbitrarily choosing a neighboring edge.
 if(next&&next.distance-best.distance<ambiguity)return null;
 return best.id;
}
export function pickNodeAt(point:ScreenPoint,nodes:ScreenNode[],tolerance=9){
 return unambiguousNearest(nodes.map(node=>({id:node.id,distance:Math.hypot(point.x-node.point.x,point.y-node.point.y)})),tolerance);
}
export function pickConnectionAt(point:ScreenPoint,connections:ScreenConnection[],tolerance=7,ambiguity=Math.max(2,tolerance*.25)){
 return unambiguousNearest(connections.map(connection=>{const path=connection.path?.length?connection.path:[connection.from,connection.to];let distance=Infinity;for(let index=0;index<path.length-1;index++)distance=Math.min(distance,distanceToSegment(point,path[index],path[index+1]));return{id:connection.id,distance};}),tolerance,ambiguity);
}
