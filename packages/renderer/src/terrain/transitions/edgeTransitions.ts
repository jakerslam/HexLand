import {riverVisualDistance} from '../../riverChannel';
import * as THREE from 'three';
import type {TerrainId,WorldGraph} from '@hexlands/world';
import {coastlineForWorld,coastalProfile,COASTAL_BEACH_WIDTH,coastSampleHeight,type CoastSample} from './coastline';

function transitionColor(first:THREE.Color,second:THREE.Color,amount:number){return first.clone().convertLinearToSRGB().lerp(second.clone().convertLinearToSRGB(),amount).convertSRGBToLinear();}

function sharedNodeTerrainColor(world:WorldGraph,nodeId:string,baseColors:Record<TerrainId,string>){
 const node=world.nodes[nodeId],neighbors=(node?.adjacentTileIds??[]).map(id=>world.tiles[id]).filter((tile):tile is NonNullable<typeof tile>=>!!tile&&tile.terrainId!=='lake');
 if(!neighbors.length)return new THREE.Color('#8b9a8c');
 const colors=neighbors.map(tile=>new THREE.Color(baseColors[tile.terrainId]).convertLinearToSRGB()),sum=colors.reduce((value,color)=>({r:value.r+color.r,g:value.g+color.g,b:value.b+color.b}),{r:0,g:0,b:0});
 return new THREE.Color(sum.r/colors.length,sum.g/colors.length,sum.b/colors.length).convertSRGBToLinear();
}

/** A continuous ground-color blend between neighboring hex bases with different materials. */
export function createTerrainColorTransitionGeometry(world:WorldGraph,baseColors:Record<TerrainId,string>,width:number,heightAt:(x:number,y:number,tileId:string)=>number):THREE.BufferGeometry|null{
 if(width<=0)return null;
 const positions:number[]=[],colors:number[]=[],color=(terrain:TerrainId)=>new THREE.Color(baseColors[terrain]),push=(point:{x:number;y:number},z:number,tint:THREE.Color,alpha:number)=>{positions.push(point.x,point.y,z);colors.push(tint.r,tint.g,tint.b,alpha);},offset=.018;
 for(const connection of Object.values(world.connections)){
  if(connection.kind!=='perimeter'||connection.adjacentTileIds.length!==2)continue;
  const first=world.tiles[connection.adjacentTileIds[0]!],second=world.tiles[connection.adjacentTileIds[1]!];if(!first||!second||first.terrainId===second.terrainId)continue;
  const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];if(!a||!b)continue;
  const midpoint={x:(a.x+b.x)/2,y:(a.y+b.y)/2},center=(tile:typeof first)=>({x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)}),inset=(tile:typeof first)=>{const c=center(tile),dx=c.x-midpoint.x,dy=c.y-midpoint.y,length=Math.hypot(dx,dy)||1;return{x:dx/length*width,y:dy/length*width};},firstOffset=inset(first),secondOffset=inset(second),aFirst={x:a.x+firstOffset.x,y:a.y+firstOffset.y},bFirst={x:b.x+firstOffset.x,y:b.y+firstOffset.y},aSecond={x:a.x+secondOffset.x,y:a.y+secondOffset.y},bSecond={x:b.x+secondOffset.x,y:b.y+secondOffset.y},firstColor=color(first.terrainId),secondColor=color(second.terrainId),nodeColorA=sharedNodeTerrainColor(world,a.id,baseColors),nodeColorB=sharedNodeTerrainColor(world,b.id,baseColors),nodeHeight=(node:typeof a)=>Math.max(...node.adjacentTileIds.map(id=>world.tiles[id]?heightAt(node.x,node.y,id):.025)),edgeZA=nodeHeight(a)+offset,edgeZB=nodeHeight(b)+offset;
  const addBand=(tileId:string,terrainColor:THREE.Color,innerA:{x:number;y:number},innerB:{x:number;y:number})=>{const across=8,along=6,ease=(value:number)=>value*value*(3-2*value),point=(t:number,s:number)=>{const edgeX=a.x+(b.x-a.x)*s,edgeY=a.y+(b.y-a.y)*s,insideX=innerA.x+(innerB.x-innerA.x)*s,insideY=innerA.y+(innerB.y-innerA.y)*s;return{x:edgeX+(insideX-edgeX)*t,y:edgeY+(insideY-edgeY)*t};},tint=(t:number,s:number)=>transitionColor(transitionColor(nodeColorA,nodeColorB,s),terrainColor,ease(t)),alpha=(t:number)=>1-ease(t),z=(position:{x:number;y:number},t:number,s:number)=>THREE.MathUtils.lerp(THREE.MathUtils.lerp(edgeZA,edgeZB,s),heightAt(position.x,position.y,tileId)+offset,t);for(let row=0;row<across;row++)for(let column=0;column<along;column++){const t0=row/across,t1=(row+1)/across,s0=column/along,s1=(column+1)/along,p00=point(t0,s0),p01=point(t0,s1),p10=point(t1,s0),p11=point(t1,s1),c00=tint(t0,s0),c01=tint(t0,s1),c10=tint(t1,s0),c11=tint(t1,s1);push(p00,z(p00,t0,s0),c00,alpha(t0));push(p01,z(p01,t0,s1),c01,alpha(t0));push(p11,z(p11,t1,s1),c11,alpha(t1));push(p00,z(p00,t0,s0),c00,alpha(t0));push(p11,z(p11,t1,s1),c11,alpha(t1));push(p10,z(p10,t1,s0),c10,alpha(t1));}};
  addBand(first.id,firstColor,aFirst,bFirst);addBand(second.id,secondColor,aSecond,bSecond);
 }
 if(!positions.length)return null;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

