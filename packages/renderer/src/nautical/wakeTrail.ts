import type {WakePoint} from './types';

/** Maintains a time and capacity bounded history of actual vessel positions. */
export function appendWakePoint(points:WakePoint[],point:WakePoint,capacity:number,lifetime:number){
 const previous=points[points.length-1];if(previous&&Math.hypot(point.x-previous.x,point.y-previous.y)<.012)return false;
 points.push(point);if(points.length>capacity)points.splice(0,points.length-capacity);
 const cutoff=point.time-lifetime;while(points.length>2&&points[0]!.time<cutoff)points.shift();return true;
}
