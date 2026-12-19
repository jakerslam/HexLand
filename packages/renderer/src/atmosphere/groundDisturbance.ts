import * as THREE from 'three';
import {logicalTerrainAt,type WorldGraph} from '@hexlands/world';

type Particle={kind:'leaf'|'sand';x:number;y:number;z:number;vx:number;vy:number;phase:number;start:number;life:number};

/** Pooled, short-lived ground responses to a pointer. Terrain and fog are read only. */
export function createGroundDisturbance(scene:THREE.Scene,world:WorldGraph,height:(x:number,y:number,tile:string)=>number){
 const capacity=48;
 const leafGeometry=new THREE.BufferGeometry();
 leafGeometry.setAttribute('position',new THREE.Float32BufferAttribute([
  -.025,0,0, 0,-.012,0, 0,0,.004,
  0,-.012,0, .026,0,0, 0,0,.004,
  .026,0,0, 0,.012,0, 0,0,.004,
  0,.012,0, -.025,0,0, 0,0,.004
 ],3));leafGeometry.computeVertexNormals();
 const sandGeometry=new THREE.IcosahedronGeometry(1,0).scale(.009,.009,.009);
 const leafMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',side:THREE.DoubleSide,roughness:1});
 const sandMaterial=new THREE.MeshBasicMaterial({color:'#c6a36c'});
 const leaf=new THREE.InstancedMesh(leafGeometry,leafMaterial,capacity),sand=new THREE.InstancedMesh(sandGeometry,sandMaterial,capacity);
 for(const mesh of [leaf,sand]){mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.raycast=()=>{};scene.add(mesh);}
 const particles:Particle[]=[],dummy=new THREE.Object3D(),color=new THREE.Color();
 let lastTime=-Infinity,lastX=Infinity,lastY=Infinity,sequence=0;
 const emit=(x:number,y:number,dx:number,dy:number,time:number,hidden:ReadonlySet<string>,enabled=true)=>{
  if(!enabled||time-lastTime<.08||Math.hypot(x-lastX,y-lastY)<.045)return;
  const tile=logicalTerrainAt(world,x,y);
  if(!tile||hidden.has(tile.id)||tile.goldField||!['forest','desert'].includes(tile.terrainId))return;
  lastTime=time;lastX=x;lastY=y;
  const kind=tile.terrainId==='forest'?'leaf':'sand',z=height(x,y,tile.id);
  const length=Math.hypot(dx,dy)||1;
  for(let i=0;i<3;i++){
   const phase=(++sequence*2.399963+world.seed)% (Math.PI*2);
   if(particles.length>=capacity)particles.shift();
   particles.push({kind,x:x+Math.cos(phase)*.035,y:y+Math.sin(phase)*.035,z,
    vx:dx/length*.11+Math.cos(phase)*.055,vy:dy/length*.11+Math.sin(phase)*.055,
    phase,start:time,life:kind==='leaf'?1.15:.62});
  }
 };
 const update=(time:number,wind:number,windStrength:number,enabled:boolean)=>{
  if(!enabled){particles.length=0;leaf.visible=sand.visible=false;leaf.count=sand.count=0;return;}
  let li=0,si=0;
  for(let i=particles.length-1;i>=0;i--){
   const p=particles[i]!,age=time-p.start,t=Math.max(0,age/p.life);
   if(t>=1){particles.splice(i,1);continue;}
   const fade=Math.sin(Math.PI*Math.min(1,t))**.55;
   const mesh=p.kind==='leaf'?leaf:sand,index=p.kind==='leaf'?li++:si++;
   dummy.position.set(p.x+p.vx*age+Math.cos(wind)*age*windStrength*.045,p.y+p.vy*age+Math.sin(wind)*age*windStrength*.045,
    p.z+.025+Math.sin(t*Math.PI)*(p.kind==='leaf'?.10:.055));
   dummy.rotation.set(p.phase+age*4,age*3,p.phase+age*2);
   dummy.scale.setScalar(fade);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
   if(p.kind==='leaf'){color.set(Math.sin(p.phase)>0?'#9a8745':'#768447');mesh.setColorAt(index,color);}
  }
  leaf.count=li;sand.count=si;leaf.visible=li>0;sand.visible=si>0;
  for(const mesh of [leaf,sand]){if(mesh.count)mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
 };
 return {emit,update,dispose(){particles.length=0;for(const mesh of [leaf,sand]){mesh.removeFromParent();mesh.dispose();}leafGeometry.dispose();sandGeometry.dispose();leafMaterial.dispose();sandMaterial.dispose();}};
}
