import * as THREE from 'three';
import type {GameState} from '@hexlands/engine';
import {loadSeafarersAsset} from '../architecture/seafarersAssets';

export function createNavalLandmarks(){
 const group=new THREE.Group(),forts=new Map<string,THREE.Group>(),fleet=new THREE.Group();
 const beachheads=new Map<string,THREE.Group>();
 const beachRing=new THREE.RingGeometry(.19,.24,24);
 const beachPole=new THREE.CylinderGeometry(.018,.022,.48,7);
 const beachFlag=new THREE.PlaneGeometry(.25,.16);
 const poleMaterial=new THREE.MeshStandardMaterial({color:'#87633e',roughness:.8});
 const markerMaterials=new Map<string,THREE.MeshStandardMaterial>();
 group.add(fleet);fleet.visible=false;
 let requestedFleet=false,disposed=false,initialized=false;
 const target=new THREE.Vector3();
 const smokeGeometry=new THREE.IcosahedronGeometry(1,1);
 const smokeMaterial=new THREE.MeshStandardMaterial({color:'#81766a',transparent:true,opacity:.32,depthWrite:false,flatShading:true});
 const rubbleGeometry=new THREE.DodecahedronGeometry(1,0);
 const rubbleMaterial=new THREE.MeshStandardMaterial({color:'#887b68',roughness:1,flatShading:true});
 const scorchGeometry=new THREE.CircleGeometry(.22,12);
 const scorchMaterial=new THREE.MeshStandardMaterial({color:'#514338',transparent:true,opacity:.7,depthWrite:false});
 const damageEffects=new Map<string,{group:THREE.Group;scorch:THREE.Mesh;rubble:THREE.Mesh[];puffs:THREE.Mesh[];stage:number;age:number;aftermath:boolean}>();
 function makeDamage(id:string,parent:THREE.Group){
  const effectGroup=new THREE.Group(),scorch=new THREE.Mesh(scorchGeometry,scorchMaterial);
  scorch.position.set(.12,-.1,.045);effectGroup.add(scorch);
  const rubble=Array.from({length:12},(_,index)=>{
   const stone=new THREE.Mesh(rubbleGeometry,rubbleMaterial),angle=index*2.399,rad=.12+(index%4)*.05;
   stone.position.set(Math.cos(angle)*rad,Math.sin(angle)*rad,.035);
   stone.rotation.set(index*.7,index*.9,angle);
   stone.scale.set(.035+(index%3)*.008,.027,.025);
   effectGroup.add(stone);return stone;
  });
  const puffs=Array.from({length:8},()=>{const puff=new THREE.Mesh(smokeGeometry,smokeMaterial);effectGroup.add(puff);return puff;});
  parent.add(effectGroup);
  const effect={group:effectGroup,scorch,rubble,puffs,stage:0,age:0,aftermath:false};damageEffects.set(id,effect);return effect;
 }
 function sync(s:GameState,height:(id:string)=>number,visible:boolean){
  const naval=s.naval;group.visible=!!naval&&visible;if(!naval)return;
  const active=new Set<string>();
  for(const f of Object.values(naval.fortresses)){
   if(!f.remaining)continue;
   active.add(f.nodeId);let obj=forts.get(f.nodeId);
   if(!obj){
    obj=new THREE.Group();forts.set(f.nodeId,obj);group.add(obj);
    const expected=obj;
    void loadSeafarersAsset('fortress').then(asset=>{if(!disposed&&forts.get(f.nodeId)===expected)expected.add(asset);}).catch(()=>{});
   }
   const node=s.world.nodes[f.nodeId];if(node)obj.position.set(node.x,node.y,height(node.id));
   obj.userData.remaining=f.remaining;
   if(f.remaining<3){const effect=damageEffects.get(f.nodeId)??makeDamage(f.nodeId,obj);effect.stage=3-f.remaining;}
  }
  const activeBeaches=new Set<string>();
  for(const fort of Object.values(naval.fortresses)){
   const id=fort.beachheadNodeId,node=id?s.world.nodes[id]:undefined;if(!id||!node)continue;
   activeBeaches.add(id);
   let marker=beachheads.get(id);
   if(!marker){
    const color=s.players.find(p=>p.id===fort.ownerId)?.color??'#ddbc70';
    let material=markerMaterials.get(color);
    if(!material){material=new THREE.MeshStandardMaterial({color,roughness:.75,side:THREE.DoubleSide});markerMaterials.set(color,material);}
    marker=new THREE.Group();
    const ring=new THREE.Mesh(beachRing,material),pole=new THREE.Mesh(beachPole,poleMaterial),flag=new THREE.Mesh(beachFlag,material);
    pole.rotation.x=Math.PI/2;pole.position.z=.24;
    flag.rotation.x=Math.PI/2;flag.position.set(.13,0,.41);
    ring.position.z=.025;marker.add(ring,pole,flag);group.add(marker);beachheads.set(id,marker);
   }
   marker.position.set(node.x,node.y,height(id));
  }
  for(const [id,marker] of beachheads)if(!activeBeaches.has(id)){group.remove(marker);beachheads.delete(id);}
  for(const [id,obj] of forts)if(!active.has(id)){
   const effect=damageEffects.get(id);
   if(effect){const position=obj.position.clone();obj.remove(effect.group);effect.group.position.copy(position);group.add(effect.group);effect.aftermath=true;effect.age=0;}
   group.remove(obj);forts.delete(id);
  }
  const tile=Object.values(naval.fortresses).some(f=>f.remaining>0)?s.world.tiles[naval.fleetPath[naval.fleetIndex]??'']:undefined;
  fleet.visible=!!tile;
  if(tile){target.set(1.5*tile.q,Math.sqrt(3)*(tile.r+tile.q/2),-.12);if(!initialized){fleet.position.copy(target);initialized=true;}}
  if(!requestedFleet){requestedFleet=true;void loadSeafarersAsset('pirate').then(asset=>{if(!disposed){asset.scale.multiplyScalar(.8);fleet.add(asset);}}).catch(()=>{});}
 }
 function update(delta:number,reduceMotion:boolean,windDirection=0){
  for(const [id,effect] of damageEffects){
   effect.age+=Math.max(0,delta);
   if(effect.aftermath&&effect.age>8){group.remove(effect.group);damageEffects.delete(id);continue;}
   const fade=effect.aftermath?Math.max(0,1-effect.age/8):1;
   effect.scorch.visible=!effect.aftermath;
   for(const [index,stone] of effect.rubble.entries())stone.visible=!effect.aftermath&&index<effect.stage*4;
   for(const [index,puff] of effect.puffs.entries()){
    const t=reduceMotion?index/8:(effect.age*.19+index/8)%1;
    puff.visible=index<Math.min(8,2+effect.stage*2)&&fade>0;
    const drift=t*t*.65,spread=Math.sin(index*2.4)*.09;
    puff.position.set(.12+Math.cos(windDirection)*drift+spread,-.1+Math.sin(windDirection)*drift+spread,.16+t*.95);
    const size=(.055+t*.15)*fade;
    puff.scale.set(size,size,size*1.25);
    puff.rotation.set(index*.7,index*.4,t*2);
   }
  }
  if(!fleet.visible)return;
  const direction=target.clone().sub(fleet.position);
  if(direction.lengthSq()>.0001){
   const angle=Math.atan2(direction.y,direction.x)+Math.PI/2;
   const difference=Math.atan2(Math.sin(angle-fleet.rotation.z),Math.cos(angle-fleet.rotation.z));
   fleet.rotation.z+=difference*(reduceMotion?1:Math.min(1,delta*3));
   fleet.position.lerp(target,reduceMotion?1:Math.min(1,delta*2));
  }
 }
 return {group,sync,update,dispose(){disposed=true;forts.clear();beachheads.clear();beachRing.dispose();beachPole.dispose();beachFlag.dispose();poleMaterial.dispose();for(const m of markerMaterials.values())m.dispose();markerMaterials.clear();damageEffects.clear();smokeGeometry.dispose();smokeMaterial.dispose();scorchGeometry.dispose();scorchMaterial.dispose();rubbleGeometry.dispose();rubbleMaterial.dispose();group.clear();}};
}
