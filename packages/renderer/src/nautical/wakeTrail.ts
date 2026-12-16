import type {WakePoint} from './types';

/** Trim even when the vessel has stopped. */
export function pruneWakePoints(points:WakePoint[],time:number,lifetime:number){
 const cutoff=time-lifetime;let removed=0;
 while(points.length&&points[0]!.time<cutoff){points.shift();removed++;}
 return removed>0;
}
/** Maintains a time and capacity bounded history of actual vessel positions. */
export function appendWakePoint(points:WakePoint[],point:WakePoint,capacity:number,lifetime:number,spacing=.012){
 pruneWakePoints(points,point.time,lifetime);
 const previous=points[points.length-1];if(previous&&Math.hypot(point.x-previous.x,point.y-previous.y)<spacing)return false;
 points.push(point);if(points.length>capacity)points.splice(0,points.length-capacity);return true;
}
