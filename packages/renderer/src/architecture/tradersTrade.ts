import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {GameState,TradeLocation} from '@hexlands/engine';
import {attachDraftHorse} from '../animation/vehicleVisual';
import {createVehicleRoute,sampleVehicleJourney,vehicleJourneyDuration,wheelAngle,type VehicleRoute} from '../animation/vehicleMotion';

export function createTradePresentation(scene:THREE.Scene,heightAt:(s:GameState,x:number,y:number)=>number){
 const group=new THREE.Group();group.name='Trading settlements and wagons';scene.add(group);
 const box=new THREE.BoxGeometry(1,1,1),roof=new THREE.ConeGeometry(1,1,4).rotateX(Math.PI/2),round=new THREE.CylinderGeometry(1,1,1,8).rotateX(Math.PI/2),head=new THREE.SphereGeometry(1,8,6);
 const walls=new THREE.MeshStandardMaterial({color:'#bcaa86',roughness:.9}),timber=new THREE.MeshStandardMaterial({color:'#76513b',roughness:.9}),
  roofs=new THREE.MeshStandardMaterial({color:'#547d69',roughness:.8}),gray=new THREE.MeshStandardMaterial({color:'#756b5f',roughness:.9});
 const fixed=new THREE.Group(),moving=new THREE.Group();group.add(fixed,moving);
 const wagons=new Map<string,THREE.Group>(),motions=new Map<string,{route:VehicleRoute;to:THREE.Vector3;start:number;duration:number;heading:number;baseDistance:number}>();
 const wheelPivots=new WeakMap<THREE.Object3D,THREE.Object3D[]>();
 let signature='',current:GameState|undefined,model:THREE.Group|undefined,disposed=false;
 let horseSource:THREE.Group|undefined,horseClips:THREE.AnimationClip[]=[];
 const horses=new Map<string,ReturnType<typeof attachDraftHorse>>();
 const attachHorse=(id:string,g:THREE.Group)=>{
  if(!horseSource||horses.has(id))return;
  const mount=g.getObjectByName('DraftHorseMount');if(!mount)return;
  horses.set(id,attachDraftHorse(mount as THREE.Group,horseSource,horseClips));
 };
 function add(parent:THREE.Group,geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,a:number,b:number,c:number){
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(a,b,c);m.castShadow=true;m.receiveShadow=true;parent.add(m);
 }
 function sync(state:GameState){
  current=state;const t=state.tradersTrade;if(!t){group.visible=false;return;}group.visible=true;
  if(!fixed.children.length){
   for(const [name,id] of Object.entries(t.locations) as [TradeLocation,string][]){
    const tile=state.world.tiles[id]!,x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2),g=new THREE.Group();
    g.position.set(x,y,heightAt(state,x,y)+.035);fixed.add(g);
    add(g,box,timber,0,0,.03,.72,.63,.06);
    add(g,box,walls,0,0,.22,.38,.33,.34);
    add(g,roof,roofs,0,0,.44,.33,.30,.23);
    if(name==='castle')for(const dx of [-.27,.27]){
     add(g,round,walls,dx,0,.24,.10,.10,.38);add(g,roof,roofs,dx,0,.47,.14,.14,.18);
    }else for(const dx of [-.25,.25]){
     add(g,box,timber,dx,-.19,.13,.13,.14,.17);add(g,box,walls,dx,-.19,.23,.11,.12,.05);
    }
   }
  }
  const key=JSON.stringify([t.barbarians,Object.values(t.wagons).map(w=>w.nodeId),state.players.map(p=>p.color)]);
  if(key===signature)return;signature=key;
  const old=group.getObjectByName('barbarians');if(old){group.remove(old);}
  const barbarians=new THREE.Group();barbarians.name='barbarians';group.add(barbarians);
  for(const edgeId of Object.values(t.barbarians)){
   const e=state.world.connections[edgeId]!,a=state.world.nodes[e.fromNodeId]!,b=state.world.nodes[e.toNodeId]!,x=(a.x+b.x)/2,y=(a.y+b.y)/2,g=new THREE.Group();
   g.position.set(x,y,heightAt(state,x,y)+.05);barbarians.add(g);
   add(g,round,gray,0,0,.10,.08,.08,.18);add(g,head,gray,0,0,.22,.07,.07,.07);
  }
  if(!model)return;
  for(const [id,w] of Object.entries(t.wagons)){
   const node=state.world.nodes[w.nodeId];if(!node)continue;
   const to=new THREE.Vector3(node.x,node.y,heightAt(state,node.x,node.y)+.055);
   let g=wagons.get(id);
   if(!g){g=model.clone(true);moving.add(g);wagons.set(id,g);attachHorse(id,g);g.position.copy(to);g.rotation.z=Math.PI;g.userData.distance=0;g.userData.destination=to.clone();const pivots:THREE.Object3D[]=[];g.traverse(o=>{if(o.name.startsWith('WheelPivot'))pivots.push(o);});wheelPivots.set(g,pivots);}
   else if(!(g.userData.destination as THREE.Vector3|undefined)?.equals(to)){
    const route=createVehicleRoute([{x:g.position.x,y:g.position.y},{x:to.x,y:to.y}]);
    motions.set(id,{route,to,start:performance.now(),duration:vehicleJourneyDuration(route.length),
     heading:g.rotation.z-Math.PI,baseDistance:g.userData.distance??0});
    g.userData.destination=to.clone();
   }
  }
 }
 new GLTFLoader().load('/assets/cities-knights/models/merchant-cart.glb',file=>{
  const source=file.scene;source.rotation.x=Math.PI/2;source.updateMatrixWorld(true);
  const box3=new THREE.Box3().setFromObject(source),size=box3.getSize(new THREE.Vector3()),center=box3.getCenter(new THREE.Vector3());
  const normalized=new THREE.Group(),pivot=new THREE.Group();pivot.add(source);source.position.set(-center.x,-center.y,-box3.min.z);normalized.add(pivot);
  const mount=new THREE.Group();mount.name='DraftHorseMount';mount.rotation.x=Math.PI/2;mount.position.copy(source.position);pivot.add(mount);
  if(size.y>size.x)pivot.rotation.z=Math.PI/2;normalized.scale.setScalar(.55/Math.max(size.x,size.y,size.z));model=normalized;
  if(disposed){disposeModel();return;}signature='';if(current)sync(current);
 });
 new GLTFLoader().load('/assets/cities-knights/models/horse-batched.glb',file=>{
  if(disposed){disposeAsset(file.scene);return;}
  horseSource=file.scene;horseClips=file.animations;for(const [id,g] of wagons)attachHorse(id,g);
 });
 function disposeAsset(root:THREE.Object3D){const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>();
  root.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});
  gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());
 }
 function disposeModel(){model?.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
 return {sync,update(now:number,reduced:boolean){
  for(const [id,m] of motions){const g=wagons.get(id);if(!g){motions.delete(id);continue;}
   const t=reduced?1:Math.max(0,Math.min(1,(now-m.start)/m.duration));
   const pose=sampleVehicleJourney(m.route,t,m.heading);
   g.position.set(pose.x,pose.y,current?heightAt(current,pose.x,pose.y)+.055:m.to.z);
   g.rotation.z=pose.heading+Math.PI;
   const distance=m.baseDistance+pose.distance;g.userData.distance=distance;
   // The GLB wheel pivots are in the model's original, unscaled units.
   const normalizedScale=model?.scale.x??1;
   for(const wheel of wheelPivots.get(g)??[])wheel.rotation.z=wheelAngle(distance,.20*normalizedScale);
   horses.get(id)?.seek(distance,normalizedScale);
   if(t>=1){horses.get(id)?.rest();motions.delete(id);}
  }
 },dispose(){disposed=true;scene.remove(group);[box,roof,round,head].forEach(g=>g.dispose());[walls,timber,roofs,gray].forEach(m=>m.dispose());horses.forEach(h=>h.dispose());if(horseSource)disposeAsset(horseSource);disposeModel();}};
}
