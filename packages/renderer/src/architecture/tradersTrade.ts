import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {GameState,TradeLocation} from '@hexlands/engine';

export function createTradePresentation(scene:THREE.Scene,heightAt:(s:GameState,x:number,y:number)=>number){
 const group=new THREE.Group();group.name='Trading settlements and wagons';scene.add(group);
 const box=new THREE.BoxGeometry(1,1,1),roof=new THREE.ConeGeometry(1,1,4).rotateX(Math.PI/2),round=new THREE.CylinderGeometry(1,1,1,8).rotateX(Math.PI/2),head=new THREE.SphereGeometry(1,8,6);
 const walls=new THREE.MeshStandardMaterial({color:'#bcaa86',roughness:.9}),timber=new THREE.MeshStandardMaterial({color:'#76513b',roughness:.9}),
  roofs=new THREE.MeshStandardMaterial({color:'#547d69',roughness:.8}),gray=new THREE.MeshStandardMaterial({color:'#756b5f',roughness:.9});
 const fixed=new THREE.Group(),moving=new THREE.Group();group.add(fixed,moving);
 const wagons=new Map<string,THREE.Group>(),motions=new Map<string,{from:THREE.Vector3;to:THREE.Vector3;start:number}>();
 let signature='',current:GameState|undefined,model:THREE.Group|undefined,disposed=false;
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
   if(!g){g=model.clone(true);moving.add(g);wagons.set(id,g);g.position.copy(to);}
   else if(g.position.distanceToSquared(to)>.0001){
    const dx=to.x-g.position.x,dy=to.y-g.position.y;g.rotation.z=Math.atan2(dy,dx);
    motions.set(id,{from:g.position.clone(),to,start:performance.now()});
   }
  }
 }
 new GLTFLoader().load('/assets/cities-knights/models/merchant-cart.glb',file=>{
  const source=file.scene;source.rotation.x=Math.PI/2;source.updateMatrixWorld(true);
  const box3=new THREE.Box3().setFromObject(source),size=box3.getSize(new THREE.Vector3()),center=box3.getCenter(new THREE.Vector3());
  const normalized=new THREE.Group(),pivot=new THREE.Group();pivot.add(source);source.position.set(-center.x,-center.y,-box3.min.z);normalized.add(pivot);
  if(size.y>size.x)pivot.rotation.z=Math.PI/2;normalized.scale.setScalar(.55/Math.max(size.x,size.y,size.z));model=normalized;
  if(disposed){disposeModel();return;}signature='';if(current)sync(current);
 });
 function disposeModel(){model?.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
 return {sync,update(now:number,reduced:boolean){
  for(const [id,m] of motions){const g=wagons.get(id);if(!g){motions.delete(id);continue;}
   const t=reduced?1:Math.min(1,(now-m.start)/320),e=t*t*(3-2*t);g.position.lerpVectors(m.from,m.to,e);if(t>=1)motions.delete(id);
  }
 },dispose(){disposed=true;scene.remove(group);[box,roof,round,head].forEach(g=>g.dispose());[walls,timber,roofs,gray].forEach(m=>m.dispose());disposeModel();}};
}
