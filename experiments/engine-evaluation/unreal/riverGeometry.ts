import {MathUtils} from 'three';
import type {WorldGraph} from '../../../packages/world/src/index';
import {riverCourseCurve} from '../../../packages/renderer/src/riverPresentation';

/** Final, smoothed geographic samples. Coordinates are in the regional tangent
 * plane; projection into a spherical frame happens only at export. */
export interface RiverSample {
 x:number;y:number;water:number;bed:number;halfWidth:number;bankWidth:number;
 left:{x:number;y:number};right:{x:number;y:number};flow:{x:number;y:number};
}
export interface RiverGeometry {id:string;samples:RiverSample[]}
const fields=new WeakMap<WorldGraph,RiverGeometry[]>();
export function riverGeometry(world:WorldGraph){return fields.get(world)??[];}
/** Production Three.js tapers the start of a ribbon (first tenth of the
 * course). Retain a wider minimum for the exported native triangle spacing,
 * with a smooth blend rather than a hard shoulder. Only the source changes:
 * downstream channel dimensions and mouth remain precisely the old profile. */
export function headwaterWidthScale(t:number):number{return .55+.45*MathUtils.smoothstep(t,0,.12);}

export function prepareRiverGeometry(world:WorldGraph,courses:readonly (readonly string[])[],height:(x:number,y:number)=>number,headwaterStudy=false){
 const rivers=courses.filter(c=>c.length>1).map((course,index)=>{
  const curve=riverCourseCurve(world,course);
  let points=curve.getSpacedPoints(Math.max(72,Math.ceil(curve.getLength()/ .035)));
  if(height(points[0]!.x,points[0]!.y)<height(points.at(-1)!.x,points.at(-1)!.y))points=points.reverse();
  let previous=Infinity;
  const samples=points.map((p,i):RiverSample=>{
   const a=points[Math.max(0,i-1)]!,b=points[Math.min(points.length-1,i+1)]!;
   const length=Math.hypot(b.x-a.x,b.y-a.y)||1,flow={x:(b.x-a.x)/length,y:(b.y-a.y)/length};
   const water=Math.min(previous,height(p.x,p.y)-.025);previous=water;
   const t=i/(points.length-1);
   const scale=headwaterStudy?headwaterWidthScale(t):1;
   const halfWidth=(.12+.07*i/(points.length-1))*scale,bankWidth=.14*(headwaterStudy?(.5+.5*scale):1);
   return {x:p.x,y:p.y,water,bed:water-.075,halfWidth,bankWidth,flow,
    left:{x:p.x-flow.y*halfWidth,y:p.y+flow.x*halfWidth},right:{x:p.x+flow.y*halfWidth,y:p.y-flow.x*halfWidth}};
  });
  return {id:`river-${index}-${course.join('-')}`,samples};
 });
 fields.set(world,rivers);return rivers;
}
/** All consumers query the same piecewise linear footprint, never refit it. */
export function sampleRiver(world:WorldGraph,x:number,y:number){
 let best:{distance:number;halfWidth:number;bankWidth:number;bed:number;water:number}|undefined;
 for(const river of riverGeometry(world))for(let i=1;i<river.samples.length;i++){
  const a=river.samples[i-1]!,b=river.samples[i]!,dx=b.x-a.x,dy=b.y-a.y;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
  const distance=Math.hypot(x-a.x-t*dx,y-a.y-t*dy),lerp=(a:number,b:number)=>a+(b-a)*t;
  if(!best||distance<best.distance)best={distance,halfWidth:lerp(a.halfWidth,b.halfWidth),bankWidth:lerp(a.bankWidth,b.bankWidth),bed:lerp(a.bed,b.bed),water:lerp(a.water,b.water)};
 }
 return best;
}
export function carvedRiverHeight(world:WorldGraph,x:number,y:number,original:number){
 const s=sampleRiver(world,x,y);if(!s||s.distance>=s.halfWidth+s.bankWidth)return original;
 if(s.distance<=s.halfWidth)return Math.min(original,s.bed);
 const t=(s.distance-s.halfWidth)/s.bankWidth,w=t*t*(3-2*t);
 return Math.min(original,s.bed+(original-s.bed)*w);
}
export function riverExcludes(world:WorldGraph,x:number,y:number,radius:number){
 const s=sampleRiver(world,x,y);return !!s&&s.distance<s.halfWidth+s.bankWidth+radius;
}
