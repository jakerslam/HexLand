import {axialToWorld,hexDistance,type WorldGraph} from '@hexlands/world';
import {isNavigablePoint,type NavigableWater} from '../nautical/navigation';

export type AquaticPoint={x:number;y:number};
export type Habitat={q:number;r:number;x:number;y:number;water:NavigableWater;clearance:number};
export const inAquaticHex=(h:Pick<Habitat,'x'|'y'>,p:AquaticPoint,margin=.08)=>{
 const x=Math.abs(p.x-h.x),y=Math.abs(p.y-h.y);
 return y<=Math.sqrt(3)/2-margin && Math.sqrt(3)*x+y<=Math.sqrt(3)-2*margin;
};
export function validHabitatPoint(h:Habitat,p:AquaticPoint){
 return inAquaticHex(h,p)&&isNavigablePoint(h.water,p,h.clearance,.10);
}
export function validHabitatPath(h:Habitat,a:AquaticPoint,b:AquaticPoint){
 const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.025));
 for(let i=0;i<=steps;i++){const t=i/steps;if(!validHabitatPoint(h,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}))return false;}
 return true;
}
export function habitatSamples(h:Habitat){
 const points:AquaticPoint[]=[];
 for(let x=-.8;x<=.8;x+=.1)for(let y=-.8;y<=.8;y+=.1){
  const p={x:h.x+x,y:h.y+y};if(validHabitatPoint(h,p))points.push(p);
 }
 return points;
}
/** Coastal fishing locations predate hex IDs. Select the nearest hex with usable water. */
export function coastalHabitat(world:WorldGraph,water:NavigableWater,position:AquaticPoint,used:Set<string>){
 const q0=Math.round(position.x/1.5),r0=Math.round(position.y/Math.sqrt(3)-q0/2);
 const candidates:{h:Habitat;distance:number;id:string}[]=[];
 for(let q=q0-2;q<=q0+2;q++)for(let r=r0-2;r<=r0+2;r++){
  const id=q+','+r;if(used.has(id)||world.tiles[id]&&world.tiles[id]!.terrainId!=='lake')continue;
  const c=axialToWorld(q,r),h={q,r,...c,water,clearance:.065};
  candidates.push({h,id,distance:Math.hypot(c.x-position.x,c.y-position.y)});
 }
 candidates.sort((a,b)=>a.distance-b.distance);
 for(const c of candidates)if(habitatSamples(c.h).length>=8){used.add(c.id);return c.h;}
 return null;
}
export function hexHabitat(world:WorldGraph,water:NavigableWater,id:string):Habitat|null{
 const t=world.tiles[id];if(!t||t.terrainId!=='lake')return null;
 return {q:t.q,r:t.r,...axialToWorld(t.q,t.r),water,clearance:.065};
}
