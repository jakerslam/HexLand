/** Planar geography. Board +X is east, +Y is north, +Z is elevation.
 * Bearings are clockwise degrees from north. Axial coordinates remain unchanged. */
export type Point2={x:number;y:number};
export const normalizeBearing=(degrees:number)=>((degrees%360)+360)%360;
export const oppositeBearing=(degrees:number)=>normalizeBearing(degrees+180);
export const signedBearingDifference=(from:number,to:number)=>normalizeBearing(to-from+180)-180;
export const interpolateBearing=(from:number,to:number,t:number)=>normalizeBearing(from+signedBearingDifference(from,to)*t);
export function bearingVector(bearing:number):Point2 {const a=bearing*Math.PI/180;return{x:Math.sin(a),y:Math.cos(a)};}
export function vectorBearing(vector:Point2){return normalizeBearing(Math.atan2(vector.x,vector.y)*180/Math.PI);}
export function bearingBetween(from:Point2,to:Point2){return vectorBearing({x:to.x-from.x,y:to.y-from.y});}
export function boardAngleFromBearing(bearing:number){return (90-bearing)*Math.PI/180;}
export function bearingFromBoardAngle(radians:number){return normalizeBearing(90-radians*180/Math.PI);}
export function cameraRelativeBearing(bearing:number,cameraUpBearing:number){return normalizeBearing(bearing-cameraUpBearing);}
export function bearingName(bearing:number){return ['N','NE','E','SE','S','SW','W','NW'][Math.round(normalizeBearing(bearing)/45)%8]!;}
export function hexNeighborBearing(dq:number,dr:number){return vectorBearing({x:1.5*dq,y:Math.sqrt(3)*(dr+dq/2)});}
export function horizontalProjection(vector:{x:number;y:number;z:number}):Point2{return{x:vector.x,y:vector.y};}
