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
