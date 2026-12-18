import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {sampleTerrainHeight} from '@hexlands/world';
import {createWakeRenderer} from '../water/wakeRenderer';
import {CLASSIC_SAILBOAT,DEFAULT_WAVES,type WakePoint} from '../nautical';
import {buildingVisualRotation} from '../terrain/buildingFootprint';
import type {GameState} from '@hexlands/engine';
import {characterAsset,characterPresentationScale,type DevelopmentTrack} from '@hexlands/content';
import {createVehicleRoute,roadVehiclePath,sampleVehicleRoute,wheelAngle,type VehicleRoute} from '../animation/vehicleMotion';
import {attachDraftHorse} from '../animation/vehicleVisual';
import {developmentDisplays,type DevelopmentDisplay} from './developmentPresentation';

type CityEntry={object:THREE.Group;paint:THREE.Material[];mixers:THREE.AnimationMixer[];live:boolean;age:number;groundZ:number;development?:DevelopmentDisplay;setDetail?:(reduced:boolean)=>void};

export const cityArchitectureUrl=(id:string)=>`/assets/cities-knights/models/${id}.glb`;

/** Owns shared source geometry and per-instance ownership materials. */
export function createCityArchitecture(scene:THREE.Scene,heightAt:(state:GameState,id:string)=>number,surfaceAt:(state:GameState,id:string,x:number,y:number)=>number) {
 const group=new THREE.Group();group.name='City architecture';scene.add(group);
 const loader=new GLTFLoader(),cache=new Map<string,Promise<THREE.Object3D>>();
 const footingGeometry=new THREE.CylinderGeometry(1,1,1,8);footingGeometry.rotateX(Math.PI/2);
 const footingMaterial=new THREE.MeshStandardMaterial({color:'#98836a',roughness:1});
 const sources=new Set<THREE.Object3D>(),clips=new Map<string,THREE.AnimationClip[]>();
 const instances=new Map<string,CityEntry>();
 let disposed=false,reduced=false,initialized=false;
 const fleet=new Map<string,{root:THREE.Group;target:THREE.Vector3;live:boolean;mixers:THREE.AnimationMixer[];wake:ReturnType<typeof createWakeRenderer>;samples:WakePoint[];waterBoundary:number;setDetail?:(value:boolean)=>void}>();
 let fleetTime=0;
 let merchantTile:string|undefined,merchantInitialized=false;
 let merchantTrip:{route:VehicleRoute;elapsed:number;state:GameState;root:THREE.Group;wheels:THREE.Object3D[];horse?:ReturnType<typeof attachDraftHorse>}|undefined;
 const endMerchantTrip=()=>{if(merchantTrip){merchantTrip.horse?.dispose();group.remove(merchantTrip.root);merchantTrip=undefined;}};
 const release=(entry: {object:THREE.Group;paint:THREE.Material[];mixers:THREE.AnimationMixer[];live:boolean})=>{
  entry.live=false;group.remove(entry.object);entry.paint.forEach(m=>m.dispose());entry.mixers.forEach(m=>m.stopAllAction());
 };
 const disposeSource=(source:THREE.Object3D)=>{
  const geometry=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
  source.traverse(o=>{if(o instanceof THREE.Mesh){geometry.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const value of Object.values(m))if(value instanceof THREE.Texture)textures.add(value);}}});
  geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
 };
 const load=(id:string)=>{
  let promise=cache.get(id);
  if(!promise){
   promise=loader.loadAsync(cityArchitectureUrl(id)).then(({scene:source,animations})=>{
    clips.set(id,animations);
    if(disposed)disposeSource(source);else sources.add(source);
    return source;
   });
   cache.set(id,promise);
  }
  return promise;
 };
 const sync=(state:GameState)=>{
  if(disposed)return;
  const desired=new Map<string,{id:string;nodeId:string;color:string;metro:boolean;tileId?:string;developmentSlot?:number;development?:DevelopmentDisplay}>();
  const ck=state.citiesKnights;
  const nextMerchant=ck?.merchant?.tileId;
  if(nextMerchant!==merchantTile){
   endMerchantTrip();
   const old=merchantTile;merchantTile=nextMerchant;
   const from=old?state.world.tiles[old]:undefined,to=nextMerchant?state.world.tiles[nextMerchant]:undefined;
   if(merchantInitialized&&from&&to){
    const center=(t:typeof from)=>({x:1.5*t.q,y:Math.sqrt(3)*(t.r+t.q/2)});
    const a=center(from),b=center(to),roads=roadVehiclePath(state.world,state.roads,from.id,to.id);
    const route=createVehicleRoute(roads?[a,...roads,b]:[a,b]);
    // Distant relocations retain the camp transition without crossing the sea.
    if(route.length<=3.5&&(roads||Math.hypot(a.x-b.x,a.y-b.y)<1.8)){
     const root=new THREE.Group(),axis=new THREE.Group();axis.rotation.x=Math.PI/2;axis.scale.setScalar(.16);root.add(axis);group.add(root);
     const trip:NonNullable<typeof merchantTrip>={route,elapsed:0,state,root,wheels:[]};merchantTrip=trip;
     void load('covered-wagon').then(source=>{
      if(disposed||merchantTrip!==trip)return;
      const wagon=clone(source);axis.add(wagon);wagon.traverse(o=>{if(o.name.startsWith('WheelPivot'))trip.wheels.push(o);});
     }).catch(()=>{});
     void load('horse-batched').then(source=>{
      if(!disposed&&merchantTrip===trip)trip.horse=attachDraftHorse(axis,source,clips.get('horse-batched')??[]);
     }).catch(()=>{});
    }
   }
   merchantInitialized=true;
  }
  const fleetIds=['barbarian-flagship','barbarian-longship','barbarian-escort'];
  if(!ck){for(const f of fleet.values()){f.live=false;f.mixers.forEach(m=>m.stopAllAction());f.wake.geometry.dispose();f.wake.material.dispose();group.remove(f.wake.mesh);group.remove(f.root);}fleet.clear();}
  else{
   const centers=Object.values(state.world.tiles).map(t=>({x:1.5*t.q,y:Math.sqrt(3)*(t.r+t.q/2)}));
   const east=Math.max(...centers.map(p=>p.x))+1;
   const shoreY=centers.filter(p=>p.x>=east-2).reduce((sum,p)=>sum+p.y,0)/Math.max(1,centers.filter(p=>p.x>=east-2).length);
   fleetIds.forEach((id,i)=>{
    const target=new THREE.Vector3(east+4.1-ck.barbarianPosition*.36+Math.abs(i-1)*.42,shoreY+(i-1)*.85,-.18);
    const existing=fleet.get(id);
    if(existing){existing.target.copy(target);return;}
    const root=new THREE.Group(),axis=new THREE.Group();root.name='Barbarian fleet '+id;
    root.position.copy(target);root.rotation.z=Math.PI;axis.rotation.x=Math.PI/2;axis.scale.setScalar(.37);root.add(axis);group.add(root);
    const wake=createWakeRenderer(CLASSIC_SAILBOAT,DEFAULT_WAVES);group.add(wake.mesh);
    const entry:{root:THREE.Group;target:THREE.Vector3;live:boolean;mixers:THREE.AnimationMixer[];wake:ReturnType<typeof createWakeRenderer>;samples:WakePoint[];waterBoundary:number;setDetail?:(value:boolean)=>void}={root,target,live:true,mixers:[],wake,samples:[],waterBoundary:east};fleet.set(id,entry);
    let full:THREE.Object3D|undefined,low:THREE.Object3D|undefined,requested=false;
    const attach=(source:THREE.Object3D,key:string)=>{
     const model=clone(source);axis.add(model);
     const mixer=new THREE.AnimationMixer(model);for(const clip of clips.get(key)??[])mixer.clipAction(clip).play();entry.mixers.push(mixer);
     model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});return model;
    };
    entry.setDetail=value=>{
     if(full)full.visible=!value||!low;
     if(low)low.visible=value;
     if(!value||requested)return;
     requested=true;const key='lod1/'+id;
     void load(key).then(source=>{if(entry.live&&!disposed){low=attach(source,key);low.visible=reduced;if(full)full.visible=!reduced;}}).catch(()=>{});
    };
    void load(id).then(source=>{if(entry.live&&!disposed){full=attach(source,id);full.visible=!reduced||!low;}}).catch(()=>{});
    entry.setDetail(reduced);
   });
  }
  if(ck){
   for(const display of developmentDisplays(state)){
    const {ownerId,nodeId,track,level,slot}=display;
    desired.set('development:'+ownerId+':'+track+':'+level+':'+nodeId,{
     id:track+'-'+level,nodeId,color:state.players.find(p=>p.id===ownerId)?.color??'#527ca3',metro:false,developmentSlot:slot,development:display
    });
   }
   if(ck.merchant&&state.world.tiles[ck.merchant.tileId]){
    const m=ck.merchant;
    desired.set('merchant:'+m.tileId+':'+m.ownerId,{id:'merchant-camp',nodeId:'',tileId:m.tileId,color:state.players.find(p=>p.id===m.ownerId)?.color??'#527ca3',metro:false});
   }
   for(const nodeId of ck.walls){
    const structure=state.structures[nodeId];
    if(structure)desired.set('wall:'+nodeId+':'+structure.ownerId,{id:'city-walls',nodeId,color:state.players.find(p=>p.id===structure.ownerId)?.color??'#527ca3',metro:false});
   }
   for(const [track,m] of Object.entries(ck.metropolises))if(m){
    desired.set('metro:'+track+':'+m.nodeId+':'+m.ownerId,{id:'metropolis-'+(track as DevelopmentTrack),nodeId:m.nodeId,color:state.players.find(p=>p.id===m.ownerId)?.color??'#527ca3',metro:true});
   }
  }
  for(const [key,entry] of instances)if(!desired.has(key)){release(entry);instances.delete(key);}
  for(const [key,item] of desired){
   if(instances.has(key))continue;
   const node=state.world.nodes[item.nodeId],tile=item.tileId?state.world.tiles[item.tileId]:undefined;if(!node&&!tile)continue;
   const object=new THREE.Group(),entry:CityEntry={object,paint:[],mixers:[],live:true,age:initialized?0:1,groundZ:0,development:item.development};
   if(tile){
    const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2);
    object.position.set(x,y,sampleTerrainHeight(state.world,x,y)+.05);
   }else if(node&&item.developmentSlot!==undefined){
    // Three small civic displays sit around one representative city.
    const angle=buildingVisualRotation(state.world.seed,item.nodeId)+item.developmentSlot*Math.PI*2/3;
    const x=node.x+Math.cos(angle)*.49,y=node.y+Math.sin(angle)*.49;
    object.position.set(x,y,surfaceAt(state,item.nodeId,x,y)+.025);
    object.rotation.z=angle;
   }else if(node){
    object.position.set(node.x,node.y,heightAt(state,item.nodeId)+.015);
    object.rotation.z=buildingVisualRotation(state.world.seed,item.nodeId);
    if(item.id==='city-walls'){
     const angle=object.rotation.z,base=object.position.z;
     for(let i=0;i<6;i++){
      const a=i*Math.PI/3,lx=Math.cos(a)*.61*.75,ly=Math.sin(a)*.61*.75;
      const wx=node.x+lx*Math.cos(angle)-ly*Math.sin(angle),wy=node.y+lx*Math.sin(angle)+ly*Math.cos(angle);
      const bottom=surfaceAt(state,item.nodeId,wx,wy)-.025,depth=base-bottom;
      if(depth>.025&&Number.isFinite(depth)){
       const footing=new THREE.Mesh(footingGeometry,footingMaterial);
       footing.scale.set(.105,.105,depth+.025);footing.position.set(lx,ly,-depth/2);
       footing.castShadow=true;footing.receiveShadow=true;object.add(footing);
      }
     }
    }
   }
   const axis=new THREE.Group();axis.rotation.x=Math.PI/2;axis.scale.setScalar(item.developmentSlot!==undefined?.17:tile?.35:.75);object.add(axis);
   entry.groundZ=object.position.z;group.add(object);instances.set(key,entry);
   if(item.tileId&&merchantTrip)object.visible=false;
   let full:THREE.Object3D|undefined,low:THREE.Object3D|undefined,requested=false;
   const prepare=(source:THREE.Object3D)=>{
    const model=clone(source);
    if(item.id==='city-walls')model.scale.y=.90;
    if(item.metro){model.scale.setScalar(.60);model.position.set(-.34,0,-.19);}
    const painted=new Map<THREE.Material,THREE.Material>();
    const tint=(m:THREE.Material)=>{
     if(!m.name.toLowerCase().includes('ownership cloth'))return m;
     let copy=painted.get(m);
     if(!copy){copy=m.clone();if(copy instanceof THREE.MeshStandardMaterial)copy.color.set(item.color);painted.set(m,copy);entry.paint.push(copy);}
     return copy;
    };
    model.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material);}});
    axis.add(model);return model;
   };
   const setDetail=(value:boolean)=>{
    if(full)full.visible=!value||!low;
    if(low)low.visible=value;
    if(!value||requested)return;
    requested=true;
    void load('lod1/'+item.id).then(source=>{
     if(disposed||!entry.live)return;
     low=prepare(source);low.visible=reduced;if(full)full.visible=!reduced;
    }).catch(()=>{});
   };
   entry.setDetail=setDetail;
   void load(item.id).then(source=>{
    if(disposed||!entry.live)return;
    full=prepare(source);full.visible=!reduced||!low;
    if(item.tileId)void load('merchant-traveler').then(merchant=>{
     if(disposed||!entry.live)return;
     const person=clone(merchant);person.scale.setScalar(.24*characterPresentationScale(characterAsset('merchant-leader'),'strategic'));person.position.set(.30,.18,.38);axis.add(person);
     const mixer=new THREE.AnimationMixer(person);
     for(const clip of clips.get('merchant-traveler')??[])mixer.clipAction(clip).play();entry.mixers.push(mixer);
    }).catch(()=>{});
   }).catch(()=>{});
   setDetail(reduced);
  }
  initialized=true;
 };
 const update=(delta:number,paused:boolean,time:number,surfaceHeight?:(x:number,y:number,t:number)=>number,lowDetail=false)=>{
  if(reduced!==lowDetail){reduced=lowDetail;for(const entry of instances.values())entry.setDetail?.(reduced);for(const entry of fleet.values())entry.setDetail?.(reduced);}
  if(!paused)fleetTime+=delta;
  if(merchantTrip){
   const trip=merchantTrip;trip.elapsed+=delta;
   const t=paused?1:THREE.MathUtils.clamp(trip.elapsed/2.4,0,1);
   if(t>=1)endMerchantTrip();
   else{
    const p=t*t*(3-2*t),pose=sampleVehicleRoute(trip.route,trip.route.length*p);
    trip.root.position.set(pose.x,pose.y,sampleTerrainHeight(trip.state.world,pose.x,pose.y)+.035);
    trip.root.rotation.z=pose.heading+Math.PI;
    for(const wheel of trip.wheels)wheel.rotation.z=wheelAngle(pose.distance,.20*.16);
    trip.horse?.seek(pose.distance,.16);
   }
  }
  for(const entry of instances.values()){
   if(merchantTrip&&!entry.object.visible)continue;
   entry.object.visible=true;
   if(entry.age>=1)continue;
   entry.age=paused?1:Math.min(1,entry.age+delta/.7);
   const t=entry.age,ease=t*t*(3-2*t);
   entry.object.position.z=entry.groundZ-(1-ease)*.16;
  }
  if(!paused)for(const entry of instances.values())for(const mixer of entry.mixers)mixer.update(delta);
  for(const f of fleet.values()){
   if(!paused)for(const mixer of f.mixers)mixer.update(delta);
   const amount=paused?1:1-Math.exp(-delta*2);
   const oldX=f.root.position.x;
   f.root.position.x=THREE.MathUtils.lerp(f.root.position.x,f.target.x,amount);
   f.root.position.y=THREE.MathUtils.lerp(f.root.position.y,f.target.y,amount);
   f.root.position.z=-.18+(surfaceHeight?.(f.root.position.x,f.root.position.y,time)??0);
   f.root.rotation.x=paused?0:Math.sin(fleetTime*.8)*.025;
   const sternX=f.root.position.x+.42,sternY=f.root.position.y,previous=f.samples[0];
   if(!paused&&Math.abs(oldX-f.root.position.x)>.0001&&(!previous||Math.hypot(previous.x-sternX,previous.y-sternY)>.025)){
    f.samples.unshift({x:sternX,y:sternY,time,speed:Math.min(CLASSIC_SAILBOAT.maxSpeed,Math.abs(oldX-f.root.position.x)/Math.max(delta,.001)),heading:Math.PI});
   }
   f.samples=f.samples.filter(p=>time-p.time<CLASSIC_SAILBOAT.wakeLifetime).slice(0,96);
   f.wake.update(f.samples,time,CLASSIC_SAILBOAT.wakeLifetime,.7,(x)=>x>f.waterBoundary-.08,{x:f.root.position.x,y:sternY,heading:Math.PI},surfaceHeight);
  }
 };
 const pickDevelopment=(raycaster:THREE.Raycaster,width:number,height:number)=>{
  const displays=[...instances.values()].filter(entry=>entry.development&&entry.live);
  const hits=raycaster.intersectObjects(displays.map(entry=>entry.object),true);
  if(hits.length)return displays.find(entry=>{
   let object:THREE.Object3D|null=hits[0]!.object;
   while(object){if(object===entry.object)return true;object=object.parent;}
   return false;
  })?.development;
  // Small strategic displays remain selectable when their center falls in an
  // open courtyard. Measure the fallback in screen pixels for consistent touch.
  if(!raycaster.camera)return undefined;
  const pointer=raycaster.ray.origin.clone().project(raycaster.camera);
  let nearest:CityEntry|undefined,distance=12;
  for(const entry of displays){
   const point=entry.object.localToWorld(new THREE.Vector3(0,0,.08)).project(raycaster.camera);
   const d=Math.hypot((point.x-pointer.x)*width/2,(point.y-pointer.y)*height/2);
   if(d<distance){distance=d;nearest=entry;}
  }
  return nearest?.development;
 };
 return {sync,update,pickDevelopment,dispose(){disposed=true;endMerchantTrip();for(const f of fleet.values()){f.live=false;f.mixers.forEach(m=>m.stopAllAction());f.wake.geometry.dispose();f.wake.material.dispose();group.remove(f.wake.mesh);group.remove(f.root);}fleet.clear();for(const entry of instances.values())release(entry);instances.clear();sources.forEach(disposeSource);sources.clear();cache.clear();footingGeometry.dispose();footingMaterial.dispose();scene.remove(group);}};
}
