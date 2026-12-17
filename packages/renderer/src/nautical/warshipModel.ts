import * as THREE from 'three';

/** Stylized, Z-up naval vessel. The bow points toward local -Y. */
export function createWarshipModel(){
 const group=new THREE.Group();group.name='HexLand Warship';
 const geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 const geo=<T extends THREE.BufferGeometry>(g:T)=>{geometries.push(g);return g;};
 const mat=(color:string,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness:.78,metalness,side:THREE.DoubleSide});materials.push(m);return m;};
 const hull=mat('#49302a'),lower=mat('#743e30'),trim=mat('#d2a04c',.18),wood=mat('#966038'),dark=mat('#3c302a'),sail=mat('#eee0b6'),stripe=mat('#9f3430'),rope=mat('#765537');
 const add=(g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
  const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
 };
 const box=(x:number,y:number,z:number,sx:number,sy:number,sz:number,m:THREE.Material)=>add(geo(new THREE.BoxGeometry(sx,sy,sz)),m,x,y,z);
 const rod=(a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material)=>{
  const mesh=add(geo(new THREE.CylinderGeometry(r,r,b.distanceTo(a),7)),m);
  mesh.position.copy(a).add(b).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());return mesh;
 };
 const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
 // Cross-sections narrow sharply at the bow and broaden into a high stern.
 const sections=[[-.70,.008,.15],[-.55,.13,.10],[-.28,.205,.075],[.10,.215,.075],[.39,.17,.12],[.56,.12,.16]];
 const ring=(level:number,m:THREE.Material)=>{
  const p:number[]=[],idx:number[]=[];
  for(const [y,w,top] of sections as [number,number,number][]){
   const profiles=level===0?[[0,-.13],[w*.68,-.075],[w,top-.045]]:[[w,top-.045],[w*1.02,top],[-w*1.02,top],[-w,top-.045]];
   for(const [x,z] of profiles as [number,number][])p.push(x,y,z);
  }
  const count=level===0?3:4;
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<count-1;j++){
   const n=i*count+j;idx.push(n,n+count,n+1,n+1,n+count,n+count+1);
  }
  if(level===0){const half=addSurface(p,idx,m);const mirrored=half.clone();mirrored.scale.x=-1;group.add(mirrored);}
  else addSurface(p,idx,m);
 };
 function addSurface(p:number[],idx:number[],m:THREE.Material){
  const g=geo(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return add(g,m);
 }
 ring(0,lower);ring(1,hull);
 // Deck planks and a raised stern gallery.
 for(let i=-3;i<=3;i++)box(i*.043,-.01,.102,.039,.79,.018,wood);
 box(0,.39,.16,.28,.23,.10,hull);box(0,.39,.217,.30,.25,.025,wood);
 box(0,.515,.19,.25,.018,.09,trim);
 for(const side of [-1,1]){
  for(let i=0;i<sections.length-1;i++){
   const [y,w,z]=sections[i]!,[ny,nw,nz]=sections[i+1]!;
   rod(v(side*w,y,z+.012),v(side*nw,ny,nz+.012),.012,trim);
  }
  // Painted shield panels along the bulwark.
  for(let i=0;i<6;i++){
   const y=-.43+i*.145,x=side*(.19-Math.max(0,y-.12)*.12);
   const shield=add(geo(new THREE.SphereGeometry(1,8,5)),i%2?stripe:trim,x,y,.07);
   shield.scale.set(.018,.046,.052);
  }
 }
 rod(v(0,-.58,.12),v(0,-.83,.24),.024,trim);
 for(const [y,height,width] of [[-.26,.76,.46],[.23,.65,.39]] as const){
  rod(v(0,y,.10),v(0,y,height),.022,dark);
  rod(v(-width/2,y,height-.12),v(width/2,y,height-.12),.014,wood);
  rod(v(0,y,height-.02),v(0,-.60,.14),.005,rope);
  rod(v(0,y,height-.02),v(0,.49,.20),.005,rope);
  // Billowed cloth, divided into painted vertical panels.
  for(let panel=0;panel<5;panel++){
   const p:number[]=[],idx:number[]=[];
   for(let row=0;row<=8;row++)for(let col=0;col<=2;col++){
    const t=(panel+col/2)/5,h=row/8,x=(t-.5)*width*(1-.13*h);
    p.push(x,y-.025-Math.sin(t*Math.PI)*Math.sin(h*Math.PI)*.075,height-.12-h*.32);
    if(row<8&&col<2){const n=row*3+col;idx.push(n,n+1,n+3,n+1,n+4,n+3);}
   }
   addSurface(p,idx,panel===1||panel===3?stripe:sail);
  }
  const flag=addSurface([0,y,height, .17,y+.025,height-.035, 0,y,height-.075],[0,1,2],stripe);
  flag.name='Pennant';
 }
 group.userData.hull={length:1.26,width:.43};
 return {group,dispose(){geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}
