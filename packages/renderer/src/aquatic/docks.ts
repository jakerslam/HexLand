import type {WorldGraph} from '@hexlands/world';
import {PORT_DOCK,portBerth} from '../nautical/portDock';

type Dock={x:number;y:number;angle:number};
export type DockIndex=Map<string,Dock[]>;
/** Use the same berth transform as the dock model. */
export function aquaticDockIndex(world:WorldGraph,ports:readonly {connectionId:string}[],hidden:ReadonlySet<string>=new Set()){
 const index:DockIndex=new Map();
 for(const port of ports){
  const edge=world.connections[port.connectionId],a=edge&&world.nodes[edge.fromNodeId],b=edge&&world.nodes[edge.toNodeId];
  const tile=edge?.adjacentTileIds.map(id=>world.tiles[id]).find(t=>t&&t.terrainId!=='lake'&&!hidden.has(t.id));
  if(!a||!b||!tile)continue;
  const berth=portBerth(a,b,{x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},0);
  const dock={...berth.dock,angle:berth.dockRotation};
  for(let x=Math.floor(dock.x-1);x<=Math.floor(dock.x+1);x++)for(let y=Math.floor(dock.y-1);y<=Math.floor(dock.y+1);y++){
   const key=x+','+y,cell=index.get(key)??[];cell.push(dock);index.set(key,cell);
  }
 }
 return index;
}
export function intersectsDock(index:DockIndex|undefined,p:{x:number;y:number},clearance:number,depth?:number){
 const docks=index?.get(Math.floor(p.x)+','+Math.floor(p.y));if(!docks)return false;
 for(const d of docks){
  const dx=p.x-d.x,dy=p.y-d.y,c=Math.cos(d.angle),s=Math.sin(d.angle),x=dx*c+dy*s,y=-dx*s+dy*c;
  if(depth===undefined){
   if(Math.abs(x)<PORT_DOCK.widthScale*.5+clearance&&Math.abs(y)<PORT_DOCK.length*.5+clearance)return true;
  }else{
   // Fish can pass below the deck, with clearance around the support piles.
   for(const px of [-.085,.085])for(const py of [-.18,.18])
    if(Math.hypot(x-px,y-py)<.022+clearance)return true;
  }
 }
 return false;
}
