import {wildlifeTerrainAllows} from './wildlifeHabitats';
import * as THREE from 'three';
import {wildlifeReaction,type WildlifeStimulus} from './wildlifeReaction';
import {logicalTerrainAt} from '@hexlands/world';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {axialToWorld,sampleTerrainHeight,seededRandom,type WorldGraph} from '@hexlands/world';

/** A small, deterministic rabbit population in grassy woodland clearings. */
export function createMeadowWildlife(world:WorldGraph,hidden:ReadonlySet<string>){
 const parts:THREE.BufferGeometry[]=[];
 const oval=(x:number,y:number,z:number,a:number,b:number,c:number,color:string,tilt=0)=>{
  const geometry=new THREE.SphereGeometry(1,8,6).toNonIndexed();
  geometry.scale(a,b,c);geometry.rotateY(tilt);geometry.translate(x,y,z);
  const tint=new THREE.Color(color),count=geometry.getAttribute('position').count,data=new Float32Array(count*3);
  for(let i=0;i<count;i++){data[i*3]=tint.r;data[i*3+1]=tint.g;data[i*3+2]=tint.b;}
  geometry.setAttribute('color',new THREE.BufferAttribute(data,3));parts.push(geometry);
 };
 oval(0,0,.057,.078,.043,.046,'#937958');
 oval(.059,0,.078,.044,.036,.036,'#a58b69');
 oval(-.071,0,.071,.022,.022,.022,'#d1c1a0');
 for(const side of [-1,1]){
  oval(.047,side*.017,.125,.012,.013,.047,'#a58b69',-.25);
  oval(.052,side*.017,.135,.006,.008,.029,'#c19a84',-.25);
  oval(.086,side*.025,.087,.008,.006,.008,'#30271f');
  oval(-.035,side*.028,.025,.037,.018,.017,'#806a50');
  oval(.052,side*.023,.022,.026,.014,.012,'#947b5b');
 }
 const geometry=mergeGeometries(parts)!;
 for(const part of parts)part.dispose();
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
 const rabbits:{x:number;y:number;phase:number;tile:string}[]=[];
 for(const tile of Object.values(world.tiles)){
  if(!wildlifeTerrainAllows('rabbit',tile))continue;
  const random=seededRandom((world.seed^Math.imul(tile.q+91,73856093)^Math.imul(tile.r+31,19349663))>>>0);
  if(random()>.25)continue;
  const center=axialToWorld(tile.q,tile.r);
  for(let i=0;i<2;i++){
   const angle=random()*Math.PI*2,r=.18+random()*.27;
   rabbits.push({x:center.x+Math.cos(angle)*r,y:center.y+Math.sin(angle)*r,phase:random()*Math.PI*2,tile:tile.id});
  }
 }
 const mesh=new THREE.InstancedMesh(geometry,material,rabbits.length),dummy=new THREE.Object3D();
 mesh.name='Meadow rabbits';mesh.frustumCulled=false;mesh.raycast=()=>{};
 let concealed=hidden,last=-Infinity;
 const update=(time:number,motion:boolean,stimulus?:WildlifeStimulus)=>{
  const t=motion?time:0;if(t>=last&&t-last<1/15)return;last=t;
  rabbits.forEach((rabbit,i)=>{
   const {phase}=rabbit,cycle=(t*.35+phase)% (Math.PI*2);
   const move=Math.max(0,Math.sin(cycle))**3,heading=phase+Math.sin(t*.35+phase)*.45;
   let x=rabbit.x+Math.cos(heading)*move*.13,y=rabbit.y+Math.sin(heading)*move*.13;
   const reaction=wildlifeReaction(x,y,phase,motion?stimulus:undefined);
   if(logicalTerrainAt(world,x+reaction.x,y+reaction.y)?.id===rabbit.tile){x+=reaction.x;y+=reaction.y;}
   const alert=Math.min(1,Math.hypot(reaction.x,reaction.y)/.10);
   const turn=Math.atan2(Math.sin(reaction.heading-heading),Math.cos(reaction.heading-heading));
   dummy.position.set(x,y,sampleTerrainHeight(world,x,y)+Math.abs(Math.sin(t*9+phase))*Math.max(move,alert)*.025+.006);
   dummy.rotation.set(0,0,heading+turn*alert);dummy.scale.setScalar(concealed.has(rabbit.tile)?0:1);
   dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate=true;
 };
 return {mesh,update,setHidden(next:ReadonlySet<string>){concealed=next;last=-Infinity;},dispose(){mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();}};
}
