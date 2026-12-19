import type {TerrainId,WorldGraph,WorldNode} from './index';
import {sampleGeologicalRelief} from './geology';
import {sampleLayeredRelief,carveRiverValleys,sampleProjectedGeography} from './geographicalLayers';

export const ELEVATION_VERSION=1 as const;
export const SEA_LEVEL=0;
export type ElevationRange={default:number;min:number;max:number};
export interface ElevationConfig {
 version:typeof ELEVATION_VERSION; seed:number; verticalScale:number; variation:number;
 noiseFrequency:number; neighborhood:number; terrain:Record<TerrainId,ElevationRange>;
}
export interface WorldElevation {
 version:typeof ELEVATION_VERSION; config:ElevationConfig; tiles:Record<string,number>; nodes:Record<string,number>;
}
export const DEFAULT_ELEVATION:Omit<ElevationConfig,'seed'>={
 version:1,verticalScale:.14,variation:1,noiseFrequency:.32,neighborhood:.28,
 terrain:{lake:{default:-1,min:-3,max:-1},farmland:{default:1,min:0,max:2},pasture:{default:1,min:0,max:3},
 forest:{default:2,min:0,max:3},clay:{default:2,min:1,max:3},desert:{default:1,min:0,max:3},mountain:{default:4,min:3,max:4}}
};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
function hash(seed:number,x:number,y:number){
 let h=(seed^Math.imul(x,374761393)^Math.imul(y,668265263))>>>0;
 h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;
}
function noise(seed:number,x:number,y:number){
 const ix=Math.floor(x),iy=Math.floor(y),smooth=(v:number)=>v*v*(3-2*v),u=smooth(x-ix),v=smooth(y-iy);
 const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
 return lerp(lerp(hash(seed,ix,iy),hash(seed,ix+1,iy),u),lerp(hash(seed,ix,iy+1),hash(seed,ix+1,iy+1),u),v);
}
export function generateElevation(world:WorldGraph,overrides:Partial<ElevationConfig>={}):WorldElevation{
 const config:ElevationConfig={...DEFAULT_ELEVATION,seed:(world.seed^0x57e1a710)>>>0,...overrides,version:1,terrain:{...DEFAULT_ELEVATION.terrain,...overrides.terrain}};
 const tiles:Record<string,number>={},nodes:Record<string,number>={};
 const adjacent=new Map<string,Set<string>>();
 for(const edge of Object.values(world.connections))if(edge.kind==='perimeter'){
  for(const id of edge.adjacentTileIds){const neighbors=adjacent.get(id)??new Set<string>();for(const other of edge.adjacentTileIds)if(other!==id)neighbors.add(other);adjacent.set(id,neighbors);}
 }
 for(const tile of Object.values(world.tiles)){
  const range=config.terrain[tile.terrainId],n=noise(config.seed,tile.q*config.noiseFrequency,tile.r*config.noiseFrequency)*2-1;
  const neighbors=[...(adjacent.get(tile.id)??[])].map(id=>config.terrain[world.tiles[id]!.terrainId].default);
  const mean=neighbors.length?neighbors.reduce((a,b)=>a+b,0)/neighbors.length:range.default;
  tiles[tile.id]=clamp(range.default+n*config.variation+(mean-range.default)*config.neighborhood,range.min,range.max);
 }
 for(const node of Object.values(world.nodes)){
  if(node.type==='center'){nodes[node.id]=tiles[node.adjacentTileIds[0]!]??0;continue;}
  const ids=node.adjacentTileIds,coastal=ids.length<3||ids.some(id=>world.tiles[id]?.terrainId==='lake');
  const submerged=ids.every(id=>world.tiles[id]?.terrainId==='lake');
  nodes[node.id]=ids.length<3||coastal&&!submerged?0:ids.reduce((sum,id)=>sum+(tiles[id]??0),0)/Math.max(1,ids.length);
 }
 return {version:1,config,tiles,nodes};
}
const fields=new WeakMap<WorldGraph,WorldElevation>();
/** Old saves derive version 1 once from their saved topology, without using gameplay RNG. */
export function worldElevation(world:WorldGraph):WorldElevation{
 if(world.elevation?.version===1)return world.elevation;
 let field=fields.get(world);if(!field){field=generateElevation(world);fields.set(world,field);}return field;
}
export function getTileElevation(world:WorldGraph,id:string){return worldElevation(world).tiles[id]??0;}
export function getNodeElevation(world:WorldGraph,id:string){return worldElevation(world).nodes[id]??0;}

