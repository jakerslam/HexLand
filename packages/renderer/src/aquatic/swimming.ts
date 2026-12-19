import {seededRandom} from '@hexlands/world';
import {habitatSamples,validHabitatPath,validHabitatPoint,type Habitat,type AquaticPoint} from './habitat';

export type SwimmingFish={x:number;y:number;heading:number;speed:number;depth:number;bank:number;phase:number;wander:number;nextTurn:number;reaction:number;stroke:number};
const angleDelta=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function spawnShoal(h:Habitat,seed:number,count=7):SwimmingFish[]{
 const random=seededRandom(seed),points=habitatSamples(h),fish:SwimmingFish[]=[];
 if(!points.length)return fish;
 // Start around a shared feeding point, keeping each fish on a distinct
 // valid sample even in narrow coastal habitats.
 const anchor=points[Math.floor(random()*points.length)]!;
 const nearby=points.slice().sort((a,b)=>Math.hypot(a.x-anchor.x,a.y-anchor.y)-Math.hypot(b.x-anchor.x,b.y-anchor.y)).slice(0,Math.max(count,count*2));
 for(let i=0;i<count;i++){
  const p=nearby.splice(Math.floor(random()*nearby.length),1)[0]??anchor;
  fish.push({...p,heading:random()*Math.PI*2,speed:.06+random()*.05,depth:.10+random()*.08,bank:0,phase:random()*Math.PI*2,wander:random()*Math.PI*2,nextTurn:random()*3,reaction:0,stroke:random()*Math.PI*2});
 }
 return fish;
}
/** Bounded local steering. Every proposed segment is checked against the shared coast. */
export function stepShoal(h:Habitat,fish:SwimmingFish[],dt:number,time:number,pointer?:AquaticPoint|null){
 dt=Math.max(0,Math.min(dt,.1));
 const old=fish.map(f=>({x:f.x,y:f.y,heading:f.heading}));
 for(let i=0;i<fish.length;i++){
  const f=fish[i]!,near=pointer?Math.hypot(f.x-pointer.x,f.y-pointer.y):Infinity;
  f.reaction=near<.65?1:Math.max(0,f.reaction-dt*.35);
  if(time>f.nextTurn){f.wander+=Math.sin(f.phase+time*1.7)*1.7;f.nextTurn=time+1.1+(i%4)*.38;}
  let vx=Math.cos(f.wander)*.20,vy=Math.sin(f.wander)*.20,n=0,cx=0,cy=0;
  for(let j=0;j<old.length;j++){
   if(i===j)continue;const o=old[j]!,dx=o.x-f.x,dy=o.y-f.y,d=Math.hypot(dx,dy);
   if(d<.115&&d>.0001){vx-=dx/d*(.115-d)*8;vy-=dy/d*(.115-d)*8;}
   if(d<.40){vx+=Math.cos(o.heading)*.12;vy+=Math.sin(o.heading)*.12;cx+=dx;cy+=dy;n++;}
  }
  if(n){vx+=cx/n*1.5;vy+=cy/n*1.5;}
  if(pointer&&f.reaction>0&&near>.001){vx+=(f.x-pointer.x)/near*f.reaction*2;vy+=(f.y-pointer.y)/near*f.reaction*2;}
  const look={x:f.x+Math.cos(f.heading)*.27,y:f.y+Math.sin(f.heading)*.27};
  if(!validHabitatPath(h,f,look)){vx+=(h.x-f.x)*2;vy+=(h.y-f.y)*2;}
  let desired=Math.atan2(vy,vx);
  let turn=angleDelta(f.heading,desired),maxTurn=dt*(1.8+f.reaction*2);
  turn=Math.max(-maxTurn,Math.min(maxTurn,turn));
  // Look ahead along the proposed heading and steer toward the safest arc.
  let heading=f.heading+turn,found=false;
  for(const offset of [0,.5,-.5,1,-1,1.6,-1.6,2.4,-2.4]){
   const candidate=heading+offset,probe={x:f.x+Math.cos(candidate)*.16,y:f.y+Math.sin(candidate)*.16};
   if(validHabitatPath(h,f,probe)){heading=f.heading+Math.max(-maxTurn,Math.min(maxTurn,angleDelta(f.heading,candidate)));found=true;break;}
  }
  if(!found)heading=f.heading+maxTurn;
  const speedTarget=.075+.025*Math.sin(time*.8+f.phase)+f.reaction*.10;
  f.speed+=(speedTarget-f.speed)*Math.min(1,dt*2);
  f.stroke=(f.stroke+dt*(4+f.speed*35))%(Math.PI*2);
  const next={x:f.x+Math.cos(heading)*f.speed*dt,y:f.y+Math.sin(heading)*f.speed*dt};
  if(validHabitatPath(h,f,next)){f.x=next.x;f.y=next.y;}else heading=f.heading+maxTurn;
  const actual=angleDelta(f.heading,heading);
  f.bank+=(Math.max(-.42,Math.min(.42,-actual/Math.max(dt,.001)*.11))-f.bank)*Math.min(1,dt*3);
  f.heading=heading;
  f.depth+=(.14+.035*Math.sin(time*.65+f.phase)-f.depth)*Math.min(1,dt);
 }
}
