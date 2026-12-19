import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {axialToWorld,seededRandom,type WorldGraph} from '@hexlands/world';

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
 const bankSites:{x:number;y:number;z:number;angle:number;scale:number}[]=[];
 const leaves:{curve:THREE.CatmullRomCurve3;course:readonly string[];phase:number}[]=[];
 for(const course of courses){
  if(course.length<2)continue;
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
  const random=seededRandom((world.seed^course.join(',').split('').reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261))>>>0);
  const bankCount=Math.ceil(curve.getLength()*2);
  const nearestTile=(x:number,y:number)=>course.reduce((best,id)=>{
   const a=world.tiles[best]!,b=world.tiles[id]!,pa=axialToWorld(a.q,a.r),pb=axialToWorld(b.q,b.r);
   return Math.hypot(pb.x-x,pb.y-y)<Math.hypot(pa.x-x,pa.y-y)?id:best;
  },course[0]!);
  for(let i=1;i<bankCount;i++){
   const t=(i+random()*.35)/bankCount,p=curve.getPoint(t),d=curve.getTangent(t);
   if(random()<.7){
    const side=random()<.5?-1:1,offset=.22+random()*.12,x=p.x-d.y*offset*side,y=p.y+d.x*offset*side;
    bankSites.push({x,y,z:height(x,y,nearestTile(x,y))+.025,angle:random()*Math.PI*2,scale:.7+random()*.5});
   }
   if(i%5===0)leaves.push({curve,course,phase:t});
  }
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
 // One instanced bank mesh provides small stones and reed clumps.
 const parts:THREE.BufferGeometry[]=[];
 const paint=(g:THREE.BufferGeometry,color:string)=>{
  if(g.index){const next=g.toNonIndexed();g.dispose();g=next;}
  g.deleteAttribute('uv');const c=new THREE.Color(color),n=g.getAttribute('position').count,values=new Float32Array(n*3);
  for(let i=0;i<n;i++){values[i*3]=c.r;values[i*3+1]=c.g;values[i*3+2]=c.b;}
  g.setAttribute('color',new THREE.BufferAttribute(values,3));parts.push(g);
 };
 paint(new THREE.IcosahedronGeometry(1,0).scale(.048,.036,.026).translate(0,0,.014),'#938b73');
 for(let i=0;i<4;i++){
  const a=i*2.4,x=Math.cos(a)*.026,y=Math.sin(a)*.026;
  paint(new THREE.ConeGeometry(.008,.12,4).rotateZ(Math.cos(a)*.22).rotateX(Math.PI/2).translate(x,y,.059),'#80924e');
 }
 const bankGeometry=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());geometries.push(bankGeometry);
 const bankDetail=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});materials.push(bankDetail);
 const plants=new THREE.InstancedMesh(bankGeometry,bankDetail,bankSites.length),dummy=new THREE.Object3D();
 bankSites.forEach((site,i)=>{dummy.position.set(site.x,site.y,site.z);dummy.rotation.set(0,0,site.angle);dummy.scale.setScalar(site.scale);dummy.updateMatrix();plants.setMatrixAt(i,dummy.matrix);});
 plants.receiveShadow=true;plants.raycast=()=>{};group.add(plants);
 const leafGeometry=new THREE.CircleGeometry(1,7).scale(.036,.016,1),leafMaterial=new THREE.MeshStandardMaterial({color:'#8b9951',side:THREE.DoubleSide,roughness:.8});
 geometries.push(leafGeometry);materials.push(leafMaterial);
 const floatingLeaves=new THREE.InstancedMesh(leafGeometry,leafMaterial,leaves.length);floatingLeaves.frustumCulled=false;floatingLeaves.raycast=()=>{};group.add(floatingLeaves);
 const update=(time:number)=>{
  flowTime.value=time;
  leaves.forEach(({curve,course,phase},i)=>{
   const t=Math.min(.98,Math.max(.02,(phase+time*.008)%1)),p=curve.getPoint(t),tileId=course[Math.min(course.length-1,Math.floor(t*course.length))]!;
   dummy.position.set(p.x,p.y,height(p.x,p.y,tileId)+.06);dummy.rotation.set(0,0,time*.12+i);dummy.scale.setScalar(1);dummy.updateMatrix();floatingLeaves.setMatrixAt(i,dummy.matrix);
  });floatingLeaves.instanceMatrix.needsUpdate=true;
 };
 update(0);
 return {group,geometries,materials,update,disposeInstances(){plants.dispose();floatingLeaves.dispose();}};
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
