import type {GameState} from '@hexlands/engine';
import type {WorldCameraBookmark} from '@hexlands/renderer';

export type TourLocation={x:number;y:number;kind?:string};

/** Use only the terrain and structures visible to the player. */
export function ambientTourLocations(state:GameState):TourLocation[]{
 const hidden=state.expansion?.fogTiles;
 return [
  ...Object.values(state.structures).flatMap(s=>{
   const n=state.world.nodes[s.nodeId];
   return n&&n.adjacentTileIds.some(id=>!hidden?.[id])?[{x:n.x,y:n.y,kind:s.level===2?'city':'village'}]:[];
  }),
  ...Object.values(state.world.tiles).filter(t=>!hidden?.[t.id]&&t.terrainId!=='lake')
   .map(t=>({x:1.5*t.q,y:Math.sqrt(3)*(t.r+t.q/2),kind:t.terrainId}))
 ];
}

/** Spread stops across the visible map and vary the framing at each stop. */
export function ambientTourStops(start:WorldCameraBookmark,locations:readonly TourLocation[]):WorldCameraBookmark[]{
 const remaining=locations.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));
 const selected:TourLocation[]=[],usedKinds=new Set<string>();
 const distance=(a:TourLocation,b:TourLocation)=>Math.hypot(a.x-b.x,a.y-b.y);
 while(remaining.length&&selected.length<5){
  let best=-1,score=0;
  for(let i=0;i<remaining.length;i++){
   const p=remaining[i]!,separation=Math.min(...[start,...selected].map(s=>distance(p,s)));
   if(separation<.65)continue;
   const value=separation*(p.kind&&!usedKinds.has(p.kind)?1.3:1);
   if(value>score){score=value;best=i;}
  }
  if(best<0)break;
  const p=remaining.splice(best,1)[0]!;selected.push(p);if(p.kind)usedKinds.add(p.kind);
 }
 return [start,...selected.map((p,i)=>({
  ...start,x:p.x,y:p.y,zoom:start.zoom*[1.45,1.22,1.65,1.35,1.5][i]!,
  rotation:start.rotation+(i%2?-.20:.24),
  tilt:Math.max(.01,Math.min(Math.PI/3,(start.tilt<.01?.38:start.tilt)+(i%2?.06:-.06)))
 })),start];
}

export function ambientTourDuration(from:WorldCameraBookmark,to:WorldCameraBookmark){
 return Math.min(12000,Math.max(4500,3500+Math.hypot(to.x-from.x,to.y-from.y)*450*Math.max(.5,from.zoom)));
}
