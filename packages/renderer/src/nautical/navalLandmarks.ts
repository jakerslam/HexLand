import * as THREE from 'three';
import type {GameState} from '@hexlands/engine';
import {loadSeafarersAsset} from '../architecture/seafarersAssets';

export function createNavalLandmarks(){
 const group=new THREE.Group(),forts=new Map<string,THREE.Group>(),fleet=new THREE.Group();
 group.add(fleet);fleet.visible=false;
 let requestedFleet=false,disposed=false,initialized=false;
 const target=new THREE.Vector3();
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
  }
  for(const [id,obj] of forts)if(!active.has(id)){group.remove(obj);forts.delete(id);}
  const tile=Object.values(naval.fortresses).some(f=>f.remaining>0)?s.world.tiles[naval.fleetPath[naval.fleetIndex]??'']:undefined;
  fleet.visible=!!tile;
  if(tile){target.set(1.5*tile.q,Math.sqrt(3)*(tile.r+tile.q/2),-.12);if(!initialized){fleet.position.copy(target);initialized=true;}}
  if(!requestedFleet){requestedFleet=true;void loadSeafarersAsset('pirate').then(asset=>{if(!disposed){asset.scale.multiplyScalar(.8);fleet.add(asset);}}).catch(()=>{});}
 }
 function update(delta:number,reduceMotion:boolean){
  if(!fleet.visible)return;
  const direction=target.clone().sub(fleet.position);
  if(direction.lengthSq()>.0001){
   const angle=Math.atan2(direction.y,direction.x)+Math.PI/2;
   const difference=Math.atan2(Math.sin(angle-fleet.rotation.z),Math.cos(angle-fleet.rotation.z));
   fleet.rotation.z+=difference*(reduceMotion?1:Math.min(1,delta*3));
   fleet.position.lerp(target,reduceMotion?1:Math.min(1,delta*2));
  }
 }
 return {group,sync,update,dispose(){disposed=true;forts.clear();group.clear();}};
}
