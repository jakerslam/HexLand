import * as THREE from 'three';

/** Lightweight, Y-up emergency models used only if the authored GLBs fail to load. */
export function createFallbackArchitecture(city:boolean){
 const root=new THREE.Group();
 const plaster=new THREE.MeshStandardMaterial({color:'#d1ad78'});
 const stone=new THREE.MeshStandardMaterial({color:'#89745b'});
 const roof=new THREE.MeshStandardMaterial({color:'#376db6'});roof.name='owner_roof';
 const timber=new THREE.MeshStandardMaterial({color:'#70492e'});
 function box(parent:THREE.Group,x:number,y:number,z:number,w:number,h:number,d:number,material:THREE.Material){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 function house(x:number,z:number,s:number){
  const group=new THREE.Group();group.position.set(x,0,z);group.scale.setScalar(s);root.add(group);
  box(group,0,.035,0,.49,.07,.45,stone);
  box(group,0,.20,0,.43,.29,.39,plaster);
  box(group,0,.13,.199,.09,.16,.014,timber);
  for(const side of [-1,1]){
   const slope=box(group,side*.115,.397,0,.29,.035,.49,roof);
   slope.rotation.z=-side*Math.PI/5;
  }
  box(group,.14,.41,-.10,.065,.14,.065,stone);
 }
 if(city){
  box(root,0,.025,0,1.14,.05,.84,stone);
  house(-.30,-.12,.82);house(.27,-.13,.92);house(-.06,.18,.72);
 }else house(0,0,1);
 return root;
}