type CoastVertex={position:THREE.Vector3;color:THREE.Color;alpha:number};

/** Tessellate matching offsets of the coastline, without overlapping corner fans. */
function coastalBand(world:WorldGraph,acrossSteps:number,vertex:(sample:CoastSample,t:number)=>CoastVertex,transparent=false):THREE.BufferGeometry|null{
 const positions:number[]=[],colors:number[]=[],push=(value:CoastVertex)=>{positions.push(value.position.x,value.position.y,value.position.z);colors.push(value.color.r,value.color.g,value.color.b);if(transparent)colors.push(value.alpha);};
 for(const section of coastlineForWorld(world).sections)for(let column=0;column<section.length-1;column++)for(let row=0;row<acrossSteps;row++){
  const a=section[column]!,b=section[column+1]!,t0=row/acrossSteps,t1=(row+1)/acrossSteps,p00=vertex(a,t0),p01=vertex(b,t0),p10=vertex(a,t1),p11=vertex(b,t1);
  push(p00);push(p01);push(p11);push(p00);push(p11);push(p10);
 }
 if(!positions.length)return null;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,transparent?4:3));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

/** Sand fades over the textured ground along the same arcs as the beach. */
export function createCoastalLandColorTransitionGeometry(world:WorldGraph,width:number,heightAt:(x:number,y:number,tileId:string)=>number,beachColor='#dfc582'):THREE.BufferGeometry|null{
 if(width<=0)return null;
 const sand=new THREE.Color(beachColor);
 return coastalBand(world,10,(sample,t)=>{
  const profile=coastalProfile(world,sample),distance=-width*(profile.width/COASTAL_BEACH_WIDTH)*(1-t),x=sample.x+sample.normal.x*distance,y=sample.y+sample.normal.y*distance;
  return{position:new THREE.Vector3(x,y,coastSampleHeight(sample,x,y,heightAt)+.02),color:sand,alpha:t*t*(3-2*t)*THREE.MathUtils.smoothstep(riverVisualDistance(world,x,y),-.025,.025)};
 },true);
}

/** A continuous beach ribbon with circular, tangent joins on both edges. */
export function createCoastalBeachGeometry(world:WorldGraph,width:number,heightAt:(x:number,y:number,tileId:string)=>number,innerColor='#dfc582',outerColor='#64b3b6',waterLevel=-.27):THREE.BufferGeometry|null{
 if(width<=0)return null;
 const sand=new THREE.Color(innerColor),gravel=new THREE.Color('#9b9179'),water=new THREE.Color(outerColor);
 return coastalBand(world,24,(sample,t)=>{
  const profile=coastalProfile(world,sample),reach=width*profile.width/COASTAL_BEACH_WIDTH;
  const x=sample.x+sample.normal.x*reach*t,y=sample.y+sample.normal.y*reach*t,z=THREE.MathUtils.lerp(coastSampleHeight(sample,sample.x,sample.y,heightAt)+.02,waterLevel,t);
  const shore=transitionColor(sand,gravel,profile.rock*.85);
  // Cut the beach at the actual water spline, including its flared outlet.
  const landAlpha=THREE.MathUtils.smoothstep(riverVisualDistance(world,x,y),-.025,.025);
  return{position:new THREE.Vector3(x,y,z),color:transitionColor(shore,water,t*t*(3-2*t)),alpha:(1-THREE.MathUtils.smoothstep(t,.62,1))*landAlpha};
 },true);
}
