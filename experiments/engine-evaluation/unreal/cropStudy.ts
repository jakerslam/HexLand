import * as THREE from 'three';
import {FARMLAND_PALETTE as palette} from '../../../packages/renderer/src/terrain/farmland/farmlandPalette';

/** Compact near-view ears with offset kernels and leaves, in the shared world axes. */
export function createWheatStudyGeometry(){
 const positions:number[]=[],colors:number[]=[];
 const stem=new THREE.Color(palette.stem),leaf=new THREE.Color(palette.leaf);
 const grain=new THREE.Color(palette.grain),light=new THREE.Color(palette.grainLight),shade=new THREE.Color(palette.grainShade);
 type P=[number,number,number];
 function tri(a:P,b:P,c:P,color:THREE.Color){
  for(const p of [a,b,c]){positions.push(...p);colors.push(color.r,color.g,color.b);}
 }
 function kernel(x:number,y:number,z:number,side:number,color:THREE.Color){
  const base:P=[x,y,z-.012],tip:P=[x+side*.009,y,z+.012];
  const left:P=[x+side*.005-.004,y-.003,z],right:P=[x+side*.005+.004,y+.003,z];
  const front:P=[x+side*.005,y-.004,z+.002];
  tri(base,left,front,color);tri(base,front,right,color);tri(left,tip,front,light);tri(front,tip,right,color);
 }
 for(const [i,x] of [-.048,-.016,.016,.048].entries()){
  const y=(i%2?1:-1)*.009,top=.29+(i===1?.018:0);
  tri([x-.004,y,.012],[x+.004,y,.012],[x+.003,y,top],stem);
  tri([x-.004,y,.012],[x+.003,y,top],[x-.002,y,top],stem);
  tri([x,y-.004,.012],[x,y+.004,.012],[x,y,top],stem);
  for(const side of [-1,1]){
   const z=.065+(i%3)*.015;
   tri([x,y,z],[x+side*.024,y-.004,z+.038],[x+side*.06,y+side*.012,z+.073],leaf);
   tri([x,y,z],[x+side*.06,y+side*.012,z+.073],[x+side*.022,y+.005,z+.024],leaf);
  }
  for(let k=0;k<5;k++){
   const side=k%2?1:-1,z=top-.067+k*.014;
   kernel(x,y,z,side,k%3===0?light:grain);
   if(k<4)kernel(x,y+.003,z+.004,-side,shade);
  }
  tri([x-.002,y,top-.01],[x+.002,y,top-.01],[x+.005,y,top+.021],light);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 return g;
}
