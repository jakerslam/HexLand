import * as THREE from 'three';

/** A small cluster of folded fallen leaves, drawn in a single instanced batch. */
export function createLeafLitterGeometry(){
 const positions:number[]=[],colors:number[]=[];
 const palette=['#85734a','#a18a55','#717044','#b09961'].map(c=>new THREE.Color(c));
 for(let leaf=0;leaf<5;leaf++){
  const angle=leaf*2.39996,cs=Math.cos(angle),sn=Math.sin(angle);
  const cx=cs*.037,cy=sn*.037,length=.024+(leaf%3)*.004,width=.009;
  const point=(x:number,y:number,z:number)=>[cx+x*cs-y*sn,cy+x*sn+y*cs,z];
  const base=point(-length,0,0),tip=point(length,0,.001),mid=point(0,0,.005),left=point(0,width,.001),right=point(0,-width,.001);
  for(const [a,b,c] of [[base,left,mid],[left,tip,mid],[base,mid,right],[mid,tip,right]]){
   positions.push(...a!,...b!,...c!);
   const color=palette[leaf%palette.length]!;
   for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b);
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}
