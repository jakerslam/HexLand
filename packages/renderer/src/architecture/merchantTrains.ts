import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {GameState} from '@hexlands/engine';
import {createVehicleRoute,sampleVehicleJourney,vehicleJourneyDuration,wheelAngle,type VehicleRoute} from '../animation/vehicleMotion';

export function createMerchantTrainPresentation(scene:THREE.Scene,heightAt:(state:GameState,x:number,y:number)=>number){
 const group=new THREE.Group();group.name='Merchant trains';scene.add(group);
 const wagons=new Map<string,THREE.Group>();
 const pending=new Map<string,number>(),journeys=new Map<string,{route:VehicleRoute;start:number;heading:number;duration:number;state:GameState}>();
 const wheels=new Map<string,THREE.Object3D[]>();let known:Set<string>|undefined;
 const water=new THREE.Mesh(new THREE.CircleGeometry(.57,28),new THREE.MeshStandardMaterial({color:'#60a7ae',roughness:.26,metalness:.12}));
 const rim=new THREE.Mesh(new THREE.RingGeometry(.56,.64,28),new THREE.MeshStandardMaterial({color:'#af986a',roughness:1}));
 const pond=new THREE.Group();pond.add(water,rim);pond.visible=false;group.add(pond);
 const palms=new THREE.Group();
 const trunkMaterial=new THREE.MeshStandardMaterial({color:'#95663d',roughness:1});
 const leafMaterial=new THREE.MeshStandardMaterial({color:'#628348',roughness:.9,side:THREE.DoubleSide});
 const trunkGeometry=new THREE.CylinderGeometry(.035,.055,.58,7);
 const leafGeometry=new THREE.SphereGeometry(1,7,4);
 for(const [x,y,h] of [[-.34,.12,1],[.26,.25,.8]]){
  const tree=new THREE.Group(),trunk=new THREE.Mesh(trunkGeometry,trunkMaterial);
  trunk.position.z=.29;trunk.rotation.y=.13;tree.add(trunk);
  for(let i=0;i<7;i++){
   const angle=i*Math.PI*2/7,leaf=new THREE.Mesh(leafGeometry,leafMaterial);
   leaf.scale.set(.25,.075,.055);leaf.position.set(.17*Math.cos(angle)+.04,.17*Math.sin(angle),.57);
   leaf.rotation.order='ZYX';leaf.rotation.z=angle;leaf.rotation.y=.25;tree.add(leaf);
  }
  tree.scale.setScalar(h!);tree.position.set(x!,y!,0);palms.add(tree);
 }
 pond.add(palms);
 let model:THREE.Group|undefined,disposed=false,current:GameState|undefined,requested='';
 const clearWagons=()=>{for(const object of wagons.values())group.remove(object);wagons.clear();journeys.clear();wheels.clear();};
 const loadModel=(url:string)=>{
  if(requested===url)return;
  requested=url;clearWagons();disposeModel();model=undefined;
  new GLTFLoader().load(url,file=>{
   const source=file.scene;source.rotation.x=Math.PI/2;source.updateMatrixWorld(true);
   const box=new THREE.Box3().setFromObject(source),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
   const normalized=new THREE.Group(),pivot=new THREE.Group(),scale=.60/Math.max(size.x,size.y,size.z);
   pivot.add(source);source.position.set(-center.x,-center.y,-box.min.z);
   normalized.add(pivot);if(size.y>size.x)pivot.rotation.z=Math.PI/2;
   normalized.scale.setScalar(scale);
   if(disposed||requested!==url){disposeModel(normalized);return;}
   model=normalized;if(current)sync(current);
  },undefined,error=>{console.error('Could not load transport model',error);});
 };
 const sync=(state:GameState)=>{
  current=state;const trains=state.merchantTrains;group.visible=!!trains;if(!trains)return;
  const ids=new Set(Object.keys(trains.wagons));
  if(known)for(const id of ids)if(!known.has(id))pending.set(id,performance.now());
  known=ids;
  palms.visible=trains.variant==='caravans';
  loadModel(trains.variant==='caravans'?'/assets/transport/caravan-camel.glb':'/assets/cities-knights/models/merchant-cart.glb');
  const tile=state.world.tiles[trains.wateringHoleId];
  if(tile){const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2);pond.position.set(x,y,heightAt(state,x,y)+.05);pond.visible=true;}
  for(const [id,object] of wagons)if(!trains.wagons[id]){group.remove(object);wagons.delete(id);journeys.delete(id);wheels.delete(id);pending.delete(id);}
  if(!model)return;
  for(const wagon of Object.values(trains.wagons)){
   if(wagons.has(wagon.edgeId))continue;
   const a=state.world.nodes[wagon.tail],b=state.world.nodes[wagon.head];if(!a||!b)continue;
   const object=model.clone(true),x=(a.x+b.x)/2,y=(a.y+b.y)/2;
   const heading=Math.atan2(b.y-a.y,b.x-a.x);
   object.position.set(x,y,heightAt(state,x,y)+.055);object.rotation.z=heading+Math.PI;
   group.add(object);wagons.set(wagon.edgeId,object);
   const pivots:THREE.Object3D[]=[];object.traverse(o=>{if(o.name.startsWith('WheelPivot'))pivots.push(o);});wheels.set(wagon.edgeId,pivots);
   const start=pending.get(wagon.edgeId);pending.delete(wagon.edgeId);
   if(start!==undefined){
    const route=createVehicleRoute([{x:a.x,y:a.y},{x,y}]);
    journeys.set(wagon.edgeId,{route,start:performance.now(),heading,duration:vehicleJourneyDuration(route.length),state});
   }
  }
 };
 function disposeModel(target=model){target?.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
 const update=(now:number,reduced:boolean)=>{
  for(const [id,journey] of journeys){
   const object=wagons.get(id);if(!object){journeys.delete(id);continue;}
   const t=reduced?1:Math.max(0,Math.min(1,(now-journey.start)/journey.duration));
   const pose=sampleVehicleJourney(journey.route,t,journey.heading);
   object.position.set(pose.x,pose.y,heightAt(journey.state,pose.x,pose.y)+.055);
   object.rotation.z=pose.heading+Math.PI;
   const scale=model?.scale.x??1;
   for(const wheel of wheels.get(id)??[])wheel.rotation.z=wheelAngle(pose.distance,.2*scale);
   if(t>=1)journeys.delete(id);
  }
 };
 const subjects=()=>group.visible?Array.from(wagons,([id,object])=>({id:'wagon:'+id,label:'Merchant wagon',x:object.position.x,y:object.position.y})):[];
 return {sync,update,subjects,dispose(){disposed=true;scene.remove(group);water.geometry.dispose();water.material.dispose();rim.geometry.dispose();rim.material.dispose();trunkGeometry.dispose();trunkMaterial.dispose();leafGeometry.dispose();leafMaterial.dispose();disposeModel();}};
}
