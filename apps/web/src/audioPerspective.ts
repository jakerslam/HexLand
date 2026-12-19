import {axialToWorld,type WorldGraph} from '@hexlands/world';
import type {Structure} from '@hexlands/engine';

export type AudioView={x:number;y:number;zoom:number;bearing?:number};
export type AmbientSource='woodland'|'coast'|'settlement'|'river'|'waterfall';
export type LocalAudioMix={woodland:number;coast:number;settlement:number;river:number;waterfall:number;pans:Record<AmbientSource,number>};

/** Sample visible sources around the camera. Stereo positions use the camera's
 * right vector, so rotating the map also rotates the apparent soundscape. */
export function sampleAudioPerspective(world:WorldGraph,structures:Record<string,Structure>,hidden:ReadonlySet<string>,view:AudioView,riverTiles:readonly string[]=[]):LocalAudioMix{
 const radius=Math.max(1.5,Math.min(12,4/Math.max(.35,view.zoom)));
 const sums:Record<AmbientSource,number>={woodland:0,coast:0,settlement:0,river:0,waterfall:0};
 const lateral:Record<AmbientSource,number>={woodland:0,coast:0,settlement:0,river:0,waterfall:0};
 const bearing=view.bearing??0,rx=Math.cos(bearing),ry=Math.sin(bearing);
 const weight=(x:number,y:number)=>{
  const d=Math.hypot(x-view.x,y-view.y)/radius;
  return d>=1?0:(1-d*d)**2;
 };
 const add=(kind:AmbientSource,x:number,y:number,w:number)=>{
  sums[kind]+=w;
  lateral[kind]+=w*Math.max(-1,Math.min(1,((x-view.x)*rx+(y-view.y)*ry)/(radius*.65)));
 };
 let total=0;
 for(const tile of Object.values(world.tiles)){
  if(hidden.has(tile.id))continue;
  const p=axialToWorld(tile.q,tile.r),w=weight(p.x,p.y);total+=w;
  if(tile.terrainId==='forest')add('woodland',p.x,p.y,w);
  if(tile.goldField)add('waterfall',p.x,p.y,w);
  if(tile.terrainId==='lake')add('coast',p.x,p.y,w);
  else if(world.oceanTiles){
   const neighbors=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
   const exposed=neighbors.filter(([q,r])=>!world.tiles[`${tile.q+q!},${tile.r+r!}`]).length;
   add('coast',p.x,p.y,w*exposed/3);
  }
 }
 for(const structure of Object.values(structures)){
  const node=world.nodes[structure.nodeId];if(!node||node.adjacentTileIds.every(id=>hidden.has(id)))continue;
  add('settlement',node.x,node.y,weight(node.x,node.y));
 }
 for(const id of new Set(riverTiles)){
  const tile=world.tiles[id];if(!tile||hidden.has(id))continue;
  const p=axialToWorld(tile.q,tile.r);add('river',p.x,p.y,weight(p.x,p.y));
 }
 const pans={} as Record<AmbientSource,number>;
 for(const kind of Object.keys(sums) as AmbientSource[])pans[kind]=sums[kind]>0?lateral[kind]/sums[kind]*.8:0;
 return {woodland:Math.min(1,sums.woodland/Math.max(1,total)*2.4),coast:Math.min(1,sums.coast/Math.max(1,total)*2.4),
  settlement:Math.min(1,sums.settlement/3),river:Math.min(1,sums.river/1.5),waterfall:Math.min(1,sums.waterfall),pans};
}
