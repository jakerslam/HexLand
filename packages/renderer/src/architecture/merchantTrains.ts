import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {GameState} from '@hexlands/engine';

export function createMerchantTrainPresentation(scene:THREE.Scene,heightAt:(state:GameState,x:number,y:number)=>number){
 const group=new THREE.Group();group.name='Merchant trains';scene.add(group);
 const wagons=new Map<string,THREE.Group>();
 const water=new THREE.Mesh(new THREE.CircleGeometry(.57,28),new THREE.MeshStandardMaterial({color:'#60a7ae',roughness:.26,metalness:.12}));
 const rim=new THREE.Mesh(new THREE.RingGeometry(.56,.64,28),new THREE.MeshStandardMaterial({color:'#af986a',roughness:1}));
 const pond=new THREE.Group();pond.add(water,rim);pond.visible=false;group.add(pond);
 let model:THREE.Group|undefined,disposed=false,current:GameState|undefined;
 const sync=(state:GameState)=>{
  current=state;const trains=state.merchantTrains;group.visible=!!trains;if(!trains)return;
  const tile=state.world.tiles[trains.wateringHoleId];
  if(tile){const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2);pond.position.set(x,y,heightAt(state,x,y)+.05);pond.visible=true;}
  for(const [id,object] of wagons)if(!trains.wagons[id]){group.remove(object);wagons.delete(id);}
  if(!model)return;
  for(const wagon of Object.values(trains.wagons)){
   if(wagons.has(wagon.edgeId))continue;
   const a=state.world.nodes[wagon.tail],b=state.world.nodes[wagon.head];if(!a||!b)continue;
   const object=model.clone(true),x=(a.x+b.x)/2,y=(a.y+b.y)/2;
   object.position.set(x,y,heightAt(state,x,y)+.055);object.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);
   group.add(object);wagons.set(wagon.edgeId,object);
  }
 };
 new GLTFLoader().load('/assets/cities-knights/models/merchant-cart.glb',file=>{
  const source=file.scene;source.rotation.x=Math.PI/2;source.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(source),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  const normalized=new THREE.Group(),pivot=new THREE.Group(),scale=.60/Math.max(size.x,size.y,size.z);
  pivot.add(source);source.position.set(-center.x,-center.y,-box.min.z);
  normalized.add(pivot);if(size.y>size.x)pivot.rotation.z=Math.PI/2;
  normalized.scale.setScalar(scale);model=normalized;
  if(disposed){disposeModel();return;}if(current)sync(current);
 });
 function disposeModel(){model?.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
 return {sync,dispose(){disposed=true;scene.remove(group);water.geometry.dispose();water.material.dispose();rim.geometry.dispose();rim.material.dispose();disposeModel();}};
}
