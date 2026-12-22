import type {Point2} from '@hexlands/world';

export interface OceanPatrol{
 center:Point2;
 angle:number;
 length:number;
 width:number;
}
export interface OceanFormationMember{along:number;across:number;halfLength:number;clearance:number}

/** A closed lane keeps swimming through a continuous turn without resetting its position. */
export function patrolPose(patrol:OceanPatrol,phase:number){
 const c=Math.cos(patrol.angle),s=Math.sin(patrol.angle),u=Math.cos(phase),v=Math.sin(phase);
 const x=patrol.length*u,y=patrol.width*v,tx=-patrol.length*v,ty=patrol.width*u;
 return {x:patrol.center.x+x*c-y*s,y:patrol.center.y+x*s+y*c,heading:Math.atan2(tx*s+ty*c,tx*c-ty*s)};
}

export function formationPosition(pose:ReturnType<typeof patrolPose>,member:OceanFormationMember){
 const c=Math.cos(pose.heading),s=Math.sin(pose.heading);
 return {x:pose.x+member.along*c-member.across*s,y:pose.y+member.along*s+member.across*c};
}

/** Sample each member's bow, center and tail over the complete lane. */
export function patrolClearsWater(patrol:OceanPatrol,formation:readonly OceanFormationMember[],safe:(point:Point2,clearance:number)=>boolean,visible:(point:Point2)=>boolean){
 for(let step=0;step<32;step++){
  const pose=patrolPose(patrol,step*Math.PI/16),c=Math.cos(pose.heading),s=Math.sin(pose.heading);
  let groupVisible=false;
  for(const member of formation){
   const p=formationPosition(pose,member);
   groupVisible ||= visible(p);
   if(!safe(p,member.clearance))return false;
   for(const offset of [-member.halfLength,member.halfLength])
    if(!safe({x:p.x+c*offset,y:p.y+s*offset},member.clearance))return false;
  }
  if(!groupVisible)return false;
 }
 return true;
}

/** Integrate by arc length so the animals keep their swimming speed in bends. */
export function advancePatrol(patrol:OceanPatrol,phase:number,distance:number){
 const speedAt=(t:number)=>Math.hypot(patrol.length*Math.sin(t),patrol.width*Math.cos(t));
 const halfStep=distance/(2*speedAt(phase));
 return (phase+distance/speedAt(phase+halfStep))%(2*Math.PI);
}

/** Reduce cruising speed through tight curves so large animals turn gradually. */
export function largeSwimmerDistance(patrol:OceanPatrol,phase:number,dt:number,cruiseSpeed:number,maxTurnRate:number){
 const tangentSpeed=Math.hypot(patrol.length*Math.sin(phase),patrol.width*Math.cos(phase));
 const turnRadius=tangentSpeed**3/(patrol.length*patrol.width);
 return dt*Math.min(cruiseSpeed,turnRadius*maxTurnRate);
}
