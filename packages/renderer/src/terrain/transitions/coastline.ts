import {cachedRiverMouths,deltaInfluence} from './riverMouths';
import * as THREE from 'three';
import type {WorldGraph,WorldNode} from '@hexlands/world';

type Point={x:number;y:number};
type CoastEdge={from:WorldNode;to:WorldNode;tileId:string;normal:Point;tangent:Point};
export type CoastSample=Point&{normal:Point;tileIds:readonly [string,string];mix:number};
type CoastCorner={incoming?:CoastEdge;outgoing?:CoastEdge;samples:CoastSample[]};
type Coastline={corners:Map<string,CoastCorner>;sections:CoastSample[][];tileVertices:Map<string,WorldNode[]>};

// Keep the complete geographic hex inside the rounded terrain silhouette.
// The outward offset exceeds the convex fillet's inset; inward corners gain
// terrain instead of cutting holes into the two adjoining resource tiles.
const LAND_OFFSET=.12;
export const COASTAL_BEACH_WIDTH=.24;
/** Continuous coastal profile shared by the beach mesh and water distance field.
 * The maximum stays within the navigation clearance reserved for the beach. */
export function coastalProfile(world:WorldGraph,sample:CoastSample){
 const rocky=(id:string)=>{const terrain=world.tiles[id]?.terrainId;return terrain==='mountain'||terrain==='clay'?1:0;};
 const rock=THREE.MathUtils.lerp(rocky(sample.tileIds[0]),rocky(sample.tileIds[1]),sample.mix);
 const phase=world.seed%97,x=sample.x,y=sample.y;
 const variation=.5+.25*Math.sin(x*2.1+y*1.3+phase)+.25*Math.sin(y*4.3-x*2.7+phase*.4);
 const delta=deltaInfluence(cachedRiverMouths(world),sample.x,sample.y);
 return {rock,width:COASTAL_BEACH_WIDTH*(.62+.38*variation)*(1-.25*rock)+delta*.16,delta};
}
const CORNER_RADIUS=.54;
const ARC_STEPS=24;
const cache=new WeakMap<WorldGraph,Coastline>();

function endpoint(node:Point,edge:CoastEdge):CoastSample{
 return{x:node.x+edge.normal.x*LAND_OFFSET,y:node.y+edge.normal.y*LAND_OFFSET,normal:edge.normal,tileIds:[edge.tileId,edge.tileId],mix:0};
}

