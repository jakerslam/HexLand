import {axialToWorld,type WorldGraph} from '@hexlands/world';
import type {Structure} from '@hexlands/engine';

export type AudioView={x:number;y:number;zoom:number};
export type LocalAudioMix={woodland:number;coast:number;settlement:number};

/** Sample only visible geography around the camera. The radius expands as the
 * camera zooms out so a broad view retains a balanced soundscape. */
export function sampleAudioPerspective(world:WorldGraph,structures:Record<string,Structure>,hidden:ReadonlySet<string>,view:AudioView):LocalAudioMix{
 const radius=Math.max(1.5,Math.min(12,4/Math.max(.35,view.zoom)));
 let total=0,woodland=0,coast=0,settlement=0;
 const weight=(x:number,y:number)=>{
  const d=Math.hypot(x-view.x,y-view.y)/radius;
  return d>=1?0:(1-d*d)**2;
 };
 for(const tile of Object.values(world.tiles)){
  if(hidden.has(tile.id))continue;
  const p=axialToWorld(tile.q,tile.r),w=weight(p.x,p.y);total+=w;
  if(tile.terrainId==='forest')woodland+=w;
  if(tile.terrainId==='lake')coast+=w;
  else if(world.oceanTiles){
   const neighbors=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
   const exposed=neighbors.filter(([q,r])=>!world.tiles[`${tile.q+q!},${tile.r+r!}`]).length;
   coast+=w*exposed/3;
  }
 }
 for(const structure of Object.values(structures)){
  const node=world.nodes[structure.nodeId];if(!node||node.adjacentTileIds.every(id=>hidden.has(id)))continue;
  settlement+=weight(node.x,node.y);
 }
 return {woodland:Math.min(1,woodland/Math.max(1,total)*2.4),coast:Math.min(1,coast/Math.max(1,total)*2.4),settlement:Math.min(1,settlement/3)};
}
