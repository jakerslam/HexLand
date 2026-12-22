import {wildlifeTerrainAllows} from './wildlifeHabitats';
import * as THREE from 'three';
import {axialToWorld,sampleTerrainHeight,seededRandom,type WorldGraph} from '@hexlands/world';

/** Small daytime butterflies near meadows and fields, batched into one draw. */
export function createButterflies(world:WorldGraph,hidden:ReadonlySet<string>){
 const vertices:number[]=[],colors:number[]=[];
 const wing=(side:number)=>{
  const points=[[0,0,0],[side*.035,.022,.022],[side*.048,-.004,.018],
   [0,0,0],[side*.048,-.004,.018],[side*.019,-.028,.008]];
  for(const [i,p] of points.entries()){
   vertices.push(...p);const color=new THREE.Color(i%3===1?'#f8d486':'#bc773e');
   colors.push(color.r,color.g,color.b);
  }
 };
 wing(-1);wing(1);
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();
 const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1});
 const insects:{x:number;y:number;z:number;phase:number;tileId:string}[]=[];
 for(const tile of Object.values(world.tiles)){
  if(!wildlifeTerrainAllows('butterfly',tile))continue;
  const random=seededRandom((world.seed^Math.imul(tile.q+23,73856093)^Math.imul(tile.r+47,19349663))>>>0);
  if(random()>.45)continue;
  const center=axialToWorld(tile.q,tile.r);
  for(let i=0;i<3;i++){
   const x=center.x+(random()-.5)*.7,y=center.y+(random()-.5)*.7;
   insects.push({x,y,z:sampleTerrainHeight(world,x,y)+.18,phase:random()*Math.PI*2,tileId:tile.id});
  }
 }
 const mesh=new THREE.InstancedMesh(geometry,material,insects.length),dummy=new THREE.Object3D();
 mesh.name='Meadow butterflies';mesh.frustumCulled=false;mesh.raycast=()=>{};
 let concealed=hidden,lastUpdate=-Infinity;
 const setHidden=(next:ReadonlySet<string>)=>{concealed=next;lastUpdate=-Infinity;};
 const update=(time:number,daylight:number,motion:boolean)=>{
  mesh.visible=daylight>.3&&insects.length>0;
  if(!mesh.visible)return;
  const t=motion?time:0;
  if(t>=lastUpdate&&t-lastUpdate<1/20)return;
  lastUpdate=t;
  insects.forEach((insect,index)=>{
   const {x,y,z,phase}=insect;
   if(concealed.has(insect.tileId))dummy.scale.setScalar(0);
   else dummy.scale.set(1,1,.65+Math.abs(Math.sin(t*10+phase))*.7);
   dummy.position.set(x+Math.sin(t*.9+phase)*.14,y+Math.cos(t*.72+phase)*.12,z+Math.sin(t*2+phase)*.045);
   dummy.rotation.z=phase+t*.35;dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate=true;
 };
 return {mesh,setHidden,update,dispose(){mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();}};
}
