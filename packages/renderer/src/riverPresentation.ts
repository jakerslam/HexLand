import * as THREE from 'three';
import {axialToWorld,type WorldGraph} from '@hexlands/world';

/** A surface ribbon follows each authored river course. Terrain sampling keeps
 * the water visible over the same elevation used by the rest of the board. */
export function createRiverPresentation(world:WorldGraph,courses:readonly (readonly string[])[],
 height:(x:number,y:number,tileId:string)=>number){
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 group.name='Rivers of Catan';
 const bank=new THREE.MeshStandardMaterial({color:'#87b9ae',roughness:.84,side:THREE.DoubleSide});
 const water=new THREE.MeshStandardMaterial({color:'#398eaa',roughness:.29,metalness:.08,side:THREE.DoubleSide});
 const flowTime={value:0};
 water.onBeforeCompile=shader=>{
  shader.uniforms.riverTime=flowTime;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 riverUv;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nriverUv=uv;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float riverTime; varying vec2 riverUv;')
   .replace('#include <color_fragment>',`#include <color_fragment>
    float ripple=sin(riverUv.x*32.0-riverTime*2.0+sin(riverUv.y*8.0));
    float glimmer=smoothstep(.83,1.0,ripple)*sin(riverUv.y*3.14159);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.49,.76,.77),glimmer*.32);
   `);
 };
 water.customProgramCacheKey=()=> 'hexland-river-current';
 materials.push(bank,water);
 for(const course of courses){
  const points=course.map(id=>{const t=world.tiles[id]!;const p=axialToWorld(t.q,t.r);return new THREE.Vector3(p.x,p.y,0);});
  const last=points.at(-1)!,previous=points.at(-2)!,out=last.clone().sub(previous).normalize();
  const meander:THREE.Vector3[]=[points[0]!];
  for(let i=1;i<points.length;i++){
   const a=points[i-1]!,b=points[i]!,direction=b.clone().sub(a).normalize();
   const middle=a.clone().lerp(b,.5),bend=(i%2?1:-1)*.23;
   middle.x-=direction.y*bend;middle.y+=direction.x*bend;meander.push(middle,b);
  }
  meander.push(last.clone().addScaledVector(out,.9));
  const curve=new THREE.CatmullRomCurve3(meander);
  const samples=course.length*18;
  for(const [width,offset,material] of [[.24,.032,bank],[.17,.047,water]] as const){
   const vertices:number[]=[],indices:number[]=[],uvs:number[]=[];
   for(let i=0;i<=samples;i++){
    const t=i/samples,p=curve.getPoint(t),d=curve.getTangent(t);
    const tileId=course.reduce((best,id)=>{
     const a=world.tiles[best]!,b=world.tiles[id]!,pa=axialToWorld(a.q,a.r),pb=axialToWorld(b.q,b.r);
     return Math.hypot(pb.x-p.x,pb.y-p.y)<Math.hypot(pa.x-p.x,pa.y-p.y)?id:best;
    },course[0]!);
    const w=width*(.88+.12*Math.sin(t*17))*Math.min(1,.06+t*10)*Math.min(1,.18+(1-t)*18);
    for(const sign of [-1,1]){
     const x=p.x-sign*d.y*w,y=p.y+sign*d.x*w;
     vertices.push(x,y,height(x,y,tileId)+offset);
     uvs.push(t*course.length,sign<0?0:1);
    }
    if(i<samples){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
   }
   const geometry=new THREE.BufferGeometry();geometry.setIndex(indices);geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();
   geometries.push(geometry);const mesh=new THREE.Mesh(geometry,material);mesh.receiveShadow=true;group.add(mesh);
  }
 }
 return {group,geometries,materials,update(time:number){flowTime.value=time;}};
}

export function createBridgePresentation(world:WorldGraph,connectionId:string,
 height:(t:number)=>number,color:string,dockModel?:THREE.Group|null){
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 const edge=world.connections[connectionId]!,a=world.nodes[edge.fromNodeId]!,b=world.nodes[edge.toNodeId]!;
 const stone=new THREE.MeshStandardMaterial({color:'#9e927b',roughness:.88}),trim=new THREE.MeshStandardMaterial({color,roughness:.78});
 materials.push(stone,trim);
 const length=Math.hypot(b.x-a.x,b.y-a.y),angle=Math.atan2(b.y-a.y,b.x-a.x);
 // Reuse the licensed dock's timber deck while keeping bridge supports and
 // ownership trim specific to the crossing. Clone resources for per-piece disposal.
 if(dockModel){
  const rotated=new THREE.Group(),model=dockModel.clone(true);
  model.rotation.x=Math.PI/2;rotated.add(model);rotated.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(rotated),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  if(size.x>0&&size.y>0&&size.z>0){
   model.traverse(object=>{if(!(object instanceof THREE.Mesh))return;
    object.geometry=object.geometry.clone();geometries.push(object.geometry);
    const copies=(Array.isArray(object.material)?object.material:[object.material]).map(source=>{const copy=source.clone();materials.push(copy);return copy;});
    object.material=Array.isArray(object.material)?copies:copies[0]!;
   });
   const fitted=new THREE.Group();fitted.scale.set(.22/size.x,length/size.y,.13/size.z);
   rotated.position.set(-center.x,-center.y,-bounds.min.z);fitted.add(rotated);
   fitted.rotation.z=angle-Math.PI/2;fitted.position.set((a.x+b.x)/2,(a.y+b.y)/2,height(.5)+.08);
   group.add(fitted);
   for(const t of [.16,.84]){
    const geometry=new THREE.BoxGeometry(.25,.07,.18);geometries.push(geometry);
    const support=new THREE.Mesh(geometry,stone);support.rotation.z=angle;
    support.position.set(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,height(t)+.025);support.castShadow=true;group.add(support);
   }
   const bandGeometry=new THREE.BoxGeometry(.035,.23,.035);geometries.push(bandGeometry);
   const band=new THREE.Mesh(bandGeometry,trim);band.rotation.z=angle;band.position.set((a.x+b.x)/2,(a.y+b.y)/2,height(.5)+.21);group.add(band);
   return {group,geometries,materials};
  }
 }
 for(let i=0;i<9;i++){
  const t=(i+.5)/9,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=height(t)+.04+Math.sin(t*Math.PI)*.16;
  const geometry=new THREE.BoxGeometry(length/9*.98,.22,.09);geometries.push(geometry);
  const mesh=new THREE.Mesh(geometry,i===4?trim:stone);mesh.position.set(x,y,z);mesh.rotation.z=angle;mesh.castShadow=true;group.add(mesh);
 }
 return {group,geometries,materials};
}
