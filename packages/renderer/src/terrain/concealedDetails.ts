import {axialToWorld,type HexTile} from '@hexlands/world';

/** Include a margin for props whose geometry extends beyond their origin. */
export function overlapsConcealedTile(x:number,y:number,tiles:Record<string,HexTile>|undefined,margin=0){
 if(!tiles)return false;
 for(const tile of Object.values(tiles)){
  const center=axialToWorld(tile.q,tile.r),dx=Math.abs(x-center.x),dy=Math.abs(y-center.y);
  if(dx<=1+margin&&dy<=Math.sqrt(3)/2+margin&&Math.sqrt(3)*dx+dy<=Math.sqrt(3)+2*margin)return true;
 }
 return false;
}
