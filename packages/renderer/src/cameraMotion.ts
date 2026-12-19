export type CameraPose={x:number;y:number;zoom:number;rotation:number;tilt:number};

/** Frame-rate independent wheel smoothing in logarithmic zoom space. */
export function smoothCameraZoom(current:number,target:number,seconds:number){
 if(!(current>0&&target>0))return current;
 const blend=1-Math.exp(-Math.max(0,seconds)*14);
 const next=Math.exp(Math.log(current)+(Math.log(target)-Math.log(current))*blend);
 return Math.abs(Math.log(next/target))<.0005?target:next;
}

/** Ease at both ends and take the short way around the compass. */
export function interpolateCamera(from:CameraPose,to:CameraPose,progress:number):CameraPose{
 const t=Math.max(0,Math.min(1,progress)),e=t*t*t*(t*(t*6-15)+10);
 const angle=Math.atan2(Math.sin(to.rotation-from.rotation),Math.cos(to.rotation-from.rotation));
 return {
  x:from.x+(to.x-from.x)*e,y:from.y+(to.y-from.y)*e,
  zoom:Math.exp(Math.log(Math.max(.001,from.zoom))*(1-e)+Math.log(Math.max(.001,to.zoom))*e),
  rotation:from.rotation+angle*e,tilt:from.tilt+(to.tilt-from.tilt)*e
 };
}
