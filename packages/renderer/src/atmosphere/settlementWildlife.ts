import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {axialToWorld,seededRandom,sampleTerrainHeight,logicalTerrainAt,type WorldGraph,type GraphicsPreset} from '@hexlands/world';
import type {Structure,Road} from '@hexlands/engine';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from '../terrain/buildingFootprint';
import {terrainSurfaceHeight} from '../terrain/terrainPlacement';

type Animal='deer'|'hen';
type Habitat={kind:Animal;x:number;y:number;tile:string;phase:number};

function animalGeometry(kind:Animal){
 const parts:THREE.BufferGeometry[]=[];
 const add=(g:THREE.BufferGeometry,color:string)=>{
  if(g.index){const copy=g.toNonIndexed();g.dispose();g=copy;}
  g.deleteAttribute('uv');const c=new THREE.Color(color),n=g.getAttribute('position').count,colors=new Float32Array(n*3);
  for(let i=0;i<n;i++){colors[3*i]=c.r;colors[3*i+1]=c.g;colors[3*i+2]=c.b;}
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));parts.push(g);
 };
 const oval=(x:number,y:number,z:number,a:number,b:number,c:number,color:string)=>{
  const g=new THREE.SphereGeometry(1,8,5).scale(a,b,c).translate(x,y,z);add(g,color);
 };
 const limb=(a:number[],b:number[],r:number,s:number,color:string)=>{
  const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),dir=to.clone().sub(from);
  const g=new THREE.CylinderGeometry(s,r,dir.length(),5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()));
  const mid=from.add(to).multiplyScalar(.5);g.translate(mid.x,mid.y,mid.z);add(g,color);
 };
 if(kind==='deer'){
  oval(0,0,.105,.085,.035,.043,'#a27847');
  oval(-.055,0,.11,.04,.034,.042,'#946a3e');
  oval(-.082,0,.12,.023,.018,.016,'#d0b78d');
  limb([.045,0,.11],[.078,0,.17],.022,.016,'#a27847');
  oval(.083,0,.17,.038,.022,.022,'#ad8251');
  oval(.11,0,.164,.014,.015,.012,'#4f3b28');
  for(const side of [-1,1]){
   oval(.075,side*.026,.184,.013,.019,.009,'#b38b5e');
   oval(.099,side*.019,.175,.006,.004,.006,'#31291f');
   for(const x of [-.052,.044]){
    limb([x,side*.021,.09],[x-.008,side*.024,.035],.011,.007,'#89613a');
    limb([x-.008,side*.024,.035],[x-.004,side*.024,.008],.007,.005,'#60452f');
   }
   limb([.066,side*.01,.184],[.056,side*.021,.224],.005,.003,'#ac9169');
   limb([.056,side*.021,.217],[.037,side*.025,.23],.003,.001,'#ac9169');
  }
 }else{
  oval(0,0,.039,.038,.025,.027,'#b79059');
  oval(-.031,0,.049,.02,.018,.02,'#9b7547');
  oval(.029,0,.063,.016,.014,.015,'#c5a06b');
  oval(.043,0,.062,.013,.008,.005,'#d5a44e');
  oval(.026,0,.077,.008,.005,.007,'#b04d35');
  for(const side of [-1,1]){
   limb([0,side*.012,.025],[.005,side*.012,.004],.003,.002,'#ab8949');
   oval(.033,side*.012,.066,.004,.003,.004,'#32291f');
  }
 }
 const geometry=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());return geometry;
}

