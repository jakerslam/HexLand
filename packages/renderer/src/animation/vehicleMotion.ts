export type RoutePoint={x:number;y:number};
export type VehicleRoute={points:RoutePoint[];lengths:number[];length:number};

/** Round only the corners, keeping straight sections on the road centerline. */
export function createVehicleRoute(path:readonly RoutePoint[],cornerRadius=.12):VehicleRoute {
 const points:RoutePoint[]=[];
 const add=(p:RoutePoint)=>{const last=points.at(-1);if(!last||Math.hypot(p.x-last.x,p.y-last.y)>1e-7)points.push({...p});};
 if(path.length)add(path[0]!);
 for(let i=1;i<path.length-1;i++){
  const a=path[i-1]!,b=path[i]!,c=path[i+1]!,ab=Math.hypot(b.x-a.x,b.y-a.y),bc=Math.hypot(c.x-b.x,c.y-b.y);
  if(!ab||!bc){add(b);continue;}
  const r=Math.max(0,Math.min(cornerRadius,ab*.3,bc*.3));
  const start={x:b.x+(a.x-b.x)*r/ab,y:b.y+(a.y-b.y)*r/ab};
  const end={x:b.x+(c.x-b.x)*r/bc,y:b.y+(c.y-b.y)*r/bc};
  add(start);
  for(let j=1;j<=8;j++){const t=j/8,u=1-t;add({x:u*u*start.x+2*u*t*b.x+t*t*end.x,y:u*u*start.y+2*u*t*b.y+t*t*end.y});}
 }
 if(path.length>1)add(path.at(-1)!);
 const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i]!.x,p.y-points[i]!.y));
 return {points,lengths,length:lengths.reduce((a,b)=>a+b,0)};
}
export function sampleVehicleRoute(route:VehicleRoute,distance:number){
 const d=Math.max(0,Math.min(route.length,distance));let remaining=d,index=0;
 while(index<route.lengths.length-1&&remaining>route.lengths[index]!){remaining-=route.lengths[index]!;index++;}
 const a=route.points[index]??{x:0,y:0},b=route.points[index+1]??a;
 const t=Math.min(1,remaining/(route.lengths[index]||1));
 return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,heading:Math.atan2(b.y-a.y,b.x-a.x),distance:d};
}
export function wheelAngle(distance:number,radius:number){return radius>0?distance/radius:0;}

/** Prefer existing connected roads for a cosmetic trip between two land tiles.
 * No route is returned across disconnected networks or water. */
export function roadVehiclePath(
 world:{nodes:Record<string,{x:number;y:number;adjacentTileIds:string[]}>;connections:Record<string,{fromNodeId:string;toNodeId:string}>},
 roads:Record<string,unknown>,fromTile:string,toTile:string
):RoutePoint[]|undefined {
 const starts=Object.entries(world.nodes).filter(([,n])=>n.adjacentTileIds.includes(fromTile)).map(([id])=>id);
 const goals=new Set(Object.entries(world.nodes).filter(([,n])=>n.adjacentTileIds.includes(toTile)).map(([id])=>id));
 const adjacency=new Map<string,string[]>();
 for(const id of Object.keys(roads)){
  const edge=world.connections[id];if(!edge)continue;
  for(const [a,b] of [[edge.fromNodeId,edge.toNodeId],[edge.toNodeId,edge.fromNodeId]]){
   if(!a||!b)continue;const list=adjacency.get(a)??[];list.push(b);adjacency.set(a,list);
  }
 }
 const previous=new Map<string,string|null>(),queue:string[]=[];
 for(const id of starts)if(adjacency.has(id)){previous.set(id,null);queue.push(id);}
 for(let i=0;i<queue.length;i++){
  const id=queue[i]!;
  if(goals.has(id)){
   const path:RoutePoint[]=[];let cursor:string|null=id;
   while(cursor){const node=world.nodes[cursor];if(!node)return undefined;path.unshift({x:node.x,y:node.y});cursor=previous.get(cursor)??null;}
   return path;
  }
  for(const next of adjacency.get(id)??[])if(!previous.has(next)){previous.set(next,id);queue.push(next);}
 }
 return undefined;
}

const smooth=(t:number)=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);};
const turnToward=(from:number,to:number,t:number)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*t;

/** A visual journey starts and stops at rest; distance drives wheels and gait.
 * Heading uses the shortest turn, including when a wagon reverses direction. */
export function sampleVehicleJourney(route:VehicleRoute,progress:number,startHeading:number){
 const t=Math.max(0,Math.min(1,progress));
 // Reserve a little time for steering before the cart starts rolling.
 const travel=smooth((t-.12)/.88);
 const pose=sampleVehicleRoute(route,route.length*travel);
 const heading=route.length>1e-7?turnToward(startHeading,pose.heading,smooth(t/.22)):startHeading;
 return {...pose,heading,travel};
}

export function vehicleJourneyDuration(distance:number){
 return Math.max(650,Math.min(2400,450+Math.max(0,distance)*850));
}
