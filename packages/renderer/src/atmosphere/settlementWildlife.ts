import * as THREE from 'three';
import {wildlifeReaction,type WildlifeStimulus} from './wildlifeReaction';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {axialToWorld,seededRandom,sampleTerrainHeight,logicalTerrainAt,type WorldGraph,type GraphicsPreset} from '@hexlands/world';
import type {Structure,Road} from '@hexlands/engine';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from '../terrain/buildingFootprint';
import {terrainSurfaceHeight} from '../terrain/terrainPlacement';
import {distanceToSegment} from '../roadGeometry';
import {findDeerCorridor,sampleDeerCorridor,wildlifeTerrainAllows,type DeerCorridor} from './wildlifeHabitats';

import {createDeer,loadDeer} from './deerModels';

type Animal='deer'|'hen';
type Habitat={kind:Animal;x:number;y:number;tile:string;phase:number;corridor?:DeerCorridor};

function animalGeometry(kind:Animal){
 const parts:THREE.BufferGeometry[]=[];
 // Joint codes distinguish alternating legs from the neck pivot.
 let joint:[number,number,number,number]=[0,0,0,0];
 const add=(g:THREE.BufferGeometry,color:string)=>{
  if(g.index){const copy=g.toNonIndexed();g.dispose();g=copy;}
  g.deleteAttribute('uv');const c=new THREE.Color(color),n=g.getAttribute('position').count,colors=new Float32Array(n*3);
  for(let i=0;i<n;i++){colors[3*i]=c.r;colors[3*i+1]=c.g;colors[3*i+2]=c.b;}
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const joints=new Float32Array(n*4);
  for(let i=0;i<n;i++)joints.set(joint,i*4);
  g.setAttribute('joint',new THREE.BufferAttribute(joints,4));parts.push(g);
 };
 const oval=(x:number,y:number,z:number,a:number,b:number,c:number,color:string)=>{
  const g=new THREE.SphereGeometry(1,12,8).scale(a,b,c).translate(x,y,z);add(g,color);
 };
 const limb=(a:number[],b:number[],r:number,s:number,color:string)=>{
  const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),dir=to.clone().sub(from);
  const g=new THREE.CylinderGeometry(s,r,dir.length(),5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()));
  const mid=from.add(to).multiplyScalar(.5);g.translate(mid.x,mid.y,mid.z);add(g,color);
 };
 if(kind==='deer'){
  // A continuous tapered torso keeps the shoulder and haunch silhouettes soft.
  const torso=new THREE.SphereGeometry(1,16,10);
  const vertices=torso.getAttribute('position');
  for(let i=0;i<vertices.count;i++){
   const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
   const fullness=1+.18*Math.cos((x+.55)*Math.PI*1.6);
   vertices.setXYZ(i,x*.092,y*.036*fullness,z*.043*fullness+.105-x*.004);
  }
  torso.computeVertexNormals();add(torso,'#a27847');
  oval(-.079,0,.12,.023,.018,.016,'#d0b78d');
  for(const side of [-1,1]){
   for(const [x,z] of [[-.050,.126],[-.025,.132],[.002,.131],[.027,.126],[-.034,.113],[-.006,.115]]){
    const nx=x!/.092,fullness=1+.18*Math.cos((nx+.55)*Math.PI*1.6);
    const nz=(z!-.105+nx*.004)/(.043*fullness);
    const surfaceY=.036*fullness*Math.sqrt(Math.max(0,1-nx*nx-nz*nz));
    oval(x!,side*(surfaceY-.0004),z!, .0055,.0018,.0035,'#d4b78a');
   }
  }
  joint=[.045,0,.11,3];
  limb([.045,0,.11],[.078,0,.17],.022,.016,'#a27847');
  oval(.083,0,.17,.038,.022,.022,'#ad8251');
  oval(.11,0,.164,.014,.015,.012,'#4f3b28');
  for(const side of [-1,1]){
   oval(.075,side*.026,.184,.013,.019,.009,'#b38b5e');
   oval(.099,side*.019,.175,.006,.004,.006,'#31291f');
   oval(.101,side*.022,.177,.002,.0015,.002,'#e2cda6');
   for(const x of [-.052,.044]){
    joint=[x,side*.021,.09,(x<0)===(side<0)?1:2];
    limb([x,side*.021,.09],[x-.008,side*.024,.035],.011,.007,'#89613a');
    limb([x-.008,side*.024,.035],[x-.004,side*.024,.008],.007,.005,'#89613a');
    oval(x-.002,side*.024,.006,.010,.006,.005,'#4f3b28');
   }
   joint=[.045,0,.11,3];
   limb([.066,side*.01,.184],[.056,side*.021,.224],.005,.003,'#ac9169');
   limb([.056,side*.021,.217],[.037,side*.025,.23],.003,.001,'#ac9169');
   limb([.061,side*.016,.201],[.078,side*.019,.222],.0035,.001,'#ac9169');
  }
 }else{
  oval(0,0,.039,.038,.025,.027,'#b79059');
  oval(-.031,0,.049,.02,.018,.02,'#9b7547');
  for(const side of [-1,1]){
   oval(-.012,side*.021,.044,.028,.008,.016,'#9b7547');
   oval(-.018,side*.025,.045,.016,.004,.009,'#c5a06b');
  }
  joint=[.018,0,.05,3];
  oval(.029,0,.063,.016,.014,.015,'#c5a06b');
  oval(.043,0,.062,.013,.008,.005,'#d5a44e');
  oval(.026,0,.077,.008,.005,.007,'#b04d35');
  for(const side of [-1,1]){
   joint=[0,side*.012,.025,side<0?1:2];
   limb([0,side*.012,.025],[.005,side*.012,.004],.003,.002,'#ab8949');
   joint=[.018,0,.05,3];
   oval(.033,side*.012,.066,.004,.003,.004,'#32291f');
  }
 }
 const geometry=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());return geometry;
}

