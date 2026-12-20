import type {HexTile,WorldGraph} from '../../../packages/world/src/index';
import {composeMountain} from '../../../packages/renderer/src/terrain/mountain/mountainComposition';
import {createMountainGeometry,mountainFaceColor} from '../../../packages/renderer/src/terrain/mountain/mountainModels';
import {nativeSurfaceHeight} from './nativeTerrain';

/** Pigment sampling for the opt-in native mountain study. Geometry and
 * placement still use the same continuous surface as the rest of the map. */
export function nativeMountainPigment(world:WorldGraph,tile:HexTile){
 const composition=composeMountain(world,tile,{detailDensity:0});
 const maxHeight=Math.max(.1,...composition.peaks.map(p=>p.height));
 const cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2);
 return (x:number,y:number,height:number):number[]=>{
  const e=.025,ids=[tile.id];
  const dx=(nativeSurfaceHeight(world,x+e,y,ids)-nativeSurfaceHeight(world,x-e,y,ids))/(2*e);
  const dy=(nativeSurfaceHeight(world,x,y+e,ids)-nativeSurfaceHeight(world,x,y-e,ids))/(2*e);
  const lx=x-cx,ly=y-cy,edge=(Math.sqrt(3)*Math.abs(lx)+Math.abs(ly))/Math.sqrt(3);
  const c=mountainFaceColor(height,Math.hypot(dx,dy),lx,ly,edge,composition.seed,.14,maxHeight);
  // Native daylight and filmic exposure lift the shared linear pigments.
  // Calibrate the study against the production rock and dark foothill values.
  const strata=.5+.5*Math.sin(height*34+lx*3.2-ly*2.1);
  c.multiplyScalar(.40+.13*strata);
  return [c.r,c.g,c.b,1];
 };
}


/** Export the production landform triangles and per-face pigments for native
 * rendering. The native surface correction keeps neighboring tile edges seated.
 */
type MountainMesh={vertices:number[][];pigments:number[][];triangles:number[][];normals:number[][]};
const meshCache=new WeakMap<WorldGraph,Map<string,MountainMesh>>();
export function nativeMountainMesh(world:WorldGraph,tile:HexTile):MountainMesh{
 let cache=meshCache.get(world);
 if(!cache){cache=new Map();meshCache.set(world,cache);}
 const cached=cache.get(tile.id);if(cached)return cached;
 const composition=composeMountain(world,tile,{detailDensity:0});
 const geometry=createMountainGeometry(composition.peaks,composition.seed,.42);
 const positions=geometry.getAttribute('position'),colors=geometry.getAttribute('color'),normal=geometry.getAttribute('normal');
 const cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2);
 const vertices:number[][]=[],pigments:number[][]=[],triangles:number[][]=[],normals:number[][]=[];
 const heights=new Map<string,number>();
 for(let i=0;i<positions.count;i++){
  const x=cx+positions.getX(i),y=cy+positions.getY(i);
  const key=x.toFixed(5)+","+y.toFixed(5);
  let h=heights.get(key);
  if(h===undefined){h=nativeSurfaceHeight(world,x,y,[tile.id]);heights.set(key,h);}
  vertices.push([x,y,h]);
  pigments.push([colors.getX(i)*.48,colors.getY(i)*.48,colors.getZ(i)*.48,1]);
  normals.push([normal.getX(i),normal.getY(i),normal.getZ(i)]);
  if(i%3===2)triangles.push([i-2,i-1,i]);
 }
 // The web renderer places the mountain over a separate ground tile.
 // Close its 0.985-radius apron to the native tile boundary so neighboring
 // terrain cannot expose a hairline gap.
 const apron=(sector:number,radius:number)=>{
  const angle=sector/72*Math.PI*2,side=Math.floor(angle/(Math.PI/3));
  const r=radius*Math.cos(Math.PI/6)/Math.cos(angle-(side+.5)*Math.PI/3);
  const x=cx+Math.cos(angle)*r,y=cy+Math.sin(angle)*r;
  return [x,y,nativeSurfaceHeight(world,x,y,[tile.id])];
 };
 const edgeColor=mountainFaceColor(.025,0,0,0,1,composition.seed,.42,
  Math.max(.1,...composition.peaks.map(p=>p.height)));
 const apronFace=(points:number[][])=>{
  const start=vertices.length;
  for(const point of points){vertices.push(point);pigments.push([edgeColor.r*.48,edgeColor.g*.48,edgeColor.b*.48,1]);normals.push([0,0,1]);}
  triangles.push([start,start+1,start+2]);
 };
 for(let i=0;i<72;i++){
  const next=(i+1)%72,a=apron(i,.985),b=apron(next,.985),c=apron(i,1),d=apron(next,1);
  apronFace([a,c,d]);apronFace([a,d,b]);
 }
 geometry.dispose();
 const result={vertices,pigments,triangles,normals};
 cache.set(tile.id,result);return result;
}
