import {axialToWorld,seededRandom,type HexTile,type WorldGraph} from '@hexlands/world';

export type GroundCoverPatch={x:number;y:number;rotation:number;scale:number;tint:number};

/** World-grid colonies keep the same patches on either side of a hex boundary. */
export function cloverCover(world:WorldGraph,tile:HexTile):GroundCoverPatch[]{
 const center=axialToWorld(tile.q,tile.r),cell=.72,reach=.24,result:GroundCoverPatch[]=[];
 const inside=(x:number,y:number)=>{
  const dx=Math.abs(x-center.x),dy=Math.abs(y-center.y);
  return dy<Math.sqrt(3)/2&&Math.sqrt(3)*dx+dy<Math.sqrt(3);
 };
 for(let gx=Math.floor((center.x-1-reach)/cell);gx<=Math.floor((center.x+1+reach)/cell);gx++)
  for(let gy=Math.floor((center.y-1-reach)/cell);gy<=Math.floor((center.y+1+reach)/cell);gy++){
   const seed=(world.seed^Math.imul(gx,0x45d9f3b)^Math.imul(gy,0x27d4eb2d))>>>0,random=seededRandom(seed);
   // A broad spatial field groups colonies into wetter and sparser areas.
   const moisture=(Math.sin(gx*.43+world.seed%17)+Math.cos(gy*.39-gx*.19))*.25+.5;
   if(random()> .18+moisture*.48)continue;
   const x=(gx+random())*cell,y=(gy+random())*cell,count=4+Math.floor(random()*5);
   for(let i=0;i<count;i++){
    const angle=random()*Math.PI*2,r=Math.sqrt(random())*reach,px=x+Math.cos(angle)*r,py=y+Math.sin(angle)*r*.76;
    const rotation=random()*Math.PI*2,scale=.72+random()*.52,tint=random();
    if(inside(px,py))result.push({x:px,y:py,rotation,scale,tint});
   }
  }
 return result;
}
