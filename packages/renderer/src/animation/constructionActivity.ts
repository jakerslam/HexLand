import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {GameState} from '@hexlands/engine';
import {buildingBaseHeight,terrainSurfaceHeight} from '../terrain/terrainPlacement';

let timberRequest:Promise<THREE.Group>|undefined;
function loadTimber(){
 if(!timberRequest)timberRequest=new GLTFLoader().loadAsync('/assets/environment/construction-timber.glb').then(asset=>asset.scene).catch(error=>{timberRequest=undefined;throw error;});
 return timberRequest;
}

/** Short-lived visual scaffolding and dust. The game command is already complete. */
export function createConstructionActivity(scene:THREE.Scene){
 const timber=new THREE.MeshStandardMaterial({color:'#9e6f43',roughness:1});
 const dustMaterial=new THREE.MeshBasicMaterial({color:'#c9b28a',transparent:true,opacity:.4,depthWrite:false});
 const beam=new THREE.BoxGeometry(1,1,1),dustGeometry=new THREE.IcosahedronGeometry(1,0);
 type Site={group:THREE.Group;dust:THREE.Mesh[];started:number};
 const sites:Site[]=[];let disposed=false;
 const create=()=>{
  const group=new THREE.Group();
  const bar=(a:THREE.Vector3,b:THREE.Vector3,width:number)=>{
   const mesh=new THREE.Mesh(beam,timber),direction=b.clone().sub(a);
   mesh.position.copy(a).addScaledVector(direction,.5);mesh.scale.set(width,width,direction.length());
   mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),direction.normalize());group.add(mesh);
  };
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(let i=0;i<4;i++){
   const [x,y]=corners[i]!,[nx,ny]=corners[(i+1)%4]!,a=new THREE.Vector3(x!*.34,y!*.34,0),b=new THREE.Vector3(nx!*.34,ny!*.34,0);
   bar(a,a.clone().setZ(.52),.021);
   for(const z of [.18,.38,.5])bar(a.clone().setZ(z),b.clone().setZ(z),.018);
   bar(a.clone().setZ(.04),b.clone().setZ(.35),.013);
  }
  scene.add(group);
  // The Blender asset is shared across sites. The timber remains available
  // in the cache after a site is recycled.
  void loadTimber().then(model=>{
   if(disposed)return;
   const stack=model.clone(true);stack.rotation.x=Math.PI/2;stack.scale.setScalar(.15);
   stack.position.set(.43,-.22,.01);group.add(stack);
  }).catch(()=>{});
  const dust=Array.from({length:6},()=>{const m=new THREE.Mesh(dustGeometry,dustMaterial);group.add(m);return m;});
  const site={group,dust,started:-Infinity};sites.push(site);return site;
 };
 const enqueue=(state:GameState,nodeId:string,now:number,displaySite?:{x:number;y:number})=>{
  const node=state.world.nodes[nodeId],structure=state.structures[nodeId];if(!node||!structure)return;
  const site=sites.find(s=>now-s.started>1.7)??(sites.length<4?create():null);if(!site)return;
  site.started=now;
  if(displaySite){
   const z=terrainSurfaceHeight(state.world,displaySite.x,displaySite.y,node.adjacentTileIds,state.structures);
   site.group.position.set(displaySite.x,displaySite.y,z+.025);site.group.scale.setScalar(.32);
  }else{
   site.group.position.set(node.x,node.y,buildingBaseHeight(state.world,nodeId,state.structures)+.015);
   site.group.scale.setScalar(structure.level===2?1.2:.9);
  }
  site.group.visible=true;
 };
 const update=(now:number)=>{
  for(const site of sites){
   const t=(now-site.started)/1.7;site.group.visible=t>=0&&t<1;if(!site.group.visible)continue;
   // Scaffolding rises quickly, then sinks back into the site as work ends.
   const envelope=Math.min(1,t*9,(1-t)*5);
   for(const child of site.group.children)if(!site.dust.includes(child as THREE.Mesh))child.visible=envelope>.15;
   for(const [i,particle] of site.dust.entries()){
    const p=(t*2+i/6)%1,angle=i*2.399;
    particle.position.set(Math.cos(angle)*(.25+p*.17),Math.sin(angle)*(.25+p*.17),.02+p*.15);
    particle.scale.setScalar(.012*(1-p)*envelope);
   }
  }
 };
 const dispose=()=>{disposed=true;for(const site of sites)scene.remove(site.group);beam.dispose();dustGeometry.dispose();timber.dispose();dustMaterial.dispose();};
 return {enqueue,update,dispose};
}
