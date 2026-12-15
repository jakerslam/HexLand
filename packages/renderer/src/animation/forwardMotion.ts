/** Small deterministic steering controller for models that should walk/sail where they face. */
export interface ForwardMotionAgent {
  x:number;
  y:number;
  heading:number;
  targetHeading:number;
  speed:number;
  turnRate:number;
  turnInterval:readonly [number,number];
  originX:number;
  originY:number;
  wanderRadius:number;
  nextTurnAt:number;
  randomState:number;
}

function random(agent:ForwardMotionAgent){
 agent.randomState^=agent.randomState<<13;agent.randomState^=agent.randomState>>>17;agent.randomState^=agent.randomState<<5;
 return(agent.randomState>>>0)/0x1_0000_0000;
}
function angleDifference(from:number,to:number){return((to-from+Math.PI*3)%(Math.PI*2))-Math.PI;}

export function createForwardMotionAgent(x:number,y:number,heading:number,speed:number,seed:number,options:{turnRate?:number;turnInterval?:readonly [number,number];initialTurnDelay?:number;wanderRadius?:number}={}):ForwardMotionAgent{
 const randomState=(seed>>>0)||0x9e3779b9;
 return{x,y,heading,targetHeading:heading,speed,turnRate:options.turnRate??.8,turnInterval:options.turnInterval??[1.7,4.9],originX:x,originY:y,wanderRadius:options.wanderRadius??1.5,nextTurnAt:options.initialTurnDelay??0,randomState};
}

/** Advances along the facing vector; blocked steps probe nearby headings to find a gradual escape turn. */
export function advanceForwardMotionAgent(agent:ForwardMotionAgent,deltaSeconds:number,timeSeconds:number,canOccupy:(x:number,y:number)=>boolean){
 const dt=Math.max(0,Math.min(.06,deltaSeconds));if(!dt)return false;
 if(timeSeconds>=agent.nextTurnAt){agent.targetHeading=random(agent)*Math.PI*2;agent.nextTurnAt=timeSeconds+agent.turnInterval[0]+random(agent)*(agent.turnInterval[1]-agent.turnInterval[0]);}
 const offsetX=agent.x-agent.originX,offsetY=agent.y-agent.originY;
 if(Math.hypot(offsetX,offsetY)>agent.wanderRadius*.78)agent.targetHeading=Math.atan2(-offsetY,-offsetX);
 const difference=angleDifference(agent.heading,agent.targetHeading),turn=Math.max(-agent.turnRate*dt,Math.min(agent.turnRate*dt,difference));agent.heading+=turn;
 const nextX=agent.x+Math.cos(agent.heading)*agent.speed*dt,nextY=agent.y+Math.sin(agent.heading)*agent.speed*dt;
 if(Math.hypot(nextX-agent.originX,nextY-agent.originY)>agent.wanderRadius||!canOccupy(nextX,nextY)){
  const candidates=[-.28,.28,-.58,.58,-.95,.95,-1.45,1.45,Math.PI],distance=Math.max(.16,agent.speed*.06+.12),safe=candidates.map(offset=>agent.heading+offset).filter(heading=>canOccupy(agent.x+Math.cos(heading)*distance,agent.y+Math.sin(heading)*distance));
  if(safe.length){const desired=angleDifference(agent.heading,agent.targetHeading);agent.targetHeading=safe.sort((left,right)=>Math.abs(angleDifference(agent.heading,left)-desired)-Math.abs(angleDifference(agent.heading,right)-desired))[0]!;}
  else agent.targetHeading=agent.heading+Math.PI;
  agent.nextTurnAt=timeSeconds+.55+random(agent)*.65;return false;
 }
 agent.x=nextX;agent.y=nextY;return true;
}
