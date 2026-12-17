import * as THREE from 'three';

/** Two small shared dock lamps, with no per-port dynamic lights. */
export function createPortLanterns(){
 const postGeometry=new THREE.CylinderGeometry(.009,.012,.09,6);
 const glassGeometry=new THREE.BoxGeometry(.032,.032,.038);
 const capGeometry=new THREE.ConeGeometry(.028,.018,4);
 const wood=new THREE.MeshStandardMaterial({color:'#644428',roughness:1});
 const glass=new THREE.MeshBasicMaterial({color:'#ffbd64',transparent:true,opacity:0,depthWrite:false,toneMapped:false});
 const create=()=>{
  const group=new THREE.Group();group.visible=false;
  for(const x of [-.065,.065]){
   const post=new THREE.Mesh(postGeometry,wood);post.position.set(x,.16,.10);
   const lamp=new THREE.Mesh(glassGeometry,glass);lamp.position.set(x,.16,.16);
   const cap=new THREE.Mesh(capGeometry,wood);cap.rotation.x=Math.PI/2;cap.position.set(x,.16,.187);
   group.add(post,lamp,cap);
  }
  return group;
 };
 const update=(strength:number)=>{glass.opacity=Math.max(0,Math.min(1,strength));};
 const dispose=()=>{postGeometry.dispose();glassGeometry.dispose();capGeometry.dispose();wood.dispose();glass.dispose();};
 return {create,update,dispose};
}
