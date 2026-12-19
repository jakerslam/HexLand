import type {WorldGraph} from '@hexlands/world';

/** Reserve the short walking corridor between a building and each connected road. */
export function settlementApproaches(world:WorldGraph,nodeId:string,roadIds:readonly string[]){
 const node=world.nodes[nodeId];
 if(!node)return (_x:number,_y:number)=>true;
 const paths=roadIds.flatMap(id=>{
  const road=world.connections[id];
  if(!road||road.fromNodeId!==nodeId&&road.toNodeId!==nodeId)return [];
  const other=world.nodes[road.fromNodeId===nodeId?road.toNodeId:road.fromNodeId];
  if(!other)return [];
  const dx=other.x-node.x,dy=other.y-node.y,length=Math.hypot(dx,dy);
  return length?[{dx:dx/length,dy:dy/length,length:Math.min(.7,length)}]:[];
 });
 return (x:number,y:number,margin=.26)=>{
  const dx=x-node.x,dy=y-node.y;
  return !paths.some(path=>{
   const along=Math.max(0,Math.min(path.length,dx*path.dx+dy*path.dy));
   return Math.hypot(dx-along*path.dx,dy-along*path.dy)<margin;
  });
 };
}
