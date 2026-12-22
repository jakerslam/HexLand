import {axialToWorld,type WorldGraph} from '@hexlands/world';

export interface RiverMouth{x:number;y:number;dx:number;dy:number;endX:number;endY:number}

/** Find downstream openings on the same perimeter used for the beach. */
export function riverMouths(world:WorldGraph):RiverMouth[]{
 const coast=Object.values(world.connections).flatMap(edge=>{
  if(edge.kind!=='perimeter')return [];
  const land=edge.adjacentTileIds.map(id=>world.tiles[id]).filter(t=>t&&t.terrainId!=='lake');
  if(land.length!==1)return [];
  const a=world.nodes[edge.fromNodeId],b=world.nodes[edge.toNodeId];
  if(!a||!b)return [];
  const center=axialToWorld(land[0]!.q,land[0]!.r),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
  const len=Math.hypot(mx-center.x,my-center.y)||1;
  return [{a,b,dx:(mx-center.x)/len,dy:(my-center.y)/len}];
 });
 const mouths:RiverMouth[]=[];
 for(const river of world.geographicalRivers??[]){
  if(river.points.length<2)continue;
  // The shared river profile is ordered downhill.
  const end=river.points.at(-1)!,previous=river.points.at(-2)!;
  const vx=end.x-previous.x,vy=end.y-previous.y,length=Math.hypot(vx,vy)||1;
  let best:RiverMouth|undefined,distance=1.15;
  for(const {a,b,dx,dy} of coast){
   if((vx*dx+vy*dy)/length<.2)continue;
   const ex=b.x-a.x,ey=b.y-a.y,t=Math.max(0,Math.min(1,((end.x-a.x)*ex+(end.y-a.y)*ey)/(ex*ex+ey*ey||1)));
   const x=a.x+ex*t,y=a.y+ey*t,d=Math.hypot(end.x-x,end.y-y);
   if(d<distance){distance=d;best={x,y,dx,dy,endX:end.x,endY:end.y};}
  }
  if(best)mouths.push(best);
 }
 return mouths;
}

const cache=new WeakMap<WorldGraph,{source:WorldGraph['geographicalRivers'];mouths:RiverMouth[]}>();
export function cachedRiverMouths(world:WorldGraph){
 let entry=cache.get(world);
 if(!entry||entry.source!==world.geographicalRivers){entry={source:world.geographicalRivers,mouths:riverMouths(world)};cache.set(world,entry);}
 return entry.mouths;
}
export function deltaInfluence(mouths:readonly RiverMouth[],x:number,y:number){
 let influence=0;
 for(const mouth of mouths){
  const t=Math.max(0,1-Math.hypot(x-mouth.x,y-mouth.y)/1.15);
  influence=Math.max(influence,t*t*(3-2*t));
 }
 return influence;
}