/** One sampled contour supplies the terrain silhouette, beach and sand fade. */
export function coastlineForWorld(world:WorldGraph):Coastline{
 const cached=cache.get(world);if(cached)return cached;
 const edges:CoastEdge[]=[],corners=new Map<string,CoastCorner>();
 for(const connection of Object.values(world.connections)){
  if(connection.kind!=='perimeter')continue;
  const land=connection.adjacentTileIds.map(id=>world.tiles[id]).filter(tile=>tile&&tile.terrainId!=='lake');
  // All water tiles share the ocean shoreline presentation.
  if(land.length!==1)continue;
  const tile=land[0];if(!tile)continue;
  const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];if(!a||!b)continue;
  const center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},cross=(b.x-a.x)*(center.y-a.y)-(b.y-a.y)*(center.x-a.x),from=cross>0?a:b,to=cross>0?b:a,length=Math.hypot(to.x-from.x,to.y-from.y),tangent={x:(to.x-from.x)/length,y:(to.y-from.y)/length},edge={from,to,tileId:tile.id,tangent,normal:{x:tangent.y,y:-tangent.x}};
  edges.push(edge);
  const start=corners.get(from.id)??{samples:[]};start.outgoing=edge;corners.set(from.id,start);
  const end=corners.get(to.id)??{samples:[]};end.incoming=edge;corners.set(to.id,end);
 }
 const sections:CoastSample[][]=[];
 for(const [nodeId,corner] of corners){
  const node=world.nodes[nodeId]!,{incoming,outgoing}=corner;
  if(!incoming||!outgoing){corner.samples=[endpoint(node,(incoming??outgoing)!)];continue;}
  const turn=Math.atan2(incoming.tangent.x*outgoing.tangent.y-incoming.tangent.y*outgoing.tangent.x,incoming.tangent.x*outgoing.tangent.x+incoming.tangent.y*outgoing.tangent.y);
  if(Math.abs(turn)<1e-6){corner.samples=[endpoint(node,incoming)];continue;}
  const sign=Math.sign(turn),reach=CORNER_RADIUS*Math.tan(Math.abs(turn)/2),start={x:node.x-incoming.tangent.x*reach,y:node.y-incoming.tangent.y*reach},center={x:start.x-incoming.tangent.y*CORNER_RADIUS*sign,y:start.y+incoming.tangent.x*CORNER_RADIUS*sign},startAngle=Math.atan2(start.y-center.y,start.x-center.x);
  for(let step=0;step<=ARC_STEPS;step++){
   const mix=step/ARC_STEPS,angle=startAngle+turn*mix,radial={x:Math.cos(angle),y:Math.sin(angle)},normal={x:radial.x*sign,y:radial.y*sign};
   corner.samples.push({x:center.x+radial.x*CORNER_RADIUS+normal.x*LAND_OFFSET,y:center.y+radial.y*CORNER_RADIUS+normal.y*LAND_OFFSET,normal,tileIds:[incoming.tileId,outgoing.tileId],mix});
  }
  sections.push(corner.samples);
 }
 for(const edge of edges){
  const start=corners.get(edge.from.id)!.samples.at(-1)!,end=corners.get(edge.to.id)!.samples[0]!,samples:CoastSample[]=[];
  const steps=cachedRiverMouths(world).some(m=>Math.hypot((start.x+end.x)/2-m.x,(start.y+end.y)/2-m.y)<1.5)?48:8;
  for(let step=0;step<=steps;step++){const t=step/steps;samples.push({x:THREE.MathUtils.lerp(start.x,end.x,t),y:THREE.MathUtils.lerp(start.y,end.y,t),normal:edge.normal,tileIds:[edge.tileId,edge.tileId],mix:0});}
  sections.push(samples);
 }
 const tileVertices=new Map<string,WorldNode[]>();
 for(const node of Object.values(world.nodes))if(node.type==='vertex')for(const tileId of node.adjacentTileIds){const list=tileVertices.get(tileId)??[];list.push(node);tileVertices.set(tileId,list);}
 const result={corners,sections,tileVertices};cache.set(world,result);return result;
}

/** Each tile uses its share of the same arcs, including added inward fill. */
export function coastalTileShape(world:WorldGraph,tileId:string):THREE.Shape{
 const tile=world.tiles[tileId]!,center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},{corners,tileVertices}=coastlineForWorld(world),vertices=[...(tileVertices.get(tileId)??[])].sort((a,b)=>Math.atan2(a.y-center.y,a.x-center.x)-Math.atan2(b.y-center.y,b.x-center.x)),points:Point[]=[];
 for(const node of vertices){
  const corner=corners.get(node.id);if(!corner){points.push(node);continue;}
  const ownIncoming=corner.incoming?.tileId===tileId,ownOutgoing=corner.outgoing?.tileId===tileId,half=Math.floor((corner.samples.length-1)/2);
  if(ownIncoming&&ownOutgoing)points.push(...corner.samples);
  else if(ownIncoming){points.push(...corner.samples.slice(0,half+1),node);}
  else if(ownOutgoing){points.push(node,...corner.samples.slice(half));}
  else points.push(node);
 }
 const shape=new THREE.Shape();points.forEach((point,index)=>{const x=point.x-center.x,y=point.y-center.y;if(index===0)shape.moveTo(x,y);else shape.lineTo(x,y);});shape.closePath();return shape;
}

export function coastSampleHeight(sample:CoastSample,x:number,y:number,heightAt:(x:number,y:number,tileId:string)=>number){
 return THREE.MathUtils.lerp(heightAt(x,y,sample.tileIds[0]),heightAt(x,y,sample.tileIds[1]),sample.mix);
}