type Point={x:number;y:number};
type SurfacePoint=Point&{h:number};
type Patch={a:SurfacePoint;b:SurfacePoint;c:SurfacePoint;controls:number[]};
type Fan={center:Point;centerHeight:number;corners:SurfacePoint[];patches?:Patch[]};
const fans=new WeakMap<WorldGraph,{field:WorldElevation;tiles:Map<string,Fan>}>();
type Segment={x:number;y:number;dx:number;dy:number;inverseLengthSquared:number};
const exteriorSegments=new WeakMap<Map<string,Fan>,Map<string,Segment[]>>();
function nearbySegments(all:Map<string,Fan>,id:string){
 let cache=exteriorSegments.get(all);if(!cache){cache=new Map();exteriorSegments.set(all,cache);}
 let segments=cache.get(id);if(segments)return segments;
 segments=[];const [q,r]=id.split(',').map(Number);
 for(let dq=-2;dq<=2;dq++)for(let dr=-2;dr<=2;dr++){
  const fan=all.get(`${q!+dq},${r!+dr}`);if(!fan)continue;
  for(let i=0;i<fan.corners.length;i++){
   const a=fan.corners[i]!,b=fan.corners[(i+1)%fan.corners.length]!,dx=b.x-a.x,dy=b.y-a.y;
   segments.push({x:a.x,y:a.y,dx,dy,inverseLengthSquared:1/(dx*dx+dy*dy)});
  }
 }
 cache.set(id,segments);return segments;
}
function surfaceFans(world:WorldGraph){
 const field=worldElevation(world),cached=fans.get(world);if(cached?.field===field)return cached.tiles;
 const tiles=new Map<string,Fan>();
 for(const tile of Object.values(world.tiles)){
  const center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)};
  const corners:Fan['corners']=[];
  tiles.set(tile.id,{center,centerHeight:field.tiles[tile.id]??0,corners});
 }
 for(const node of Object.values(world.nodes) as WorldNode[])if(node.type==='vertex')for(const id of node.adjacentTileIds){
  const fan=tiles.get(id);if(fan)fan.corners.push({x:node.x,y:node.y,h:field.nodes[node.id]??0});
 }
 for(const fan of tiles.values())fan.corners.sort((a,b)=>Math.atan2(a.y-fan.center.y,a.x-fan.center.x)-Math.atan2(b.y-fan.center.y,b.x-fan.center.x));
 // Estimate a shared tangent at each mesh vertex. Edge control points are
 // shared by both triangles, preserving the exact geographic boundary.
 const points=new Map<string,{point:SurfacePoint;neighbors:Map<string,SurfacePoint>;dx:number;dy:number}>();
 const key=(p:Point)=>`${p.x.toFixed(6)},${p.y.toFixed(6)}`;
 const register=(p:SurfacePoint)=>{const k=key(p);let entry=points.get(k);if(!entry){entry={point:p,neighbors:new Map(),dx:0,dy:0};points.set(k,entry);}return entry;};
 for(const fan of tiles.values()){
  const center={...fan.center,h:fan.centerHeight};
  for(let i=0;i<fan.corners.length;i++){
   const tri=[center,fan.corners[i]!,fan.corners[(i+1)%fan.corners.length]!];
   for(const p of tri)for(const n of tri)if(p!==n)register(p).neighbors.set(key(n),n);
  }
 }
 for(const entry of points.values()){
  let xx=0,xy=0,yy=0,xh=0,yh=0;
  for(const n of entry.neighbors.values()){
   const x=n.x-entry.point.x,y=n.y-entry.point.y,h=n.h-entry.point.h;
   xx+=x*x;xy+=x*y;yy+=y*y;xh+=x*h;yh+=y*h;
  }
  const det=xx*yy-xy*xy;if(Math.abs(det)>1e-9){entry.dx=(xh*yy-yh*xy)/det;entry.dy=(yh*xx-xh*xy)/det;}
 }
 const control=(a:SurfacePoint,b:SurfacePoint)=>{
  const g=points.get(key(a))!,height=a.h+(g.dx*(b.x-a.x)+g.dy*(b.y-a.y))/3;
  return clamp(height,Math.min(a.h,b.h),Math.max(a.h,b.h));
 };
 for(const fan of tiles.values()){
  const a={...fan.center,h:fan.centerHeight};fan.patches=[];
  for(let i=0;i<fan.corners.length;i++){
   const b=fan.corners[i]!,c=fan.corners[(i+1)%fan.corners.length]!;
   const edges=[control(a,b),control(b,a),control(a,c),control(c,a),control(b,c),control(c,b)];
   fan.patches.push({a,b,c,controls:[...edges,edges.reduce((sum,v)=>sum+v,0)/6]});
  }
 }
 fans.set(world,{field,tiles});return tiles;
}
function tileAt(x:number,y:number){
 const q=2*x/3,r=y/Math.sqrt(3)-x/3,s=-q-r;
 let rq=Math.round(q),rr=Math.round(r),rs=Math.round(s);
 const dq=Math.abs(rq-q),dr=Math.abs(rr-r),ds=Math.abs(rs-s);
 if(dq>dr&&dq>ds)rq=-rr-rs;else if(dr>ds)rr=-rq-rs;
 return `${rq},${rr}`;
}
/** Physical height in board units. Z is up, X east and Y north. Shared triangle edges are continuous. */
export function sampleBaseTerrainHeight(world:WorldGraph,x:number,y:number):number{
 const projected=sampleProjectedGeography(world,x,y);
 if(projected)return projected.baseElevationMeters/world.geographicalProjection!.metersPerBoardUnit;
 const field=worldElevation(world),all=surfaceFans(world),id=tileAt(x,y),fan=all.get(id);
 if(!fan||fan.corners.length<3){
  // Continue the shoreline into the seabed, reaching deep water gradually.
  let squaredDistance=Infinity;
  for(const s of nearbySegments(all,id)){
   const px=x-s.x,py=y-s.y,t=clamp((px*s.dx+py*s.dy)*s.inverseLengthSquared,0,1);
   const dx=px-t*s.dx,dy=py-t*s.dy;
   squaredDistance=Math.min(squaredDistance,dx*dx+dy*dy);
  }
  const distance=Math.sqrt(squaredDistance);
  return -(world.geographicalLayers?8/world.geographicalLayers.config.metersPerBoardUnit:field.config.verticalScale)*Math.min(3,Number.isFinite(distance)?distance*2:3);
 }
 const dx=x-fan.center.x,dy=y-fan.center.y;
 for(let i=0;i<fan.corners.length;i++){
  const a=fan.corners[i]!,b=fan.corners[(i+1)%fan.corners.length]!,ax=a.x-fan.center.x,ay=a.y-fan.center.y,bx=b.x-fan.center.x,by=b.y-fan.center.y,det=ax*by-ay*bx;
  if(Math.abs(det)<1e-9)continue;
  const u=(dx*by-dy*bx)/det,v=(ax*dy-ay*dx)/det;
  if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-7){
   const w=1-u-v,p=fan.patches?.[i];
   if(!p)return SEA_LEVEL+field.config.verticalScale*(w*fan.centerHeight+u*a.h+v*b.h);
   const [ab,ba,ac,ca,bc,cb,mid]=p.controls as [number,number,number,number,number,number,number];
   const h=w*w*w*p.a.h+u*u*u*p.b.h+v*v*v*p.c.h
    +3*(w*w*u*ab+u*u*w*ba+w*w*v*ac+v*v*w*ca+u*u*v*bc+v*v*u*cb)+6*w*u*v*mid;
   return SEA_LEVEL+field.config.verticalScale*h;
  }
 }
 return SEA_LEVEL;
}
/** Shared presentation surface, including continuous geological relief. */
export function sampleTerrainHeight(world:WorldGraph,x:number,y:number):number{
 return carveRiverValleys(world,x,y,sampleBaseTerrainHeight(world,x,y)+(world.geographicalProjection?0:sampleGeologicalRelief(world,x,y))+sampleLayeredRelief(world,x,y));
}
export function sampleTerrainSlope(world:WorldGraph,x:number,y:number,step=.04){
 const dx=(sampleTerrainHeight(world,x+step,y)-sampleTerrainHeight(world,x-step,y))/(2*step);
 const dy=(sampleTerrainHeight(world,x,y+step)-sampleTerrainHeight(world,x,y-step))/(2*step);
 return {dx,dy,gradient:Math.hypot(dx,dy),angle:Math.atan(Math.hypot(dx,dy))};
}
export function sampleTerrainNormal(world:WorldGraph,x:number,y:number){
 const {dx,dy}=sampleTerrainSlope(world,x,y),length=Math.hypot(dx,dy,1);return{x:-dx/length,y:-dy/length,z:1/length};
}
export function getDownhillDirection(world:WorldGraph,x:number,y:number){
 const {dx,dy,gradient}=sampleTerrainSlope(world,x,y);return gradient<1e-8?{x:0,y:0}:{x:-dx/gradient,y:-dy/gradient};
}
export function getConnectionElevation(world:WorldGraph,id:string,progress:number){
 const edge=world.connections[id],a=edge&&world.nodes[edge.fromNodeId],b=edge&&world.nodes[edge.toNodeId];if(!a||!b)return SEA_LEVEL;
 const t=clamp(progress,0,1);return sampleTerrainHeight(world,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
}
export function getSurfaceDistance(world:WorldGraph,a:Point,b:Point,steps=24){
 let distance=0,x=a.x,y=a.y,z=sampleTerrainHeight(world,x,y);
 for(let i=1;i<=steps;i++){const nx=a.x+(b.x-a.x)*i/steps,ny=a.y+(b.y-a.y)*i/steps,nz=sampleTerrainHeight(world,nx,ny);distance+=Math.hypot(nx-x,ny-y,nz-z);x=nx;y=ny;z=nz;}return distance;
}
export function getWaterDepth(world:WorldGraph,x:number,y:number){return Math.max(0,SEA_LEVEL-sampleTerrainHeight(world,x,y));}

export function getElevationDifference(world:WorldGraph,from:Point,to:Point){
 return sampleTerrainHeight(world,to.x,to.y)-sampleTerrainHeight(world,from.x,from.y);
}
export function getDirectionalSlope(world:WorldGraph,from:Point,to:Point){
 const distance=Math.hypot(to.x-from.x,to.y-from.y),rise=getElevationDifference(world,from,to);
 return {rise,distance,gradient:distance?rise/distance:0,angle:Math.atan(distance?rise/distance:0)};
}

/** Recalculate only the neighborhood influenced by changed terrain identities.
 * The input field remains immutable so previous snapshots and render caches stay valid. */
export function updateWorldElevation(world:WorldGraph,previous:WorldElevation,changedTileIds:readonly string[]):WorldElevation{
 const config=previous.config,tiles={...previous.tiles},nodes={...previous.nodes};
 const adjacent=new Map<string,Set<string>>();
 for(const edge of Object.values(world.connections))if(edge.kind==='perimeter'){
  for(const id of edge.adjacentTileIds){
   const neighbors=adjacent.get(id)??new Set<string>();
   for(const other of edge.adjacentTileIds)if(other!==id)neighbors.add(other);
   adjacent.set(id,neighbors);
  }
 }
 const affected=new Set(changedTileIds);
 for(const id of changedTileIds)for(const neighbor of adjacent.get(id)??[])affected.add(neighbor);
 for(const id of affected){
  const tile=world.tiles[id];if(!tile)continue;
  const range=config.terrain[tile.terrainId],n=noise(config.seed,tile.q*config.noiseFrequency,tile.r*config.noiseFrequency)*2-1;
  const neighbors=[...(adjacent.get(id)??[])].map(n=>config.terrain[world.tiles[n]!.terrainId].default);
  const mean=neighbors.length?neighbors.reduce((a,b)=>a+b,0)/neighbors.length:range.default;
  tiles[id]=clamp(range.default+n*config.variation+(mean-range.default)*config.neighborhood,range.min,range.max);
 }
 for(const node of Object.values(world.nodes)){
  if(!node.adjacentTileIds.some(id=>affected.has(id)))continue;
  const ids=node.adjacentTileIds;
  if(node.type==='center'){nodes[node.id]=tiles[ids[0]!]??0;continue;}
  const coastal=ids.length<3||ids.some(id=>world.tiles[id]?.terrainId==='lake');
  const submerged=ids.every(id=>world.tiles[id]?.terrainId==='lake');
  nodes[node.id]=ids.length<3||coastal&&!submerged?0:ids.reduce((sum,id)=>sum+(tiles[id]??0),0)/Math.max(1,ids.length);
 }
 return {...previous,tiles,nodes};
}
