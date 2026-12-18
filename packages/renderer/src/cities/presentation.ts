import * as THREE from 'three';
import {characterAsset,characterPresentationScale,characterScaleAtZoom} from '@hexlands/content';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {sampleTerrainHeight} from '@hexlands/world';
import type {GameState} from '@hexlands/engine';
import {createCityArchitecture} from './architecture';
import {createCitiesDetail} from './detail';

/** Read-only presentation of persistent expansion entities. */
export function createCitiesPresentation(scene:THREE.Scene,heightAt:(state:GameState,id:string)=>number,surfaceAt:(state:GameState,id:string,x:number,y:number)=>number) {
 const detail=createCitiesDetail();
 const architecture=createCityArchitecture(scene,heightAt,surfaceAt);
 const group=new THREE.Group();group.name='CitiesAndKnights';scene.add(group);
 const pieces=new Map<string,THREE.Group>();
 const geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 const base=new THREE.CylinderGeometry(.19,.21,.045,12);base.rotateX(Math.PI/2);geometries.push(base);
 const ring=new THREE.TorusGeometry(.17,.018,5,18);geometries.push(ring);
 const crown=new THREE.ConeGeometry(.14,.22,5);crown.rotateX(Math.PI/2);geometries.push(crown);
 const stone=new THREE.MeshStandardMaterial({color:'#a99c84',roughness:1});materials.push(stone);
 let disposed=false,loading=false,assets:THREE.Object3D[]=[],clips:THREE.AnimationClip[][]=[];
 const mixers=new Map<THREE.Group,THREE.AnimationMixer[]>();
 let eviction:{id:string;target:THREE.Vector3;elapsed:number}|undefined;
 const dotGeometry=new THREE.SphereGeometry(.022,6,4);geometries.push(dotGeometry);
 let latest:GameState|undefined;
 const remove=(p:THREE.Group)=>{
  group.remove(p);for(const mixer of mixers.get(p)??[]){mixer.stopAllAction();mixer.uncacheRoot(mixer.getRoot());}mixers.delete(p);
  const skeletons=new Set<THREE.Skeleton>();p.traverse(o=>{if(o instanceof THREE.SkinnedMesh)skeletons.add(o.skeleton);});skeletons.forEach(s=>s.dispose());
  (p.userData.paint as THREE.Material|undefined)?.dispose();
  for(const m of p.userData.tints??[]) (m as THREE.Material).dispose();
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
  void Promise.all(['/assets/cities-knights/models/horse-batched.glb',...([1,2,3].map(t=>'/assets/cities-knights/models/rider-tier-'+t+'.glb'))].map(url=>new GLTFLoader().loadAsync(url).catch(()=>null))).then(files=>{
   const loaded=files.flatMap(f=>f?[f.scene]:[]);
   if(disposed){loaded.forEach(disposeAsset);return;}
   files.forEach((file,i)=>{if(file)void detail.register(file,i===0?'horse-batched':'rider-tier-'+i,()=>detail.refresh(group));});
   assets=files.map(f=>f?.scene??new THREE.Group());clips=files.map(f=>f?.animations??[]);if(latest)sync(latest,true);
  });
 };
 const sync=(state:GameState,force=false)=>{
  latest=state;architecture.sync(state);const ck=state.citiesKnights;
  if(!ck){clear();return;}
  const desired=new Set<string>();
  const put=(key:string,pos:THREE.Vector3,build:()=>THREE.Group)=>{
   desired.add(key);let item=pieces.get(key);
   if(!item){item=build();pieces.set(key,item);group.add(item);item.position.copy(pos);}
   item.userData.target=pos.clone();
   return item;
  };
  for(const k of Object.values(ck.knights)){
   const pos=point(state,k.nodeId);if(!pos)continue;
   const color=state.players.find(p=>p.id===k.ownerId)?.color??'#60758a';
   const key=[k.id,k.strength,color,assets.length].join(':');
   const piece=put(key,pos,()=>{
    const item=new THREE.Group(),paint=new THREE.MeshStandardMaterial({color,roughness:.75});item.userData.paint=paint;
    item.add(new THREE.Mesh(base,paint));const rim=new THREE.Mesh(ring,paint);rim.position.z=.03;item.add(rim);
    if(assets.length===4){
     const axis=new THREE.Group();axis.rotation.x=Math.PI/2;axis.scale.setScalar(.105*characterPresentationScale(characterAsset('knight-'+k.strength),'strategic'));axis.position.z=.035;item.userData.characterAxis=axis;item.userData.characterDefinition=characterAsset('knight-'+k.strength);
     const players:THREE.AnimationMixer[]=[];
     [0,k.strength].forEach((i)=>{
      const model=cloneSkeleton(assets[i]!);axis.add(model);
      const tints:THREE.Material[]=[];
      if(i)model.traverse(o=>{if(o instanceof THREE.Mesh){
       const tint=(m:THREE.Material)=>{if(!m.name.toLowerCase().includes('ownership cloth'))return m;const copy=m.clone();if(copy instanceof THREE.MeshStandardMaterial)copy.color.set(color);tints.push(copy);return copy;};
       o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material);
      }});
      item.userData.tints=[...(item.userData.tints??[]),...tints];
      if(!k.active){if(i)model.position.set(.68,-1.38,0);else model.position.x=-.22;}
      const clipName=i?(k.active?'Rider_Idle':'Rider_Dismounted'):'Horse_Idle';
      const mixer=new THREE.AnimationMixer(model),clip=clips[i]?.find(c=>c.name===clipName);
      if(clip){const action=mixer.clipAction(clip).play();item.userData[i?'riderAction':'horseAction']=action;}players.push(mixer);
     });mixers.set(item,players);item.add(axis);
     item.userData.mounted=k.active?1:0;

    }else{
     const marker=new THREE.Mesh(crown,paint);marker.position.z=.13;item.add(marker);
    }
    for(let i=0;i<k.strength;i++){const dot=new THREE.Mesh(dotGeometry,paint);dot.position.set((i-(k.strength-1)/2)*.052,-.15,.045);item.add(dot);}
    return item;
   });
   piece.userData.knightId=k.id;
   piece.userData.strength=k.strength;
   piece.userData.active=k.active;
   const riderMixer=mixers.get(piece)?.[1],nextClip=clips[k.strength]?.find(c=>c.name===(k.active?'Rider_Idle':'Rider_Dismounted'));
   if(riderMixer&&nextClip){
    const next=riderMixer.clipAction(nextClip),old=piece.userData.riderAction as THREE.AnimationAction|undefined;
    if(next!==old){next.reset().play();if(old)next.crossFadeFrom(old,.35,false);piece.userData.riderAction=next;}
   }
   load();
  }
  for(const [key,item] of pieces)if(!desired.has(key)||force&&!key.startsWith('wall:')&&!key.startsWith('metro:')&&!key.startsWith('merchant:')&&assets.length===4&&key.endsWith(':0')){remove(item);pieces.delete(key);}
 };
 return {sync,pickDevelopment:architecture.pickDevelopment,evictKnight(id:string,target:THREE.Vector3){eviction={id,target:target.clone(),elapsed:0};},update(delta:number,paused:boolean,time:number,surfaceHeight?:(x:number,y:number,t:number)=>number,reduced=false,relativeZoom=1){
  detail.set(reduced,group);
  architecture.update(delta,paused,time,surfaceHeight,reduced);
  if(eviction){eviction.elapsed+=delta;if(paused||eviction.elapsed>=1.8)eviction=undefined;}
  for(const p of pieces.values()){
   const travelling=eviction&&p.userData.knightId===eviction.id?eviction:undefined;
   const destination=p.userData.target as THREE.Vector3|undefined,moving=!!destination&&p.position.distanceTo(destination)>.035;
   const playerMixers=mixers.get(p),horseMixer=playerMixers?.[0],horseClip=clips[0]?.find(c=>c.name===(travelling||moving?'Horse_Gallop':'Horse_Idle'));
   if(horseMixer&&horseClip){
    const next=horseMixer.clipAction(horseClip),old=p.userData.horseAction as THREE.AnimationAction|undefined;
    if(next!==old){next.reset().play();if(old)next.crossFadeFrom(old,.2,false);p.userData.horseAction=next;}
   }
   const riderMixer=playerMixers?.[1],clip=clips[p.userData.strength]?.find(c=>c.name===(travelling||moving?'Rider_Gallop':p.userData.active?'Rider_Idle':'Rider_Dismounted'));
   if(riderMixer&&clip){
    const next=riderMixer.clipAction(clip),old=p.userData.riderAction as THREE.AnimationAction|undefined;
    if(next!==old){next.reset().play();if(old)next.crossFadeFrom(old,.2,false);p.userData.riderAction=next;}
   }
   const axis=p.userData.characterAxis as THREE.Group|undefined;
   if(axis)axis.scale.setScalar(.105*characterScaleAtZoom(p.userData.characterDefinition,relativeZoom));
   if(axis&&p.userData.mounted!==undefined&&axis.children.length>=2){
    const target=travelling||p.userData.active?1:0,m=paused?target:THREE.MathUtils.damp(p.userData.mounted,target,8,delta);
    p.userData.mounted=m;
    axis.children[0]!.position.x=-.22*(1-m);
    axis.children[1]!.position.set(.68*(1-m),-1.38*(1-m),0);
   }
   const target=p.userData.target as THREE.Vector3|undefined;
   if(target){
    if(travelling){
     const t=travelling.elapsed/1.8,amount=THREE.MathUtils.smoothstep(t,0,.48)*(1-THREE.MathUtils.smoothstep(t,.55,1));
     p.position.lerpVectors(target,travelling.target,amount);
     if(latest)p.position.z=Math.max(p.position.z,sampleTerrainHeight(latest.world,p.position.x,p.position.y)+.045);
     const sign=t<.55?1:-1,angle=Math.atan2((travelling.target.y-target.y)*sign,(travelling.target.x-target.x)*sign)+Math.PI/2;
     const difference=Math.atan2(Math.sin(angle-p.rotation.z),Math.cos(angle-p.rotation.z));
     p.rotation.z+=difference*(1-Math.exp(-delta*12));
    }else p.position.lerp(target,paused?1:1-Math.exp(-delta*7));
   }
   if(!travelling){
    if(moving&&destination&&!paused){
     const angle=Math.atan2(destination.y-p.position.y,destination.x-p.position.x)+Math.PI/2;
     p.rotation.z+=Math.atan2(Math.sin(angle-p.rotation.z),Math.cos(angle-p.rotation.z))*(1-Math.exp(-delta*12));
    }else if(paused)p.rotation.z=0;else p.rotation.z=THREE.MathUtils.damp(p.rotation.z,0,10,delta);
   }
   if(!paused)for(const mixer of mixers.get(p)??[])mixer.update(delta);
  }
 },dispose(){disposed=true;detail.dispose();architecture.dispose();clear();scene.remove(group);assets.forEach(disposeAsset);geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}
