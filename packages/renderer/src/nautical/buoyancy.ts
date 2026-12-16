import {sampleOceanWave,type WaveSettings} from './oceanWaves';
import type {VesselConfig} from './types';
export interface BuoyancyPose{heave:number;pitch:number;roll:number}
export function sampleVesselBuoyancy(x:number,y:number,heading:number,time:number,waves:WaveSettings,config:VesselConfig,surfaceHeight?:(x:number,y:number,time:number)=>number):BuoyancyPose{
 const dx=Math.cos(heading),dy=Math.sin(heading),l=config.hullLength*.42,w=config.hullWidth*.4;
 const sample=(along:number,side:number)=>{
  const px=x+dx*along-dy*side,py=y+dy*along+dx*side;
  return surfaceHeight?surfaceHeight(px,py,time):sampleOceanWave(px,py,time,waves).height;
 };
 const bow=sample(l,0),stern=sample(-l,0),port=sample(0,w),starboard=sample(0,-w),center=sample(0,0);
 return {heave:(center*2+bow+stern+port+starboard)/6,pitch:Math.max(-config.maximumPitch,Math.min(config.maximumPitch,(bow-stern)/(2*l))),roll:Math.max(-config.maximumRoll,Math.min(config.maximumRoll,(port-starboard)/(2*w)))};
}
export function smoothBuoyancy(previous:BuoyancyPose,target:BuoyancyPose,dt:number,damping:number):BuoyancyPose{
 const a=1-Math.exp(-Math.max(0,damping)*Math.max(0,dt));
 return {heave:previous.heave+(target.heave-previous.heave)*a,pitch:previous.pitch+(target.pitch-previous.pitch)*a,roll:previous.roll+(target.roll-previous.roll)*a};
}
