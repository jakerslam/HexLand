import {angleDifference,sailingPropulsion} from './sailingPhysics';
import type {VesselConfig,VesselState} from './types';

export function createVesselState(x:number,y:number,heading:number,initialSpeed=0):VesselState{
 return{x,y,heading,velocityX:Math.cos(heading)*initialSpeed,velocityY:Math.sin(heading)*initialSpeed,angularVelocity:0,desiredHeading:heading,propulsion:.62};
}

/** Frame-rate independent planar motion with forward drag, lateral resistance and rudder inertia. */
export function stepVessel(state:VesselState,desiredHeading:number,windTravelDirection:number,windStrength:number,deltaSeconds:number,config:VesselConfig):VesselState{
 const dt=Math.max(0,Math.min(.05,deltaSeconds));if(!dt)return state;
 const turnError=angleDifference(state.heading,desiredHeading),speed=Math.hypot(state.velocityX,state.velocityY),speedAuthority=.2+.8*Math.min(1,speed/Math.max(.001,config.maxSpeed*.45));
 const targetAngularVelocity=Math.max(-config.maxTurnRate,Math.min(config.maxTurnRate,turnError*config.rudderEffectiveness*speedAuthority));
 const angularBlend=1-Math.exp(-config.angularDamping*dt);state.angularVelocity+= (targetAngularVelocity-state.angularVelocity)*angularBlend;
 state.angularVelocity=Math.max(-config.maxTurnRate,Math.min(config.maxTurnRate,state.angularVelocity));state.heading=angleDifference(0,state.heading+state.angularVelocity*dt);
 const forwardX=Math.cos(state.heading),forwardY=Math.sin(state.heading),sideX=-forwardY,sideY=forwardX;
 let forwardSpeed=state.velocityX*forwardX+state.velocityY*forwardY,lateralSpeed=state.velocityX*sideX+state.velocityY*sideY;
 // Decorative recovery propulsion prevents a boat stuck head-to-wind from
 // remaining motionless while its rudder slowly turns it toward an escape.
 const sail=Math.max(sailingPropulsion(state.heading,windTravelDirection,windStrength,config),state.propulsion<=.35?.32:0),acceleration=(state.propulsion*sail*config.acceleration)/Math.max(.1,config.mass);
 forwardSpeed+=acceleration*dt;forwardSpeed*=Math.exp(-config.forwardDrag*dt);lateralSpeed*=Math.exp(-config.lateralResistance*dt);
 forwardSpeed=Math.max(-config.maxSpeed*.12,Math.min(config.maxSpeed,forwardSpeed));
 state.velocityX=forwardX*forwardSpeed+sideX*lateralSpeed;state.velocityY=forwardY*forwardSpeed+sideY*lateralSpeed;
 state.x+=state.velocityX*dt;state.y+=state.velocityY*dt;state.desiredHeading=desiredHeading;return state;
}
