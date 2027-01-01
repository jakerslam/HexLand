import {axialToWorld,type HexTile} from '@hexlands/world';

/** Cache tile centers for frequently moving objects. Rebuild when fog changes. */
export function concealmentMask(tiles:Record<string,HexTile>|undefined){
 const centers=Object.values(tiles??{}).map(tile=>axialToWorld(tile.q,tile.r));
 return (x:number,y:number,margin=0)=>{
  for(const center of centers){
   const dx=Math.abs(x-center.x),dy=Math.abs(y-center.y);
   if(dx<=1+margin&&dy<=Math.sqrt(3)/2+margin&&Math.sqrt(3)*dx+dy<=Math.sqrt(3)+2*margin)return true;
  }
  return false;
 };
}

/** Include a margin for props whose geometry extends beyond their origin. */
export function overlapsConcealedTile(x:number,y:number,tiles:Record<string,HexTile>|undefined,margin=0){
 if(!tiles)return false;
 for(const tile of Object.values(tiles)){
  const center=axialToWorld(tile.q,tile.r),dx=Math.abs(x-center.x),dy=Math.abs(y-center.y);
  if(dx<=1+margin&&dy<=Math.sqrt(3)/2+margin&&Math.sqrt(3)*dx+dy<=Math.sqrt(3)+2*margin)return true;
 }
 return false;
}
