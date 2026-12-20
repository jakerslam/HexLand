import type {WorldGraph} from '../../../packages/world/src/index';
import {coastlineForWorld,coastalProfile} from '../../../packages/renderer/src/terrain/transitions/coastline';
import {projectRegionalPoint} from './regionalProjection';

export type WaterBounds={x:number;y:number;extentX:number;extentY:number};
const linear=(v:number)=>{v/=255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4;};
const rgb=(hex:number)=>[linear(hex>>16&255),linear(hex>>8&255),linear(hex&255)];
const deep=rgb(0x236d91),shallow=rgb(0x64c3c4),foam=[.72,.88,.82];
const smooth=(x:number)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};

/** A bounded presentation mesh. Coast distances come from the same rounded
 * contour as the production renderer. No gameplay coordinates are changed. */
export function coastalWaterSurface(world:WorldGraph,bounds:WaterBounds,steps=144){
 if(!Number.isInteger(steps)||steps<8||steps>256)throw new Error('Invalid water resolution');
 const span=Math.max(bounds.extentX,bounds.extentY)*3+6;
 const x0=bounds.x-span,y0=bounds.y-span,step=span*2/steps,n=steps+1;
 const distance=new Float32Array(n*n);distance.fill(4);
 for(const section of coastlineForWorld(world).sections)for(let j=0;j+1<section.length;j++){
  const a=section[j]!,b=section[j+1]!,dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy||1;
  const width=coastalProfile(world,a).width;
  const reach=4+width;
  const ix0=Math.max(0,Math.floor((Math.min(a.x,b.x)-reach-x0)/step));
  const ix1=Math.min(steps,Math.ceil((Math.max(a.x,b.x)+reach-x0)/step));
  const iy0=Math.max(0,Math.floor((Math.min(a.y,b.y)-reach-y0)/step));
  const iy1=Math.min(steps,Math.ceil((Math.max(a.y,b.y)+reach-y0)/step));
  for(let y=iy0;y<=iy1;y++)for(let x=ix0;x<=ix1;x++){
   const px=x0+x*step-a.x,py=y0+y*step-a.y,t=Math.min(1,Math.max(0,(px*dx+py*dy)/len));
   const d=Math.max(0,Math.hypot(px-t*dx,py-t*dy)-width),i=y*n+x;
   if(d<distance[i]!)distance[i]=d;
  }
 }
 const vertices:number[][]=[],colors:number[][]=[],triangles:number[][]=[];
 for(let y=0;y<=steps;y++)for(let x=0;x<=steps;x++){
  const px=x0+x*step,py=y0+y*step,d=distance[y*n+x]!;
  // Match the production shader's 2.2-unit shallow band and restrained
  // shoreline foam. The animated normal field supplies moving wave detail.
  const s=(1-smooth(d/2.2))*.9;
  const f=(1-smooth(Math.abs(d-.15)/.22))*.12;
  vertices.push(projectRegionalPoint(world,px,py,-.18));
  colors.push(deep.map((v,i)=>(v+(shallow[i]!-v)*s)*(1-f)+foam[i]!*f));
  if(x<steps&&y<steps){const a=y*n+x;triangles.push([a,a+1,a+n],[a+1,a+n+1,a+n]);}
 }
 return {vertices,colors,triangles};
}
