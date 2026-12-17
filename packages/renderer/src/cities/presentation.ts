import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {sampleTerrainHeight} from '@hexlands/world';
import type {GameState} from '@hexlands/engine';

/** Read-only presentation of persistent expansion entities. */
export function createCitiesPresentation(scene:THREE.Scene) {
 const group=new THREE.Group();group.name='CitiesAndKnights';scene.add(group);
 const pieces=new Map<string,THREE.Group>();
 const geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 const base=new THREE.CylinderGeometry(.19,.21,.045,12);base.rotateX(Math.PI/2);geometries.push(base);
 const ring=new THREE.TorusGeometry(.17,.018,5,18);geometries.push(ring);
 const wall=new THREE.TorusGeometry(.43,.055,5,12);geometries.push(wall);
 const crown=new THREE.ConeGeometry(.14,.22,5);crown.rotateX(Math.PI/2);geometries.push(crown);
 const stone=new THREE.MeshStandardMaterial({color:'#a99c84',roughness:1});materials.push(stone);
 let disposed=false,loading=false,assets:THREE.Object3D[]=[],clips:THREE.AnimationClip[][]=[];
 const mixers=new Map<THREE.Group,THREE.AnimationMixer[]>();
 const dotGeometry=new THREE.SphereGeometry(.022,6,4);geometries.push(dotGeometry);
 let latest:GameState|undefined;
 const remove=(p:THREE.Group)=>{
  group.remove(p);for(const mixer of mixers.get(p)??[])mixer.stopAllAction();mixers.delete(p);
  (p.userData.paint as THREE.Material|undefined)?.dispose();
 };
 const clear=()=>{for(const p of pieces.values())remove(p);pieces.clear();};
 const point=(state:GameState,id:string)=>{
  const n=state.world.nodes[id];return n?new THREE.Vector3(n.x,n.y,sampleTerrainHeight(state.world,n.x,n.y)+.045):undefined;
 };
 const disposeAsset=(o:THREE.Object3D)=>{
  const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>();
  o.traverse(x=>{if(x instanceof THREE.Mesh){gs.add(x.geometry);for(const m of Array.isArray(x.material)?x.material:[x.material])ms.add(m);}});
  gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());
 };
 const load=()=>{
  if(loading)return;loading=true;
  void Promise.all(['/assets/cavalry/horse.glb','/assets/cavalry/rider.glb'].map(url=>new GLTFLoader().loadAsync(url).catch(()=>null))).then(files=>{
   const loaded=files.flatMap(f=>f?[f.scene]:[]);
   if(disposed){loaded.forEach(disposeAsset);return;}
   assets=loaded;clips=files.map(f=>f?.animations??[]);if(latest)sync(latest,true);
  });
 };
 const sync=(state:GameState,force=false)=>{
  latest=state;const ck=state.citiesKnights;
  if(!ck){clear();return;}
  const desired=new Set<string>();
  const put=(key:string,pos:THREE.Vector3,build:()=>THREE.Group)=>{
   desired.add(key);let item=pieces.get(key);
   if(!item){item=build();pieces.set(key,item);group.add(item);item.position.copy(pos);}
   item.userData.target=pos.clone();
  };
  for(const k of Object.values(ck.knights)){
   const pos=point(state,k.nodeId);if(!pos)continue;
   const color=state.players.find(p=>p.id===k.ownerId)?.color??'#60758a';
   const key=[k.id,k.strength,k.active,color,assets.length].join(':');
   put(key,pos,()=>{
    const item=new THREE.Group(),paint=new THREE.MeshStandardMaterial({color,roughness:.75});item.userData.paint=paint;
    item.add(new THREE.Mesh(base,paint));const rim=new THREE.Mesh(ring,paint);rim.position.z=.03;item.add(rim);
    if(assets.length===2){
     const axis=new THREE.Group();axis.rotation.x=Math.PI/2;axis.scale.setScalar(.105);axis.position.z=.035;
     const players:THREE.AnimationMixer[]=[];
     assets.forEach((a,i)=>{
      const model=cloneSkeleton(a);axis.add(model);
      const mixer=new THREE.AnimationMixer(model),clip=clips[i]?.find(c=>c.name===(i?'Rider_Idle':'Horse_Idle'));
      if(clip)mixer.clipAction(clip).play();players.push(mixer);
     });mixers.set(item,players);item.add(axis);
     if(!k.active)axis.rotation.y=.22;
    }else{
     const marker=new THREE.Mesh(crown,paint);marker.position.z=.13;item.add(marker);
    }
    for(let i=0;i<k.strength;i++){const dot=new THREE.Mesh(dotGeometry,paint);dot.position.set((i-(k.strength-1)/2)*.052,-.15,.045);item.add(dot);}
    return item;
   });
   load();
  }
  for(const node of ck.walls){const pos=point(state,node);if(pos)put('wall:'+node,pos,()=>{const g=new THREE.Group();g.add(new THREE.Mesh(wall,stone));return g;});}
  for(const [track,m] of Object.entries(ck.metropolises)){if(!m)continue;const pos=point(state,m.nodeId);if(pos)put('metro:'+track+':'+m.nodeId,pos,()=>{const g=new THREE.Group(),top=new THREE.Mesh(crown,stone);top.position.z=.65;g.add(top);return g;});}
  if(ck.merchant){
   const tile=state.world.tiles[ck.merchant.tileId];
   if(tile){const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2),pos=new THREE.Vector3(x,y,sampleTerrainHeight(state.world,x,y)+.08);
    put('merchant:'+tile.id,pos,()=>{const g=new THREE.Group(),marker=new THREE.Mesh(crown,stone);marker.position.z=.12;g.add(marker);return g;});}
  }
  for(const [key,item] of pieces)if(!desired.has(key)||force&&!key.startsWith('wall:')&&!key.startsWith('metro:')&&!key.startsWith('merchant:')&&assets.length===2&&key.endsWith(':0')){remove(item);pieces.delete(key);}
 };
 return {sync,update(delta:number,paused:boolean){
  for(const p of pieces.values()){
   const target=p.userData.target as THREE.Vector3|undefined;
   if(target)p.position.lerp(target,paused?1:1-Math.exp(-delta*7));
   if(!paused)for(const mixer of mixers.get(p)??[])mixer.update(delta);
  }
 },dispose(){disposed=true;clear();scene.remove(group);assets.forEach(disposeAsset);geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}
