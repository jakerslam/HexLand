export type WildlifeStimulus={x:number;y:number;strength:number};
export type WildlifeOffset={x:number;y:number;heading:number};

/** A short, bounded retreat from recent pointer motion. No simulation state changes. */
export function wildlifeReaction(x:number,y:number,phase:number,stimulus?:WildlifeStimulus):WildlifeOffset{
 if(!stimulus)return {x:0,y:0,heading:0};
 const dx=x-stimulus.x,dy=y-stimulus.y,d=Math.hypot(dx,dy);
 const radius=.48,falloff=Math.max(0,1-d/radius);
 const amount=.14*falloff*falloff*(3-2*falloff)*Math.max(0,Math.min(1,stimulus.strength));
 const heading=d>.001?Math.atan2(dy,dx):phase;
 return {x:Math.cos(heading)*amount,y:Math.sin(heading)*amount,heading};
}
