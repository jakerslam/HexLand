import * as THREE from 'three';
import type {WorldGraph} from '@hexlands/world';
import {terrainSurfaceHeight,type TerrainPlacementOptions} from '../terrainPlacement';

/** Decorative masonry skirts follow the unmodified terrain beneath a level plinth. */
export function createBuildingFoundation(world:WorldGraph,nodeId:string,level:1|2,baseZ:number,angle:number,options:TerrainPlacementOptions){
 const node=world.nodes[nodeId];if(!node)return null;
 const tiles=node.adjacentTileIds.filter(id=>world.tiles[id]?.terrainId!=='lake'&&(node.type==='center'||!['mountain','clay'].includes(world.tiles[id]?.terrainId??'')));
 if(!tiles.length)return null;
 const hx=level===1?.29:.47,hy=level===1?.43:.31,cut=.045,scale=.75;
 const outline=[[-hx+cut,-hy],[hx-cut,-hy],[hx,-hy+cut],[hx,hy-cut],[hx-cut,hy],[-hx+cut,hy],[-hx,hy-cut],[-hx,-hy+cut]];
 const cos=Math.cos(angle),sin=Math.sin(angle);
 const sample=(x:number,y:number,spread:number)=>{
  const wx=node.x+(x*cos-y*sin)*scale*spread,wy=node.y+(x*sin+y*cos)*scale*spread;
  return terrainSurfaceHeight(world,wx,wy,tiles,{},options)-.025;
 };
 const samples=outline.map(([x,y])=>sample(x!,y!,1.28));
 const depth=baseZ-Math.min(...samples);if(depth<.065)return null;
 const positions:number[]=[],colors:number[]=[],stone=new THREE.Color('#918b7c'),mortar=new THREE.Color('#655f53');
 const ring=(fraction:number)=>outline.map(([x,y],i)=>{
  const spread=1+(.28*(1-fraction)),z=THREE.MathUtils.lerp((samples[i]!-baseZ)/scale,.006,fraction);
  return new THREE.Vector3(x!*spread,y!*spread,z);
 });
 const triangle=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,color:THREE.Color)=>{for(const p of [a,b,c]){positions.push(p.x,p.y,p.z);colors.push(color.r,color.g,color.b);}};
 const join=(lower:THREE.Vector3[],upper:THREE.Vector3[],shade:THREE.Color)=>{
  for(let i=0;i<outline.length;i++){
   const j=(i+1)%outline.length,color=shade.clone().multiplyScalar(.9+(i%3)*.04);
   triangle(lower[i]!,lower[j]!,upper[j]!,color);triangle(lower[i]!,upper[j]!,upper[i]!,color);
  }
 };
 if(depth>.38){
  // On steep peaks a solid retaining wall would overwhelm the village.
  // Seat the platform on separate tapered stone piers instead.
  const top=ring(1);for(let i=1;i<top.length-1;i++)triangle(top[0]!,top[i]!,top[i+1]!,stone);
  for(const [px,py] of [[-hx*.72,-hy*.72],[hx*.72,-hy*.72],[hx*.72,hy*.72],[-hx*.72,hy*.72]]){
   const ground=(sample(px!,py!,1)-baseZ)/scale,low=Math.min(ground,-.025),high=.004;
   const pier=(z:number,r:number)=>Array.from({length:4},(_,i)=>new THREE.Vector3(px!+Math.cos(Math.PI/4+i*Math.PI/2)*r,py!+Math.sin(Math.PI/4+i*Math.PI/2)*r,z));
   const bottom=pier(low,.065),upper=pier(high,.042);
   for(let i=0;i<4;i++){const j=(i+1)%4;triangle(bottom[i]!,bottom[j]!,upper[j]!,stone);triangle(bottom[i]!,upper[j]!,upper[i]!,stone);}
  }
 }else{
 const courses=Math.min(10,Math.max(1,Math.ceil(depth/.095)));
 for(let course=0;course<courses;course++){
  const lo=course/courses,hi=(course+1)/courses;
  join(ring(lo),ring(hi-.065/courses),stone.clone().multiplyScalar(course%2?.94:1));
  join(ring(hi-.065/courses),ring(hi),mortar);
 }
 const top=ring(1);for(let i=1;i<top.length-1;i++)triangle(top[0]!,top[i]!,top[i+1]!,stone);
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.98,side:THREE.DoubleSide});
 const mesh=new THREE.Mesh(geometry,material);mesh.userData.ownedFoundation=true;mesh.receiveShadow=true;return mesh;
}
