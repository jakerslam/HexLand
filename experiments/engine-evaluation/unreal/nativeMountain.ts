import type {HexTile,WorldGraph} from '../../../packages/world/src/index';
import {composeMountain} from '../../../packages/renderer/src/terrain/mountain/mountainComposition';
import {createMountainGeometry,mountainFaceColor} from '../../../packages/renderer/src/terrain/mountain/mountainModels';
import {nativeSurfaceHeight,nativeUncarvedSurfaceHeight} from './nativeTerrain';
import {riverGeometry} from './riverGeometry';
import {Vector3} from 'three';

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
export function nativeMountainMesh(world:WorldGraph,tile:HexTile,headwaterStudy=false):MountainMesh{
 let cache=meshCache.get(world);
 if(!cache){cache=new Map();meshCache.set(world,cache);}
 const study=headwaterStudy&&riverGeometry(world).length>0;
 const cacheKey=study?tile.id+"/headwater":tile.id;
 const cached=cache.get(cacheKey);if(cached)return cached;
 const composition=composeMountain(world,tile,{detailDensity:0});
 const geometry=createMountainGeometry(composition.peaks,composition.seed,.42);
 const positions=geometry.getAttribute('position'),colors=geometry.getAttribute('color'),normal=geometry.getAttribute('normal');
 const cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2);
 const vertices:number[][]=[],pigments:number[][]=[],triangles:number[][]=[],normals:number[][]=[];
 const heights=new Map<string,number>();
 const carved=new Map<string,boolean>(),affected=new Set<number>();
 for(let i=0;i<positions.count;i++){
  const x=cx+positions.getX(i),y=cy+positions.getY(i);
  const key=x.toFixed(5)+","+y.toFixed(5);
  let h=heights.get(key);
  if(h===undefined){h=nativeSurfaceHeight(world,x,y,[tile.id]);heights.set(key,h);}
  if(study){
   let changed=carved.get(key);
   if(changed===undefined){changed=nativeUncarvedSurfaceHeight(world,x,y,[tile.id])-h>1e-6;carved.set(key,changed);}
   if(changed)affected.add(i);
  }
  vertices.push([x,y,h]);
  pigments.push([colors.getX(i)*.48,colors.getY(i)*.48,colors.getZ(i)*.48,1]);
  normals.push([normal.getX(i),normal.getY(i),normal.getZ(i)]);
  if(i%3===2)triangles.push([i-2,i-1,i]);
 }
 // Keep the production ridge mesh and palette, but on genuinely carved faces
 // reuse its analytic-slope + geometric-face normal blend with the FINAL native
 // surface. The source normals/pigments were derived before the river cut.
 if(study&&affected.size){
  const smoothNormals=new Map<string,Vector3>();
  const slope=(x:number,y:number)=>{
   const e=.018;
   return [(nativeSurfaceHeight(world,x+e,y,[tile.id])-nativeSurfaceHeight(world,x-e,y,[tile.id]))/(2*e),
    (nativeSurfaceHeight(world,x,y+e,[tile.id])-nativeSurfaceHeight(world,x,y-e,[tile.id]))/(2*e)] as const;
  };
  const maxHeight=Math.max(.1,...composition.peaks.map(p=>p.height));
  for(const tri of triangles){
   if(!tri.some(i=>affected.has(i)))continue;
   const [a,b,c]=tri.map(i=>vertices[i]!);
   const face=new Vector3().fromArray(b).sub(new Vector3().fromArray(a))
    .cross(new Vector3().fromArray(c).sub(new Vector3().fromArray(a))).normalize();
   if(face.z<0)face.negate();
   const x=(a[0]!+b[0]!+c[0]!)/3,y=(a[1]!+b[1]!+c[1]!)/3,h=(a[2]!+b[2]!+c[2]!)/3;
   const [dx,dy]=slope(x,y),lx=x-cx,ly=y-cy;
   const pigment=mountainFaceColor(h,Math.hypot(dx,dy),lx,ly,(Math.sqrt(3)*Math.abs(lx)+Math.abs(ly))/Math.sqrt(3),composition.seed,.42,maxHeight);
   for(const i of tri){
    const v=vertices[i]!,key=v[0]!.toFixed(5)+","+v[1]!.toFixed(5);
    let normal=smoothNormals.get(key);
    if(!normal){const [sx,sy]=slope(v[0]!,v[1]!);normal=new Vector3(-sx,-sy,1).normalize();smoothNormals.set(key,normal);}
    normals[i]=normal.clone().lerp(face,.22).normalize().toArray();
    pigments[i]=[pigment.r*.48,pigment.g*.48,pigment.b*.48,1];
   }
  }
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
 cache.set(cacheKey,result);return result;
}
