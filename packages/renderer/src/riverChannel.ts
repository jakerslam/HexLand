import * as THREE from 'three';
import {riverControlPoints,type WorldGraph} from '@hexlands/world';
import {cachedRiverMouths,type RiverMouth} from './terrain/transitions/riverMouths';

export function riverCurve(world:WorldGraph,course:readonly string[]){
 const points=riverControlPoints(world,course).map(p=>new THREE.Vector3(p.x,p.y,0));
 const mouth=cachedRiverMouths(world).find(m=>[points[0]!,points.at(-1)!].some(p=>Math.hypot(p.x-m.endX,p.y-m.endY)<.01));
 if(mouth){
  const start=Math.hypot(points[0]!.x-mouth.endX,points[0]!.y-mouth.endY)<.01;
  const offshore=new THREE.Vector3(mouth.x+mouth.dx*.65,mouth.y+mouth.dy*.65,0);
  // Anchor the ribbon on the exact shoreline edge before it enters the sea.
  // The routed endpoint can sit a few centimetres beyond or inland of it.
  const shore=new THREE.Vector3(mouth.x,mouth.y,0);
  if(start){points[0]=shore;points.unshift(offshore);}else{points[points.length-1]=shore;points.push(offshore);}
 }
 return {curve:new THREE.CatmullRomCurve3(points),mouth};
}

export function channelWidth(t:number,p:{x:number;y:number},mouth?:RiverMouth,bank=false){
 const along=mouth?(p.x-mouth.x)*mouth.dx+(p.y-mouth.y)*mouth.dy:-10;
 const lateral=mouth?Math.abs((p.x-mouth.x)*mouth.dy-(p.y-mouth.y)*mouth.dx):10;
 const flare=mouth?(1-THREE.MathUtils.smoothstep(lateral,.35,1))*THREE.MathUtils.smoothstep(along,-.85,.4):0;
 return (bank ? .115 : .08)*(.88+.09*Math.sin(t*17)+.03*Math.sin(t*49))*
  Math.min(1,.7+t*5)*Math.min(1,.75+(1-t)*8)*(1+flare*1.2);
}

type Segment={a:{x:number;y:number;radius:number};b:{x:number;y:number;radius:number}};
const cache=new WeakMap<WorldGraph,{source:WorldGraph['geographicalRivers'];segments:Segment[];cells:Map<string,Segment[]>}>();
/** Query the rendered channel spline, including its local width. */
export function riverVisualDistance(world:WorldGraph,x:number,y:number,margin=0){
 let index=cache.get(world);
 if(!index||index.source!==world.geographicalRivers){
  const segments:Segment[]=[],cells=new Map<string,Segment[]>();
  for(const river of world.geographicalRivers??[]){
   const controls=river.points.map(p=>new THREE.Vector3(p.x,p.y,0));
   if(controls.length<2)continue;
   const isCenter=(p:THREE.Vector3)=>Object.values(world.tiles).some(t=>Math.hypot(p.x-1.5*t.q,p.y-Math.sqrt(3)*(t.r+t.q/2))<.001);
   if(!isCenter(controls[0]!)&&isCenter(controls.at(-1)!))controls.reverse();
   const mouth=cachedRiverMouths(world).find(m=>[controls[0]!,controls.at(-1)!].some(p=>Math.hypot(p.x-m.endX,p.y-m.endY)<.01));
   if(mouth){
    const start=Math.hypot(controls[0]!.x-mouth.endX,controls[0]!.y-mouth.endY)<.01;
    const offshore=new THREE.Vector3(mouth.x+mouth.dx*.65,mouth.y+mouth.dy*.65,0);
    const shore=new THREE.Vector3(mouth.x,mouth.y,0);
    if(start){controls[0]=shore;controls.unshift(offshore);}else{controls[controls.length-1]=shore;controls.push(offshore);}
   }
   const curve=new THREE.CatmullRomCurve3(controls),count=Math.max(30,controls.length*24);
   let previous:{x:number;y:number;radius:number}|undefined;
   for(let i=0;i<=count;i++){
    const t=i/count,p=curve.getPoint(t),point={x:p.x,y:p.y,radius:channelWidth(t,p,mouth)};
    if(previous){
     const segment={a:previous,b:point};segments.push(segment);
     for(let cx=Math.floor(Math.min(previous.x,p.x)-.75);cx<=Math.floor(Math.max(previous.x,p.x)+.75);cx++)
      for(let cy=Math.floor(Math.min(previous.y,p.y)-.75);cy<=Math.floor(Math.max(previous.y,p.y)+.75);cy++){
       const key=cx+','+cy,list=cells.get(key)??[];list.push(segment);cells.set(key,list);
      }
    }
    previous=point;
   }
  }
  index={source:world.geographicalRivers,segments,cells};cache.set(world,index);
 }
 const candidates=margin>.5?index.segments:index.cells.get(Math.floor(x)+','+Math.floor(y))??[];
 let distance=Infinity;
 for(const {a,b} of candidates){
  const dx=b.x-a.x,dy=b.y-a.y,t=THREE.MathUtils.clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
  distance=Math.min(distance,Math.hypot(x-a.x-t*dx,y-a.y-t*dy)-THREE.MathUtils.lerp(a.radius,b.radius,t));
 }
 return distance;
}
export function riverVisualOccupies(world:WorldGraph,x:number,y:number,margin=0){
 return riverVisualDistance(world,x,y,margin)<margin;
}

/** Intersections of a road centerline with the visible river centerline.
 * Returned intervals include a small stone abutment on each bank.
 */
export function roadRiverSpans(world:WorldGraph,a:{x:number;y:number},b:{x:number;y:number}):[number,number][]{
 riverVisualDistance(world,a.x,a.y);
 const index=cache.get(world);if(!index?.segments.length)return [];
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
 if(length<.001)return [];
 const hits:number[]=[];
 for(const {a:c,b:d} of index.segments){
  const ex=d.x-c.x,ey=d.y-c.y,det=dx*ey-dy*ex;
  if(Math.abs(det)<1e-8)continue;
  const qx=c.x-a.x,qy=c.y-a.y,t=(qx*ey-qy*ex)/det,u=(qx*dy-qy*dx)/det;
  if(t>=0&&t<=1&&u>=0&&u<=1)hits.push(t);
 }
 const spans:[number,number][]=[];
 for(const hit of hits.sort((x,y)=>x-y)){
  const inside=(t:number)=>riverVisualDistance(world,a.x+dx*t,a.y+dy*t,.055)<.055;
  let lo=hit,hi=hit;
  while(lo>0&&inside(lo))lo=Math.max(0,lo-.025/length);
  while(hi<1&&inside(hi))hi=Math.min(1,hi+.025/length);
  lo=Math.max(0,lo-.025/length);hi=Math.min(1,hi+.025/length);
  const last=spans.at(-1);
  if(last&&lo<=last[1])last[1]=Math.max(last[1],hi);else spans.push([lo,hi]);
 }
 return spans;
}
