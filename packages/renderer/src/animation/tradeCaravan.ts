import * as THREE from 'three';
import type {GameState} from '@hexlands/engine';
import {sampleTerrainHeight} from '@hexlands/world';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createVehicleRoute,sampleVehicleRoute,wheelAngle,type VehicleRoute} from './vehicleMotion';
import {attachDraftHorse} from './vehicleVisual';

/** Decorative trade may use an existing road path between the two players.
 * Absence of a path never prevents a legal trade. */
export function findTradeRoute(state:GameState,from:string,to:string){
 const starts=Object.values(state.structures).filter(s=>s.ownerId===from).map(s=>s.nodeId);
 const goals=new Set(Object.values(state.structures).filter(s=>s.ownerId===to).map(s=>s.nodeId));
 const adjacency=new Map<string,string[]>();
 for(const road of Object.values(state.roads)){
  const edge=state.world.connections[road.connectionId];if(!edge)continue;
  for(const [a,b] of [[edge.fromNodeId,edge.toNodeId],[edge.toNodeId,edge.fromNodeId]]){
   const list=adjacency.get(a!)??[];list.push(b!);adjacency.set(a!,list);
  }
 }
 const parent=new Map<string,string|null>(starts.map(id=>[id,null])),queue=[...starts];let goal:string|undefined;
 for(let i=0;i<queue.length;i++){
  const id=queue[i]!;if(goals.has(id)){goal=id;break;}
  for(const next of adjacency.get(id)??[])if(!parent.has(next)){parent.set(next,id);queue.push(next);}
 }
 if(!goal)return null;
 const path:{x:number;y:number}[]=[];
 for(let id:string|null=goal;id;id=parent.get(id)??null){const n=state.world.nodes[id];if(n)path.push({x:n.x,y:n.y});}
 return path.length>1?path.reverse():null;
}
export function createTradeCaravans(scene:THREE.Scene){
 const scale=.13;
 type Cart={group:THREE.Group;axis:THREE.Group;wheels:THREE.Object3D[];route:VehicleRoute;start:number;horse?:ReturnType<typeof attachDraftHorse>};
 const carts:Cart[]=[];
 let disposed=false,source:THREE.Group|undefined,horseSource:THREE.Group|undefined,horseClips:THREE.AnimationClip[]=[],loading=false;
 const attach=(cart:Cart)=>{
  if(source&&!cart.wheels.length){
   const model=source.clone(true);cart.axis.add(model);
   model.traverse(o=>{if(o.name.startsWith('WheelPivot'))cart.wheels.push(o);if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
  }
  if(horseSource&&!cart.horse)cart.horse=attachDraftHorse(cart.axis,horseSource,horseClips);
 };
 const load=()=>{
  if(loading)return;loading=true;
  void new GLTFLoader().loadAsync('/assets/cities-knights/models/merchant-cart.glb').then(asset=>{
   if(disposed){disposeSource(asset.scene);return;}source=asset.scene;for(const cart of carts)attach(cart);
  }).catch(()=>{loading=false;});
  void new GLTFLoader().loadAsync('/assets/cities-knights/models/horse-batched.glb').then(asset=>{
   if(disposed){disposeSource(asset.scene);return;}horseSource=asset.scene;horseClips=asset.animations;for(const cart of carts)attach(cart);
  }).catch(()=>{});
 };
 function disposeSource(root:THREE.Object3D){
  const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>();
  root.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});
  gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());
 }
 const create=()=>{
  const group=new THREE.Group(),axis=new THREE.Group();
  axis.rotation.x=Math.PI/2;axis.scale.setScalar(scale);group.add(axis);group.visible=false;scene.add(group);
  const cart={group,axis,wheels:[],route:createVehicleRoute([]),start:-Infinity} as Cart;
  carts.push(cart);attach(cart);return cart;
 };
 const enqueue=(state:GameState,from:string,to:string,now:number)=>{
  const path=findTradeRoute(state,from,to);if(!path)return;
  const cart=carts.find(c=>!c.group.visible)??(carts.length<3?create():null);if(!cart)return;
  cart.route=createVehicleRoute(path);cart.start=now;cart.group.visible=true;load();
 };
 const update=(state:GameState,now:number)=>{
  for(const cart of carts){
   if(!cart.group.visible)continue;
   const elapsed=Math.max(0,now-cart.start),duration=Math.max(1.6,cart.route.length/.55),t=Math.min(1,elapsed/duration);
   if(t>=1){cart.group.visible=false;continue;}
   const eased=t*t*(3-2*t),pose=sampleVehicleRoute(cart.route,cart.route.length*eased);
   cart.group.position.set(pose.x,pose.y,sampleTerrainHeight(state.world,pose.x,pose.y)+.015);
   // The authored shafts point toward local -X.
   cart.group.rotation.z=pose.heading+Math.PI;
   for(const wheel of cart.wheels)wheel.rotation.z=wheelAngle(pose.distance,.20*scale);
   cart.horse?.seek(pose.distance,scale);
  }
 };
 const dispose=()=>{disposed=true;for(const c of carts){c.horse?.dispose();scene.remove(c.group);}if(source)disposeSource(source);if(horseSource)disposeSource(horseSource);};
 const subjects=()=>carts.flatMap((cart,index)=>cart.group.visible?[{id:'trade-cart:'+index,label:'Trade caravan '+(index+1),x:cart.group.position.x,y:cart.group.position.y}]:[]);
 return{enqueue,update,dispose,subjects};
}
