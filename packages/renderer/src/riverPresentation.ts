import {riverCurve,channelWidth,riverWidthPhase,type RiverChannelProfile} from './riverChannel';
import {cachedRiverMouths} from './terrain/transitions/riverMouths';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {axialToWorld,riverControlPoints,seededRandom,type WorldGraph} from '@hexlands/world';

/** Shared centerline for river surfaces and water wildlife. Courses require two tiles. */
export function riverCourseCurve(world:WorldGraph,course:readonly string[]){
 const points=riverControlPoints(world,course).map(p=>new THREE.Vector3(p.x,p.y,0));
 return new THREE.CatmullRomCurve3(points);
}

/** A surface ribbon follows each authored river course. Terrain sampling keeps
 * the water visible over the same elevation used by the rest of the board. */
export function createRiverPresentation(world:WorldGraph,courses:readonly (readonly string[])[],
 height:(x:number,y:number,tileId:string)=>number,oceanShallowColor='#64c3c4',channelProfile:RiverChannelProfile='classic'){
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 group.name='Rivers of Catan';
 const bank=new THREE.MeshStandardMaterial({color:'#777e62',roughness:.92,side:THREE.DoubleSide,transparent:true,depthWrite:false});
 const water=new THREE.MeshStandardMaterial({color:'#4796a6',roughness:.23,metalness:.08,side:THREE.DoubleSide,transparent:true,depthWrite:false});
 const flowTime={value:0};
 const oceanShallow=new THREE.Color(oceanShallowColor);
 bank.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 bankUv; attribute float mouth; varying float bankMouth;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nbankUv=uv; bankMouth=mouth;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 bankUv; varying float bankMouth;')
   .replace('#include <color_fragment>',`#include <color_fragment>
    float grain=sin(bankUv.x*91.0+sin(bankUv.y*18.0))*sin(bankUv.x*37.0-bankUv.y*31.0);
    float wet=1.0-smoothstep(.20,.49,abs(bankUv.y-.5));
    diffuseColor.rgb*=.94+grain*.10-wet*.20;
    float edge=abs(bankUv.y-.5)*2.0;
    diffuseColor.a*=smoothstep(.55,.78,edge)*(1.0-smoothstep(.82,1.0,edge))*(1.0-bankMouth);
   `);
 };
 bank.customProgramCacheKey=()=> 'hexland-river-bank';
 water.onBeforeCompile=shader=>{
  shader.uniforms.riverTime=flowTime;shader.uniforms.oceanShallow={value:oceanShallow};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 riverUv; attribute float rapid; attribute float cascade; varying float riverRapid; varying float riverCascade; attribute float mouth; varying float riverMouth;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nriverUv=uv; riverRapid=rapid; riverCascade=cascade; riverMouth=mouth;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
   uniform float riverTime;
   uniform vec3 oceanShallow;
   varying float riverMouth;
   varying vec2 riverUv;
   varying float riverRapid;
   varying float riverCascade;
   float riverHash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
   }
   float riverNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.0-2.0*f);
    return mix(mix(riverHash(i),riverHash(i+vec2(1.,0.)),f.x),
     mix(riverHash(i+vec2(0.,1.)),riverHash(i+vec2(1.,1.)),f.x),f.y);
   }
  `).replace('#include <color_fragment>',`#include <color_fragment>
   float edge=abs(riverUv.y-.5)*2.0;
   float drift=riverUv.x-riverTime*.22;
   float broad=riverNoise(vec2(drift*7.0,riverUv.y*3.8));
   float fine=riverNoise(vec2(drift*27.0+broad*1.7,riverUv.y*11.0));
   float threads=riverNoise(vec2(drift*12.0,riverUv.y*24.0+broad*2.0));
   float shallows=smoothstep(.70,1.0,edge);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.30,.23),shallows*.32);
   diffuseColor.rgb*=.98+broad*.04;
   float foam=smoothstep(.40,.80,fine*.52+threads*.48);
   float rapidFoam=riverRapid*foam*(1.0-edge*.45);
   float cascadeFoam=riverCascade*(.23+.77*smoothstep(.34,.78,threads));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.91,.87),max(rapidFoam*.75,cascadeFoam));
   diffuseColor.rgb=mix(diffuseColor.rgb,oceanShallow*(.99+fine*.02),riverMouth);
   diffuseColor.a*=1.0-smoothstep(.62,.96,riverMouth);
  `);
 };
 water.customProgramCacheKey=()=> 'hexland-river-current-clean-v3';
 materials.push(bank,water);
 const bankSites:{x:number;y:number;z:number;angle:number;scale:number}[]=[];
 const rapids:{x:number;y:number;z:number;dx:number;dy:number;slope:number;phase:number;direction:number}[]=[];
 const plungePools:{x:number;y:number;z:number;angle:number;phase:number}[]=[];
 const leaves:{curve:THREE.CatmullRomCurve3;course:readonly string[];phase:number;direction:number}[]=[];
 for(const [courseIndex,course] of courses.entries()){
  if(course.length<2)continue;
  const {curve,mouth,mouthAtStart}=riverCurve(world,course,channelProfile==='natural');
  const widthPhase=riverWidthPhase(world.seed,courseIndex);
  const random=seededRandom((world.seed^course.join(',').split('').reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261))>>>0);
  const leafPhases:number[]=[];
  const bankCount=Math.ceil(curve.getLength()*2);
  const nearestTile=(x:number,y:number)=>course.reduce((best,id)=>{
   const a=world.tiles[best]!,b=world.tiles[id]!,pa=axialToWorld(a.q,a.r),pb=axialToWorld(b.q,b.r);
   return Math.hypot(pb.x-x,pb.y-y)<Math.hypot(pa.x-x,pa.y-y)?id:best;
  },course[0]!);
  for(let i=1;i<bankCount;i++){
   const t=(i+random()*.35)/bankCount,p=curve.getPoint(t),d=curve.getTangent(t);
   if(random()<.7){
    const side=random()<.5?-1:1,offset=.12+random()*.07,x=p.x-d.y*offset*side,y=p.y+d.x*offset*side;
    bankSites.push({x,y,z:height(x,y,nearestTile(x,y))+.025,angle:random()*Math.PI*2,scale:.7+random()*.5});
   }
   if(i%5===0)leafPhases.push(t);
  }
  const samples=course.length*18,curveLength=curve.getLength();
  const surfaceAt=(t:number)=>{
   const p=curve.getPoint(Math.max(0,Math.min(1,t))),id=nearestTile(p.x,p.y);
   return height(p.x,p.y,id);
  };
  const direction=surfaceAt(0)>=surfaceAt(1)?1:-1;
  for(const phase of leafPhases)leaves.push({curve,course,phase,direction});
  const strengths=Array.from({length:samples+1},(_,i)=>{
   const t=i/samples,lo=Math.max(0,t-.018),hi=Math.min(1,t+.018);
   const a=curve.getPoint(lo),b=curve.getPoint(hi);
   const slope=(surfaceAt(lo)-surfaceAt(hi))*direction/Math.max(.001,a.distanceTo(b));
   return THREE.MathUtils.smoothstep(slope,.065,.24);
  });
  // Only steep downhill portions of the existing river surface form cascades.
  // The terrain sample determines the effect, independently of tile borders.
  const sampledHeights=Array.from({length:samples+1},(_,i)=>surfaceAt(i/samples));
  const cascades=Array.from({length:samples+1},(_,i)=>{
   const lo=Math.max(0,(i-1)/samples),hi=Math.min(1,(i+1)/samples);
   const a=curve.getPoint(lo),b=curve.getPoint(hi);
   const drop=(sampledHeights[Math.max(0,i-1)]!-sampledHeights[Math.min(samples,i+1)]!)*direction;
   return THREE.MathUtils.smoothstep(drop/Math.max(.001,a.distanceTo(b)),.12,.42);
  });
  // Foam gathers where a steep reach meets gentler downstream water.
  for(let i=1;i<samples;i++){
   const upstream=i-direction;
   if(cascades[upstream]!<.2||cascades[i]!>=.2)continue;
   const t=i/samples,p=curve.getPoint(t),d=curve.getTangent(t);
   plungePools.push({x:p.x,y:p.y,z:surfaceAt(t)+.063,angle:Math.atan2(d.y,d.x),phase:random()*6.28});
  }
  for(let i=2;i<samples-2;i+=3){
   if(strengths[i]!>.25){
    const phase=i/samples,p=curve.getPoint(phase),d=curve.getTangent(phase),epsilon=.01;
    const slope=(surfaceAt(phase+epsilon)-surfaceAt(phase-epsilon))/Math.max(.001,curveLength*epsilon*2);
    rapids.push({x:p.x,y:p.y,z:surfaceAt(phase),dx:d.x,dy:d.y,slope,phase,direction});
   }
  }
  for(const [width,offset,material] of [[.115,.018,bank],[.08,.026,water]] as const){
   const vertices:number[]=[],indices:number[]=[],uvs:number[]=[],rapidValues:number[]=[],cascadeValues:number[]=[],mouthValues:number[]=[];
   for(let i=0;i<=samples;i++){
    const t=i/samples,p=curve.getPoint(t),d=curve.getTangent(t);
    const tileId=course.reduce((best,id)=>{
     const a=world.tiles[best]!,b=world.tiles[id]!,pa=axialToWorld(a.q,a.r),pb=axialToWorld(b.q,b.r);
     return Math.hypot(pb.x-p.x,pb.y-p.y)<Math.hypot(pa.x-p.x,pa.y-p.y)?id:best;
    },course[0]!);
    const alongMouth=mouth?(p.x-mouth.x)*mouth.dx+(p.y-mouth.y)*mouth.dy:-10;
    const mouthBlend=mouth?THREE.MathUtils.smoothstep(alongMouth,-.42,.48):0;
    const w=channelWidth(t,p,mouth,material===bank,channelProfile,widthPhase,mouthAtStart);
    for(const sign of [-1,1]){
     const x=p.x-sign*d.y*w,y=p.y+sign*d.x*w;
     const z=THREE.MathUtils.lerp(height(x,y,tileId)+offset,-.17, mouth?THREE.MathUtils.smoothstep(alongMouth,.02,.35):0);
     vertices.push(x,y,z);mouthValues.push(mouthBlend);
     uvs.push((direction>0?t:1-t)*course.length,sign<0?0:1);rapidValues.push(strengths[i]!);cascadeValues.push(cascades[i]!);
    }
    if(i<samples){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
   }
   const geometry=new THREE.BufferGeometry();geometry.setIndex(indices);geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setAttribute('mouth',new THREE.Float32BufferAttribute(mouthValues,1));geometry.setAttribute('rapid',new THREE.Float32BufferAttribute(rapidValues,1));geometry.setAttribute('cascade',new THREE.Float32BufferAttribute(cascadeValues,1));geometry.computeVertexNormals();
   geometries.push(geometry);const mesh=new THREE.Mesh(geometry,material);mesh.receiveShadow=true;mesh.renderOrder=material===water?3:2;group.add(mesh);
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
 // A low, embedded gravel cluster breaks up the bank's continuous edge.
 paint(new THREE.IcosahedronGeometry(1,0).scale(.048,.036,.026).translate(0,0,.014),'#938b73');
 paint(new THREE.IcosahedronGeometry(1,0).scale(.025,.018,.014).rotateZ(.7).translate(.052,.022,.006),'#aba18a');
 paint(new THREE.IcosahedronGeometry(1,0).scale(.018,.026,.012).rotateZ(-.4).translate(-.042,-.024,.006),'#796f59');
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
 // Small, elongated foam flecks travel downstream only on sufficiently steep
 // sections of the existing surface. They share one instanced draw.
 const foamGeometry=new THREE.CircleGeometry(1,7);
 const foamMaterial=new THREE.MeshBasicMaterial({color:'#e1f3ed',transparent:true,opacity:.83,depthWrite:false,side:THREE.DoubleSide});
 geometries.push(foamGeometry);materials.push(foamMaterial);
 const foam=new THREE.InstancedMesh(foamGeometry,foamMaterial,rapids.length*4);
 foam.frustumCulled=false;foam.raycast=()=>{};group.add(foam);
 const poolFoam=new THREE.InstancedMesh(foamGeometry,foamMaterial,plungePools.length*3);
 poolFoam.frustumCulled=false;poolFoam.raycast=()=>{};group.add(poolFoam);
 const update=(time:number,motion=true)=>{
  if(!motion)time=0;
  flowTime.value=time;foam.visible=motion;
  rapids.forEach(({x,y,z,dx,dy,slope,phase,direction},i)=>{
   for(let j=0;j<4;j++){
    const cycle=(time*.23+phase*7+j*.25)%1;
    const travel=direction*(cycle-.5)*.035,side=(j-1.5)*.032;
    dummy.position.set(x+dx*travel-dy*side,y+dy*travel+dx*side,z+slope*travel+.055);
    dummy.rotation.set(0,0,Math.atan2(dy,dx));
    const fade=Math.sin(cycle*Math.PI);
    dummy.scale.set(.055*fade,.012*fade,1);dummy.updateMatrix();foam.setMatrixAt(i*4+j,dummy.matrix);
   }
  });
  foam.instanceMatrix.needsUpdate=true;
  poolFoam.visible=motion;
  plungePools.forEach(({x,y,z,angle,phase},i)=>{
   for(let j=0;j<3;j++){
    const cycle=(time*.25+phase+j/3)%1,side=(j-1)*.047;
    dummy.position.set(x-Math.sin(angle)*side,y+Math.cos(angle)*side,z);
    dummy.rotation.set(0,0,angle+Math.PI/2);
    const fade=Math.sin(cycle*Math.PI);
    dummy.scale.set(.038*fade,.018*fade,1);dummy.updateMatrix();poolFoam.setMatrixAt(i*3+j,dummy.matrix);
   }
  });
  poolFoam.instanceMatrix.needsUpdate=true;

  leaves.forEach(({curve,course,phase,direction},i)=>{
   const t=Math.min(.98,Math.max(.02,((phase+time*.008*direction)%1+1)%1)),p=curve.getPoint(t),tileId=course[Math.min(course.length-1,Math.floor(t*course.length))]!;
   dummy.position.set(p.x,p.y,height(p.x,p.y,tileId)+.06);dummy.rotation.set(0,0,time*.12+i);dummy.scale.setScalar(1);dummy.updateMatrix();floatingLeaves.setMatrixAt(i,dummy.matrix);
  });floatingLeaves.instanceMatrix.needsUpdate=true;
 };
 update(0);
 return {group,geometries,materials,update,disposeInstances(){plants.dispose();floatingLeaves.dispose();foam.dispose();poolFoam.dispose();}};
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
