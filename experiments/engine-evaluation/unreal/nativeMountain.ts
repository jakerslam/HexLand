import type {HexTile,WorldGraph} from '../../../packages/world/src/index';
import {composeMountain} from '../../../packages/renderer/src/terrain/mountain/mountainComposition';
import {mountainFaceColor} from '../../../packages/renderer/src/terrain/mountain/mountainModels';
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