/** Small bounded populations. All movement stays within the original habitat. */
export function createSettlementWildlife(world:WorldGraph,hidden:ReadonlySet<string>,structures:Record<string,Structure>,roads:Record<string,Road>){
 const group=new THREE.Group(),material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
 const kinds:Animal[]=['deer','hen'],geometries=kinds.map(animalGeometry);
 let animals:Habitat[]=[],concealed=hidden,last=-Infinity,meshes:THREE.InstancedMesh[]=[],quality:GraphicsPreset='high',density=1;
 const applyQuality=()=>{
  const fraction=Math.min(1,(quality==='low'?.4:quality==='medium'?.7:1)*density);
  for(const mesh of meshes)mesh.count=Math.ceil(Number(mesh.userData.fullCount)*fraction);
 };
 const sync=(buildings:Record<string,Structure>,paths:Record<string,Road>)=>{
  animals=[];
  for(const tile of Object.values(world.tiles)){
   if(concealed.has(tile.id)||tile.goldField)continue;
   const center=axialToWorld(tile.q,tile.r),footprints=buildingFootprintsForTile(world,tile,buildings);
   const random=seededRandom((world.seed^Math.imul(tile.q+73,73856093)^Math.imul(tile.r+17,19349663))>>>0);
   const kind:Animal|undefined=tile.terrainId==='forest'||tile.terrainId==='pasture'?'deer':footprints.length?'hen':undefined;
   if(!kind||random()>(kind==='deer'?.14:.75))continue;
   const edges=Object.values(paths).flatMap(r=>{const e=world.connections[r.connectionId];if(!e?.adjacentTileIds.includes(tile.id))return [];const a=world.nodes[e.fromNodeId],b=world.nodes[e.toNodeId];return a&&b?[[a,b] as const]:[];});
   for(let i=0;i<(kind==='hen'?2:1);i++){
    const angle=random()*Math.PI*2,r=.2+random()*.32,x=center.x+Math.cos(angle)*r,y=center.y+Math.sin(angle)*r;
    if(overlapsBuildingFootprint(footprints,x,y,.20))continue;
    if(edges.some(([a,b])=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)<.22;}))continue;
    animals.push({kind,x,y,tile:tile.id,phase:random()*Math.PI*2});
   }
  }
  animals.sort((a,b)=>a.phase-b.phase);
  for(const m of meshes){m.removeFromParent();m.dispose();}
  meshes=kinds.map((kind,i)=>{
   const list=animals.filter(a=>a.kind===kind),m=new THREE.InstancedMesh(geometries[i]!,material,list.length);
   m.name='Wildlife: '+kind;m.userData.fullCount=list.length;m.frustumCulled=false;m.raycast=()=>{};group.add(m);return m;
  });applyQuality();last=-Infinity;
 };
 const dummy=new THREE.Object3D();
 const update=(time:number,motion:boolean)=>{
  const t=motion?time:0;if(t>=last&&t-last<1/12)return;last=t;
  kinds.forEach((kind,k)=>{
   const mesh=meshes[k];if(!mesh)return;
   animals.filter(a=>a.kind===kind).slice(0,mesh.count).forEach((a,i)=>{
    const wander=Math.max(0,Math.sin(t*.24+a.phase))**3,heading=a.phase+Math.sin(t*.21+a.phase)*.35;
    const x=a.x+Math.cos(heading)*wander*.065,y=a.y+Math.sin(heading)*wander*.065;
    const tile=logicalTerrainAt(world,x,y);
    const z=tile?terrainSurfaceHeight(world,x,y,[tile.id]):sampleTerrainHeight(world,x,y);
    dummy.position.set(x,y,z+.004+Math.abs(Math.sin(t*7+a.phase))*wander*.006);
    dummy.rotation.set(0,0,heading);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   });mesh.instanceMatrix.needsUpdate=true;
  });
 };
 sync(structures,roads);update(0,false);
 return {group,sync,update,setQuality(next:GraphicsPreset|undefined,nextDensity=1){const value=next??'high',amount=Math.max(0,Math.min(1,nextDensity));if(value!==quality||amount!==density){quality=value;density=amount;applyQuality();last=-Infinity;}},setHidden(next:ReadonlySet<string>,s:Record<string,Structure>,r:Record<string,Road>){
  if([...next].sort().join()!==[...concealed].sort().join()){concealed=next;sync(s,r);}
 },dispose(){group.removeFromParent();meshes.forEach(m=>{m.removeFromParent();m.dispose();});geometries.forEach(g=>g.dispose());material.dispose();}};
}
