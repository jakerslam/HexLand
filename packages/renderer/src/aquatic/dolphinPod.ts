import {advancePatrol,patrolPose,type OceanPatrol} from './oceanPatrol';

export const DOLPHIN_LANE_LIMIT=.20;
export const DOLPHIN_POD_SPEED=.43;
const TURN=Math.PI*2;
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
const angleDelta=(from:number,to:number)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

type Jump={start:number;duration:number;height:number};
export interface DolphinSwimmer {
 phase:number;
 slot:number;
 lane:number;
 rhythm:number;
 speed:number;
 heading:number;
 bank:number;
 nextJump:number;
 jump?:Jump;
}

export function dolphinLane(patrol:OceanPatrol,lane:number):OceanPatrol{
 return {...patrol,length:patrol.length*(1+lane),width:patrol.width*(1+lane)};
}

export function createDolphinSwimmer(patrol:OceanPatrol,podPhase:number,index:number,random:()=>number):DolphinSwimmer{
 const spacing=Math.min(.78,.34/((patrol.length+patrol.width)*.5));
 const slot=-(index>>1)*spacing+(index%2)*.14;
 const lane=(index%2===0?1:-1)*(.105+random()*.042);
 const phase=podPhase+slot,rhythm=random()*TURN;
 const {heading}=patrolPose(patrol,phase);
 return {phase,slot,lane,rhythm,speed:DOLPHIN_POD_SPEED,heading,bank:0,nextJump:4+random()*7};
}

/** Individual speed and path choices vary within a shared, clearance-checked swim lane. */
export function stepDolphinPod(patrol:OceanPatrol,podPhase:number,swimmers:DolphinSwimmer[],age:number,dt:number,active:boolean,allowJumps:boolean,random:()=>number){
 const old=swimmers.map(swimmer=>swimmer.phase);
 return swimmers.map((swimmer,index)=>{
  const path=dolphinLane(patrol,swimmer.lane+Math.sin(age*.54+swimmer.rhythm)*.048);
  const previousLane=swimmer.lane+Math.sin((age-dt)*.54+swimmer.rhythm)*.048;
  const before=patrolPose(dolphinLane(patrol,previousLane),swimmer.phase);
  if(active&&dt>0){
   const radius=Math.hypot(path.length*Math.sin(swimmer.phase),path.width*Math.cos(swimmer.phase));
   const lag=angleDelta(swimmer.phase,podPhase+swimmer.slot)*radius;
   let separation=0;
   for(let i=0;i<old.length;i++){
    if(i===index||Math.sign(swimmers[i]!.lane)!==Math.sign(swimmer.lane))continue;
    const neighbor=angleDelta(swimmer.phase,old[i]!)*radius;
    if(Math.abs(neighbor)<.27){
     const side=Math.sign(neighbor)||Math.sign(i-index);
     separation-=side*(.27-Math.abs(neighbor))*1.2;
    }
   }
   const nominal=DOLPHIN_POD_SPEED*(1+swimmer.lane);
   const speed=clamp(nominal+lag*.95+separation+Math.sin(age*.83+swimmer.rhythm)*.082,.22,.69);
   swimmer.speed+=(speed-swimmer.speed)*Math.min(1,dt*3);
   swimmer.phase=advancePatrol(path,swimmer.phase,swimmer.speed*dt);
  }

  if(!active){
   if(swimmer.jump){swimmer.jump=undefined;swimmer.nextJump=age+4+random()*5;}
  }else if(swimmer.jump&&age>=swimmer.jump.start+swimmer.jump.duration){
   swimmer.jump=undefined;swimmer.nextJump=age+7+random()*11;
  }else if(!swimmer.jump&&allowJumps&&age>=swimmer.nextJump){
   swimmer.jump={start:age,duration:1.15+random()*.55,height:.59+random()*.20};
  }

  const position=patrolPose(path,swimmer.phase);
  if(dt>0){
   const dx=position.x-before.x,dy=position.y-before.y;
   const desired=Math.hypot(dx,dy)>1e-5?Math.atan2(dy,dx):position.heading;
   const turning=angleDelta(swimmer.heading,desired);
   swimmer.heading+=clamp(turning,-dt*3.4,dt*3.4);
   swimmer.bank+=(clamp(-turning*.9,-.38,.38)-swimmer.bank)*Math.min(1,dt*4);
  }
  const jump=swimmer.jump,t=jump?clamp((age-jump.start)/jump.duration,0,1):0;
  const lift=jump?jump.height*Math.sin(Math.PI*t)**2:0;
  const rise=jump?jump.height*Math.PI*Math.sin(TURN*t)/jump.duration:0;
  const pitch=-clamp(Math.atan2(rise,swimmer.speed),-.72,.72);
  return {x:position.x,y:position.y,heading:swimmer.heading,bank:swimmer.bank,lift,pitch};
 });
}
