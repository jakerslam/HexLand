import * as THREE from 'three';

/** Sparse, soft ribbons make wind direction legible at miniature scale. */
export function createWindGusts(bounds:{minX:number;maxX:number;minY:number;maxY:number}){
 const group=new THREE.Group();
 group.name='WindGusts';
 const segments=18,positions=new Float32Array((segments+1)*2*3);
 const colors=new Float32Array((segments+1)*2*4),indices:number[]=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments,alpha=Math.sin(Math.PI*t)**1.6;
  for(let side=0;side<2;side++)colors.set([.83,.93,.91,alpha],(i*2+side)*4);
  if(i<segments){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.BufferAttribute(colors,4));
 geometry.setIndex(indices);
 const position=geometry.getAttribute('position');
 for(let i=0;i<=segments;i++){
  const t=i/segments,curve=Math.sin(t*Math.PI)*.16,width=Math.sin(t*Math.PI)*.026;
  position.setXYZ(i*2,(t-.5)*1.65,curve-width,0);
  position.setXYZ(i*2+1,(t-.5)*1.65,curve+width,0);
 }
 const gusts=Array.from({length:13},(_,i)=>{
  const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.frustumCulled=false;
  group.add(mesh);
  return {mesh,material,phase:i*2.399963,offset:((i*0.61803398875)%1)-.5};
 });
 const cx=(bounds.minX+bounds.maxX)/2,cy=(bounds.minY+bounds.maxY)/2;
 const span=Math.max(bounds.maxX-bounds.minX,bounds.maxY-bounds.minY)+5;
 return {group,update(time:number,direction:number,strength:number,paused:boolean){
  group.visible=!paused&&strength>0;
  if(!group.visible)return;
  const dx=Math.cos(direction),dy=Math.sin(direction);
  for(const {mesh,material,phase,offset} of gusts){
   const cycle=(time*(.085+Math.max(0,strength)*.045)+phase*.15915494)%1;
   const along=(cycle-.5)*span*1.55;
   const across=offset*span*1.3;
   mesh.position.set(cx+dx*along-dy*across,cy+dy*along+dx*across,.65+.3*Math.sin(phase));
   mesh.rotation.z=direction;
   material.opacity=Math.sin(Math.PI*cycle)**2*.32*Math.min(1.5,strength);
  }
 },dispose(){geometry.dispose();for(const g of gusts)g.material.dispose();group.removeFromParent();}};
}
