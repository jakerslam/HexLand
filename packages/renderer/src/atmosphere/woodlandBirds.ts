import {wildlifeTerrainAllows} from './wildlifeHabitats';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {axialToWorld,logicalTerrainAt,sampleTerrainHeight,seededRandom,type WorldGraph} from '@hexlands/world';
import type {WildlifeStimulus} from './wildlifeReaction';

/** Small birds alternate between a ground perch and a short, local flight. */
export function createWoodlandBirds(world:WorldGraph,hidden:ReadonlySet<string>){
 const parts:THREE.BufferGeometry[]=[];
 const add=(geometry:THREE.BufferGeometry,color:string,wing=0)=>{
  if(geometry.index){const copy=geometry.toNonIndexed();geometry.dispose();geometry=copy;}
  geometry.deleteAttribute('uv');
  const count=geometry.getAttribute('position').count,c=new THREE.Color(color),colors=new Float32Array(count*3);
  for(let i=0;i<count;i++)c.toArray(colors,i*3);
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geometry.setAttribute('wing',new THREE.BufferAttribute(new Float32Array(count).fill(wing),1));parts.push(geometry);
 };
 const oval=(x:number,y:number,z:number,a:number,b:number,c:number,color:string)=>
  add(new THREE.SphereGeometry(1,9,6).scale(a,b,c).translate(x,y,z),color);
 oval(0,0,0,.032,.018,.021,'#877354');
 oval(.024,0,.012,.018,.016,.016,'#a18a62');
 add(new THREE.ConeGeometry(.007,.017,5).rotateZ(-Math.PI/2).translate(.043,0,.009),'#c6a45b');
 add(new THREE.ConeGeometry(.016,.043,4).rotateZ(Math.PI/2).scale(1,1,.4).translate(-.037,0,.003),'#665a43');
 for(const side of [-1,1]){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([
   .014,0,.006, .018,side*.039,.009, -.015,side*.062,.002,
   .014,0,.006, -.015,side*.062,.002, -.028,side*.021,.001
  ],3));g.computeVertexNormals();add(g,'#78694e',side);
 }
 const geometry=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());
 const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1});
 const clock={value:0};
 material.onBeforeCompile=shader=>{
  shader.uniforms.birdTime=clock;
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
   attribute float wing; attribute vec2 birdMotion; uniform float birdTime;`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    if(abs(wing)>.5){
     float a=wing*(.12+birdMotion.y*.82*sin(birdTime*15.0+birdMotion.x));
     float c=cos(a),s=sin(a);
     transformed.y=position.y*c-position.z*s;
     transformed.z=position.y*s+position.z*c;
    }`);
 };
 material.customProgramCacheKey=()=> 'hexland-local-birds-v1';
 const birds:{x:number;y:number;tile:string;phase:number;angle:number;heading:number;alert:number}[]=[];
 for(const tile of Object.values(world.tiles)){
  if(!wildlifeTerrainAllows('woodlandBird',tile))continue;
  const random=seededRandom((world.seed^Math.imul(tile.q+17,73856093)^Math.imul(tile.r+63,19349663))>>>0);
  if(random()>.28)continue;
  const center=axialToWorld(tile.q,tile.r),angle=random()*Math.PI*2;
  for(let i=0;i<2;i++){
   birds.push({x:center.x+Math.cos(angle)*.18+i*.10,y:center.y+Math.sin(angle)*.18,tile:tile.id,phase:random()*18,angle,heading:angle,alert:0});
   if(birds.length>=24)break;
  }
  if(birds.length>=24)break;
 }
 const motion=new THREE.InstancedBufferAttribute(new Float32Array(birds.length*2),2);
 geometry.setAttribute('birdMotion',motion);
 const mesh=new THREE.InstancedMesh(geometry,material,birds.length),dummy=new THREE.Object3D();
 mesh.name='Woodland birds';mesh.frustumCulled=false;mesh.raycast=()=>{};
 let concealed=hidden,last=-Infinity;
 const update=(time:number,daylight:number,animate:boolean,density=1,stimulus?:WildlifeStimulus)=>{
  // Keep pairs together as quality changes. The stable prefix avoids respawning birds.
  mesh.count=Math.floor(birds.length/2*THREE.MathUtils.clamp(density,0,1))*2;
  mesh.visible=daylight>.3&&mesh.count>0;if(!mesh.visible)return;
  const t=animate?time:0;if(t>=last&&t-last<1/15)return;
  const dt=Number.isFinite(last)?Math.min(.2,Math.max(0,t-last)):.07;last=t;clock.value=t;
  birds.forEach((bird,i)=>{
   const dx=bird.x-(stimulus?.x??Infinity),dy=bird.y-(stimulus?.y??Infinity),distance=Math.hypot(dx,dy);
   const response=animate&&stimulus?(1-THREE.MathUtils.smoothstep(distance,0,.6))*THREE.MathUtils.clamp(stimulus.strength,0,1):0;
   bird.alert=animate?(response>bird.alert?Math.min(response,bird.alert+dt*3):Math.max(response,bird.alert*Math.exp(-dt*1.8))):0;
   const cycle=(t+bird.phase)%18,flight=animate?Math.max(bird.alert,THREE.MathUtils.smoothstep(cycle,3,4.5)*(1-THREE.MathUtils.smoothstep(cycle,10,11.5))):0;
   const angle=bird.angle+cycle*.65;
   let x=bird.x+Math.cos(angle)*.27*flight,y=bird.y+Math.sin(angle)*.27*flight;
   if(bird.alert>.01&&distance>.001&&Number.isFinite(distance)){
    x=bird.x+dx/distance*.22*bird.alert;y=bird.y+dy/distance*.22*bird.alert;
   }
   if(logicalTerrainAt(world,x,y)?.id!==bird.tile){x=bird.x;y=bird.y;}
   const targetHeading=bird.alert>.08&&Number.isFinite(distance)&&distance>.001?Math.atan2(dy,dx):flight?angle+Math.PI/2:bird.angle;
   const turn=Math.atan2(Math.sin(targetHeading-bird.heading),Math.cos(targetHeading-bird.heading));
   bird.heading+=turn*(1-Math.exp(-dt*6));
   dummy.position.set(x,y,sampleTerrainHeight(world,x,y)+.035+flight*(.35+Math.sin(cycle*2)*.06));
   dummy.rotation.set(0,0,bird.heading);dummy.scale.setScalar(concealed.has(bird.tile)?0:1);
   dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);motion.setXY(i,bird.phase,flight);
  });
  mesh.instanceMatrix.needsUpdate=true;motion.needsUpdate=true;
 };
 return{mesh,update,setHidden(next:ReadonlySet<string>){concealed=next;last=-Infinity;},dispose(){mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();}};
}
