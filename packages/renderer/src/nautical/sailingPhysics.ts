import type {VesselConfig} from './types';

export function wrapAngle(angle:number){return((angle+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;}
export function angleDifference(from:number,to:number){return wrapAngle(to-from);}

/** Wind direction is the direction air travels toward, in board-plane radians. */
export function sailingPolarScale(heading:number,windTravelDirection:number,config:Pick<VesselConfig,'sailingPolar'>){
 const sourceAngle=wrapAngle(windTravelDirection+Math.PI),relative=Math.abs(angleDifference(sourceAngle,heading))*180/Math.PI,polar=config.sailingPolar;
 if(relative<=polar[0]![0])return polar[0]![1];
 for(let index=1;index<polar.length;index++){
  const left=polar[index-1]!,right=polar[index]!;
  if(relative<=right[0]){const t=(relative-left[0])/Math.max(1,right[0]-left[0]);return left[1]+(right[1]-left[1])*t;}
 }
 return polar[polar.length-1]![1];
}

export function sailingPropulsion(heading:number,windTravelDirection:number,windStrength:number,config:VesselConfig){
 const angle=Math.abs(angleDifference(windTravelDirection+Math.PI,heading));
 const sailScale=angle<config.upwindNoGoAngle ? .025 : sailingPolarScale(heading,windTravelDirection,config);
 return Math.max(.025,Math.min(1,windStrength*config.windSpeed*sailScale));
}
