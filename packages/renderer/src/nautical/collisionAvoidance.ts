export function closestApproach(a:{x:number;y:number;vx:number;vy:number},b:{x:number;y:number;vx:number;vy:number},horizonSeconds:number){
 const dx=b.x-a.x,dy=b.y-a.y,dvx=b.vx-a.vx,dvy=b.vy-a.vy,speedSquared=dvx*dvx+dvy*dvy;
 const time=speedSquared>1e-8?Math.max(0,Math.min(horizonSeconds,-(dx*dvx+dy*dvy)/speedSquared)):horizonSeconds;
 return{time,distance:Math.hypot(dx+dvx*time,dy+dvy*time)};
}