/** Small bounded populations. All movement stays within the original habitat. */
export function createSettlementWildlife(world:WorldGraph,hidden:ReadonlySet<string>,structures:Record<string,Structure>,roads:Record<string,Road>){
 const group=new THREE.Group(),material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
 const animation={time:{value:0},enabled:{value:1}};
 material.onBeforeCompile=shader=>{
  shader.uniforms.animalTime=animation.time;shader.uniforms.animalMotion=animation.enabled;
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
   attribute vec4 joint; attribute float animalPhase,animalAlert;
   uniform float animalTime,animalMotion;
   float jointAngle(){
    float activity=max(pow(max(0.0,sin(animalTime*.24+animalPhase)),3.0),animalAlert);
    if(joint.w>2.5)return animalMotion*(.09*sin(animalTime*1.2+animalPhase)-.16*activity);
    if(joint.w>.5)return animalMotion*sin(animalTime*8.0+animalPhase)*activity*.43*(joint.w<1.5?1.0:-1.0);
    return 0.0;
   }
   vec3 jointRotate(vec3 v,float a){
    float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);
   }`)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    objectNormal=jointRotate(objectNormal,jointAngle());`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed=joint.xyz+jointRotate(transformed-joint.xyz,jointAngle());`);
 };
 material.customProgramCacheKey=()=> 'hexland-wildlife-joints-v1';
 const kinds:Animal[]=['deer','hen'],geometries=kinds.map(animalGeometry);
 let animals:Habitat[]=[],concealed=hidden,last=-Infinity,meshes:THREE.InstancedMesh[]=[],quality:GraphicsPreset='high',density=1;
 const imported=new Map<number,ReturnType<typeof createDeer>>();
 const deerAssets:Partial<Record<'deer'|'stag',Awaited<ReturnType<typeof loadDeer>>>>={};
 let requested=false,disposed=false,previousTime:number|undefined;
 let pointAllowed=(kind:Animal,x:number,y:number)=>{
  const tile=logicalTerrainAt(world,x,y);
  return !!tile&&wildlifeTerrainAllows(kind,tile)&&!concealed.has(tile.id);
 };
 const deerLimit=()=>quality==='low'?0:quality==='medium'?3:8;
 function syncDeer(){
  const count=Math.min(meshes[0]?.count??0,deerLimit());
  for(const [index,animal] of imported)if(index>=count){animal.dispose();imported.delete(index);}
  if(!count||typeof window==='undefined')return;
  if(!requested){
   requested=true;
   for(const species of ['deer','stag'] as const)void loadDeer(species).then(asset=>{
    if(disposed)return;
    deerAssets[species]=asset;
    syncDeer();last=-Infinity;
   }).catch(error=>console.warn(`Woodland ${species} model could not be loaded.`,error));
  }
  const deer=animals.filter(animal=>animal.kind==='deer');
  for(let i=0;i<count;i++){
   if(imported.has(i))continue;
   const habitat=deer[i]!;
   const species=habitat.phase>4.2?'stag':'deer';
   const asset=deerAssets[species];
   if(!asset)continue;
   const model=createDeer(asset,species,habitat.phase/(2*Math.PI));
   group.add(model.group);imported.set(i,model);
  }
 }
 const applyQuality=()=>{
  const fraction=Math.min(1,(quality==='low'?.4:quality==='medium'?.7:1)*density);
  for(const mesh of meshes)mesh.count=Math.ceil(Number(mesh.userData.fullCount)*fraction);
  syncDeer();
 };
 const sync=(buildings:Record<string,Structure>,paths:Record<string,Road>)=>{
  for(const animal of imported.values())animal.dispose();
  imported.clear();
  animals=[];
  const footprintsByTile=new Map(Object.values(world.tiles).map(tile=>[tile.id,buildingFootprintsForTile(world,tile,buildings)]));
  const roadSegments=Object.values(paths).flatMap(road=>{
   const edge=world.connections[road.connectionId];
   const a=edge&&world.nodes[edge.fromNodeId],b=edge&&world.nodes[edge.toNodeId];
   return a&&b?[[a,b] as const]:[];
  });
  pointAllowed=(kind,x,y)=>{
   const tile=logicalTerrainAt(world,x,y);
   if(!tile||!wildlifeTerrainAllows(kind,tile)||concealed.has(tile.id))return false;
   if(overlapsBuildingFootprint(footprintsByTile.get(tile.id)??[],x,y,.20))return false;
   return !roadSegments.some(([a,b])=>distanceToSegment(x,y,a.x,a.y,b.x,b.y)<.19);
  };
  for(const tile of Object.values(world.tiles)){
   if(concealed.has(tile.id)||tile.goldField)continue;
   const center=axialToWorld(tile.q,tile.r);
   const random=seededRandom((world.seed^Math.imul(tile.q+73,73856093)^Math.imul(tile.r+17,19349663))>>>0);
   const deer=wildlifeTerrainAllows('deer',tile)&&random()<.14;
   const hens=wildlifeTerrainAllows('hen',tile)&&Boolean(footprintsByTile.get(tile.id)?.length)&&random()<.75;
   for(const kind of [...(deer?['deer' as const]:[]),...(hens?['hen' as const]:[])]){
    for(let i=0;i<(kind==='hen'?2:1);i++){
     const angle=random()*Math.PI*2,r=.2+random()*.32,x=center.x+Math.cos(angle)*r,y=center.y+Math.sin(angle)*r;
     if(!pointAllowed(kind,x,y))continue;
     const phase=random()*Math.PI*2;
     const corridor=kind==='deer'?findDeerCorridor(world,tile,{x,y},concealed,p=>pointAllowed(kind,p.x,p.y),phase/(2*Math.PI)):undefined;
     animals.push({kind,x,y,tile:tile.id,phase,corridor});
    }
   }
  }
  animals.sort((a,b)=>a.phase-b.phase);
  for(const m of meshes){m.removeFromParent();m.dispose();}
  meshes=kinds.map((kind,i)=>{
   const list=animals.filter(a=>a.kind===kind),m=new THREE.InstancedMesh(geometries[i]!,material,list.length);
   geometries[i]!.setAttribute('animalPhase',new THREE.InstancedBufferAttribute(new Float32Array(list.map(a=>a.phase)),1));
   geometries[i]!.setAttribute('animalAlert',new THREE.InstancedBufferAttribute(new Float32Array(list.length),1));
   m.name='Wildlife: '+kind;m.userData.fullCount=list.length;m.frustumCulled=false;m.raycast=()=>{};group.add(m);return m;
  });applyQuality();last=-Infinity;
 };
 const dummy=new THREE.Object3D();
 const update=(time:number,motion:boolean,stimulus?:WildlifeStimulus)=>{
  animation.time.value=time;animation.enabled.value=motion?1:0;
  const delta=motion&&previousTime!==undefined?Math.max(0,Math.min(.1,time-previousTime)):0;
  previousTime=time;
  for(const animal of imported.values())animal.update(delta);
  const t=motion?time:0;if(t>=last&&t-last<1/12)return;last=t;
  kinds.forEach((kind,k)=>{
   const mesh=meshes[k];if(!mesh)return;
   animals.filter(a=>a.kind===kind).slice(0,mesh.count).forEach((a,i)=>{
    const patrol=a.corridor&&motion?sampleDeerCorridor(a.corridor,t,a.phase/(2*Math.PI)):undefined;
    const wander=patrol?Number(patrol.walking):Math.max(0,Math.sin(t*.24+a.phase))**3;
    const heading=patrol?.heading??a.phase+Math.sin(t*.21+a.phase)*.35;
    let x=patrol?.x??a.x+Math.cos(heading)*wander*.065,y=patrol?.y??a.y+Math.sin(heading)*wander*.065;
    if(!pointAllowed(kind,x,y)){x=a.x;y=a.y;}
    const reaction=wildlifeReaction(x,y,a.phase,motion?stimulus:undefined);
    const rx=x+reaction.x,ry=y+reaction.y;
    if((patrol||logicalTerrainAt(world,rx,ry)?.id===a.tile)&&pointAllowed(kind,rx,ry)){x=rx;y=ry;}
    const tile=logicalTerrainAt(world,x,y);
    const z=tile?terrainSurfaceHeight(world,x,y,[tile.id]):sampleTerrainHeight(world,x,y);
    const alert=Math.min(1,Math.hypot(reaction.x,reaction.y)/.10);
    const turn=Math.atan2(Math.sin(reaction.heading-heading),Math.cos(reaction.heading-heading));
    mesh.geometry.getAttribute('animalAlert').setX(i,alert);
    const model=kind==='deer'?imported.get(i):undefined;
    if(model){
     model.group.visible=true;
     model.move(x,y,z+.004,heading+turn*alert,alert>.4?'Gallop':wander>.42?'Walk':'Idle');
    }
    dummy.scale.setScalar(model?0:1);
    dummy.position.set(x,y,z+.004+Math.abs(Math.sin(t*7+a.phase))*Math.max(wander,alert)*.006);
    dummy.rotation.set(0,0,heading+turn*alert);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   });mesh.instanceMatrix.needsUpdate=true;mesh.geometry.getAttribute('animalAlert').needsUpdate=true;
  });
 };
 sync(structures,roads);update(0,false);
 return {group,sync,update,setQuality(next:GraphicsPreset|undefined,nextDensity=1){const value=next??'high',amount=Math.max(0,Math.min(1,nextDensity));if(value!==quality||amount!==density){quality=value;density=amount;applyQuality();last=-Infinity;}},setHidden(next:ReadonlySet<string>,s:Record<string,Structure>,r:Record<string,Road>){
  if([...next].sort().join()!==[...concealed].sort().join()){concealed=next;sync(s,r);}
 },dispose(){disposed=true;for(const animal of imported.values())animal.dispose();imported.clear();group.removeFromParent();meshes.forEach(m=>{m.removeFromParent();m.dispose();});geometries.forEach(g=>g.dispose());material.dispose();}};
}
