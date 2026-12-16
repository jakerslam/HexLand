type Point={x:number;y:number};

/** Shared visual berth dimensions in board units. Local dock length runs seaward. */
export const PORT_DOCK={length:.5,widthScale:.28,heightScale:.39,centerOffset:.5,berthGap:.002,waterline:-.18} as const;

export function portBerth(a:Point,b:Point,tileCenter:Point,hullWidth:number,dockFacingReach?:number){
 const midpoint={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
 const dx=midpoint.x-tileCenter.x,dy=midpoint.y-tileCenter.y,length=Math.hypot(dx,dy)||1;
 const outward={x:dx/length,y:dy/length};
 const dockOffset=PORT_DOCK.centerOffset,tip=dockOffset+PORT_DOCK.length/2;
 const shipOffset=tip+Math.max(0,dockFacingReach??hullWidth/2)+PORT_DOCK.berthGap;
 return {
  outward,
  dock:{x:midpoint.x+outward.x*dockOffset,y:midpoint.y+outward.y*dockOffset},
  ship:{x:midpoint.x+outward.x*shipOffset,y:midpoint.y+outward.y*shipOffset},
  dockRotation:Math.atan2(outward.y,outward.x)-Math.PI/2,
  // The ship's bow points along local negative Y.
  shipRotation:Math.atan2(b.y-a.y,b.x-a.x)+Math.PI/2
 };
}
