import * as THREE from 'three';
import type {TerrainId,WorldGraph} from '@hexlands/world';

export interface TerrainEdgeTransition{
 from:readonly TerrainId[];
 to:'ocean'|TerrainId;
 width:number;
 innerColor:string;
 outerColor:string;
 waterLevel?:number;
 zOffset?:number;
}

function transitionMidpoint(first:THREE.Color,second:THREE.Color){
 // Interpolate perceptually between the source swatches; geometry attributes
 // are converted back to linear RGB for Three.js lighting.
 return first.clone().convertLinearToSRGB().lerp(second.clone().convertLinearToSRGB(),.5).convertSRGBToLinear();
}

/** A narrow ground-color blend between neighboring hex bases with different materials. */
export function createTerrainColorTransitionGeometry(world:WorldGraph,baseColors:Record<TerrainId,string>,width:number,heightAt:(x:number,y:number,tileId:string)=>number):THREE.BufferGeometry|null{
 if(width<=0)return null;
 const positions:number[]=[],colors:number[]=[],color=(terrain:TerrainId)=>new THREE.Color(baseColors[terrain]),push=(point:{x:number;y:number},z:number,tint:THREE.Color)=>{positions.push(point.x,point.y,z);colors.push(tint.r,tint.g,tint.b);},offset=.018;
 for(const connection of Object.values(world.connections)){
  if(connection.kind!=='perimeter'||connection.adjacentTileIds.length!==2)continue;
  const first=world.tiles[connection.adjacentTileIds[0]!],second=world.tiles[connection.adjacentTileIds[1]!];if(!first||!second||first.terrainId===second.terrainId)continue;
  const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];if(!a||!b)continue;
  const midpoint={x:(a.x+b.x)/2,y:(a.y+b.y)/2},center=(tile:typeof first)=>({x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)}),inset=(tile:typeof first)=>{const c=center(tile),dx=c.x-midpoint.x,dy=c.y-midpoint.y,length=Math.hypot(dx,dy)||1;return{x:dx/length*width,y:dy/length*width};},firstOffset=inset(first),secondOffset=inset(second),aFirst={x:a.x+firstOffset.x,y:a.y+firstOffset.y},bFirst={x:b.x+firstOffset.x,y:b.y+firstOffset.y},aSecond={x:a.x+secondOffset.x,y:a.y+secondOffset.y},bSecond={x:b.x+secondOffset.x,y:b.y+secondOffset.y},firstColor=color(first.terrainId),secondColor=color(second.terrainId),blend=transitionMidpoint(firstColor,secondColor),firstZA=heightAt(aFirst.x,aFirst.y,first.id)+offset,firstZB=heightAt(bFirst.x,bFirst.y,first.id)+offset,secondZA=heightAt(aSecond.x,aSecond.y,second.id)+offset,secondZB=heightAt(bSecond.x,bSecond.y,second.id)+offset,edgeZA=Math.max(heightAt(a.x,a.y,first.id),heightAt(a.x,a.y,second.id))+offset,edgeZB=Math.max(heightAt(b.x,b.y,first.id),heightAt(b.x,b.y,second.id))+offset;
  push(aFirst,firstZA,firstColor);push(a,edgeZA,blend);push(b,edgeZB,blend);push(aFirst,firstZA,firstColor);push(b,edgeZB,blend);push(bFirst,firstZB,firstColor);
  push(a,edgeZA,blend);push(aSecond,secondZA,secondColor);push(bSecond,secondZB,secondColor);push(a,edgeZA,blend);push(bSecond,secondZB,secondColor);push(b,edgeZB,blend);
 }
 if(!positions.length)return null;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

/** Builds a narrow, vertex-blended band along edges where two terrain regions meet. */
export function createTerrainTransitionGeometry(world:WorldGraph,transition:TerrainEdgeTransition,heightAt:(x:number,y:number,tileId:string)=>number):THREE.BufferGeometry|null{
 const positions:number[]=[],colors:number[]=[],innerColor=new THREE.Color(transition.innerColor),outerColor=new THREE.Color(transition.outerColor),offset=transition.zOffset??.012,edges:{tileId:string;aId:string;bId:string;a:{x:number;y:number};b:{x:number;y:number};nx:number;ny:number}[]=[],nodeNormals=new Map<string,{x:number;y:number}[]>();
 const push=(x:number,y:number,z:number,color:THREE.Color)=>{positions.push(x,y,z);colors.push(color.r,color.g,color.b);};
 for(const connection of Object.values(world.connections)){
  if(connection.kind!=='perimeter')continue;
  const fromTile=connection.adjacentTileIds.map(id=>world.tiles[id]).find(tile=>tile&&transition.from.includes(tile.terrainId));
  if(!fromTile)continue;
  const isOceanEdge=connection.adjacentTileIds.length===1;
  const meetsTarget=transition.to==='ocean'?isOceanEdge:connection.adjacentTileIds.some(id=>id!==fromTile.id&&world.tiles[id]?.terrainId===transition.to);
  if(!meetsTarget)continue;
  const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];if(!a||!b)continue;
  const centerX=1.5*fromTile.q,centerY=Math.sqrt(3)*(fromTile.r+fromTile.q/2),midX=(a.x+b.x)/2,midY=(a.y+b.y)/2,dx=midX-centerX,dy=midY-centerY,length=Math.hypot(dx,dy)||1,nx=dx/length,ny=dy/length;
  edges.push({tileId:fromTile.id,aId:a.id,bId:b.id,a,b,nx,ny});
  for(const nodeId of [a.id,b.id]){const normals=nodeNormals.get(nodeId)??[];normals.push({x:nx,y:ny});nodeNormals.set(nodeId,normals);}
 }
 // Offset shared shoreline vertices along the averaged outward normal. This
 // miter join makes neighboring beach strips meet cleanly at board corners.
 const nodeOffsets=new Map<string,{x:number;y:number}>();for(const [nodeId,normals] of nodeNormals){const sum=normals.reduce((value,normal)=>({x:value.x+normal.x,y:value.y+normal.y}),{x:0,y:0}),length=Math.hypot(sum.x,sum.y)||1,bisector={x:sum.x/length,y:sum.y/length},projection=Math.max(.5,Math.min(...normals.map(normal=>bisector.x*normal.x+bisector.y*normal.y))),distance=transition.width/projection;nodeOffsets.set(nodeId,{x:bisector.x*distance,y:bisector.y*distance});}
 for(const edge of edges){const offsetA=nodeOffsets.get(edge.aId)!,offsetB=nodeOffsets.get(edge.bId)!,waterA={x:edge.a.x+offsetA.x,y:edge.a.y+offsetA.y},waterB={x:edge.b.x+offsetB.x,y:edge.b.y+offsetB.y},edgeAZ=heightAt(edge.a.x,edge.a.y,edge.tileId)+offset,edgeBZ=heightAt(edge.b.x,edge.b.y,edge.tileId)+offset,waterZ=transition.waterLevel??-.16;
  // Keep the resource terrain clear: the sand ribbon begins at its edge and
  // slopes outward over the ocean surface, blending into the water color.
  push(edge.a.x,edge.a.y,edgeAZ,innerColor);push(waterA.x,waterA.y,waterZ,outerColor);push(waterB.x,waterB.y,waterZ,outerColor);
  push(edge.a.x,edge.a.y,edgeAZ,innerColor);push(waterB.x,waterB.y,waterZ,outerColor);push(edge.b.x,edge.b.y,edgeBZ,innerColor);
 }
 if(!positions.length)return null;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}
