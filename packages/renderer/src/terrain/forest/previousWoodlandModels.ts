import * as THREE from 'three';
import {TREE_DIMENSIONS,type TreeAge,type TreeSpecies} from './vegetationPlacement';

/** Original low-poly botanical models in board coordinates. All parts share one
 * vertex-colored mesh per species and age, suitable for instancing. */
export function createPreviousWoodlandTree(species:TreeSpecies,age:TreeAge){
 const positions:number[]=[],colors:number[]=[],normals:number[]=[];
 const dimensions=TREE_DIMENSIONS[species][age],h=dimensions.height,r=dimensions.radius,tr=dimensions.trunkRadius;
 let state=({oak:17,pine:41,birch:83}[species]+{young:2,established:11,mature:29}[age])*919;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const bark=new THREE.Color(species==='birch'?'#e4d7ad':species==='pine'?'#795338':'#805334');
 const leaf=new THREE.Color(species==='birch'?'#96ad47':species==='pine'?'#39744b':'#598b36');
 const vertex=(p:THREE.Vector3,n:THREE.Vector3,c:THREE.Color,k:number)=>{positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);colors.push(c.r*k,c.g*k,c.b*k);};
 const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
 const face=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,col:THREE.Color,shade:number)=>{
  const n=new THREE.Vector3().subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a)).normalize();
  vertex(a,n,col,shade);vertex(b,n,col,shade);vertex(c,n,col,shade);
 };
 function tube(path:THREE.Vector3[],radii:number[],col:THREE.Color,sides=7){
  const rings=path.map((p,i)=>{const tangent=new THREE.Vector3().subVectors(path[Math.min(path.length-1,i+1)]!,path[Math.max(0,i-1)]!).normalize();
   const axis=Math.abs(tangent.z)>.9?V(1,0,0):V(0,0,1),u=new THREE.Vector3().crossVectors(tangent,axis).normalize(),v=new THREE.Vector3().crossVectors(tangent,u).normalize();
   return Array.from({length:sides},(_,j)=>p.clone().addScaledVector(u,Math.cos(j*2*Math.PI/sides)*radii[i]!).addScaledVector(v,Math.sin(j*2*Math.PI/sides)*radii[i]!));});
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++){const k=(j+1)%sides,shade=.73+.19*i/Math.max(1,rings.length-1)+(j%3)*.065;
   face(rings[i]![j]!,rings[i]![k]!,rings[i+1]![k]!,col,shade);face(rings[i]![j]!,rings[i+1]![k]!,rings[i+1]![j]!,col,shade);}
 }
 const bend=(random()-.5)*r*.38;
 tube([V(0,0,0),V(0,0,h*.09),V(bend,0,h*.38),V(bend*.6,r*.08,h*.74)],[tr*1.65,tr,tr*.76,tr*.32],bark);
 const rootCount=age==='young'?3:5;
 for(let i=0;i<rootCount;i++){const a=i*Math.PI*2/rootCount+random()*.45,reach=tr*(1.25+random()*1.15);
  tube([V(Math.cos(a)*reach,Math.sin(a)*reach,Math.max(.008,tr*.12+.002)),V(Math.cos(a)*tr,Math.sin(a)*tr,h*.045),V(0,0,h*.12)],[tr*.12,tr*.43,tr*.62],bark,5);}
 // Smooth, irregular foliage clumps with shaded undersides.
 const ico=new THREE.IcosahedronGeometry(1,0),p=ico.getAttribute('position');
 function clump(center:THREE.Vector3,scale:THREE.Vector3,angle:number,tone:number){
  const cs=Math.cos(angle),sn=Math.sin(angle),salt=random()*8;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),noise=1+.095*Math.sin(x*9+y*5+salt)*Math.cos(z*7-y*4);
   const lx=x*scale.x*noise,ly=y*scale.y*noise,point=V(center.x+lx*cs-ly*sn,center.y+lx*sn+ly*cs,center.z+z*scale.z*noise);
   const nx=x/scale.x,ny=y/scale.y,nz=z/scale.z,normal=V(nx*cs-ny*sn,nx*sn+ny*cs,nz).normalize();
   vertex(point,normal,leaf,tone*(.66+.32*(z+1)/2+.07*Math.sin(x*5+y*4+salt)));
  }
 }
 if(species==='pine'){
  const tiers=age==='young'?3:age==='mature'?5:4;
  // Each whorl consists of individual drooping, ridged boughs. Their gaps
  // reveal the trunk and keep the silhouette from becoming stacked cones.
  for(let level=0;level<tiers;level++){
   const t=level/tiers,z=h*(.30+t*.62),reach=r*(1-t*.73),branches=level===tiers-1?4:6;
   for(let j=0;j<branches;j++){
    const a=j*Math.PI*2/branches+level*1.37+random()*.3,rr=reach*(.78+random()*.29),cs=Math.cos(a),sn=Math.sin(a);
    const pt=(along:number,side:number,height:number)=>V(cs*along-sn*side,sn*along+cs*side,height);
    const base=pt(rr*.06,0,z+h*.105),ridge=pt(rr*.54,0,z+h*.045),tip=pt(rr*1.13,0,z-h*.055);
    const left=pt(rr*.58,rr*.40,z-h*.015),right=pt(rr*.58,-rr*.40,z-h*.015);
    const leftTip=pt(rr*.92,rr*.20,z-h*.055),rightTip=pt(rr*.92,-rr*.20,z-h*.055);
    const tone=.89+random()*.17;
    face(base,left,ridge,leaf,tone*.87);face(base,ridge,right,leaf,tone);
    face(left,leftTip,ridge,leaf,tone*.9);face(leftTip,tip,ridge,leaf,tone);
    face(ridge,tip,rightTip,leaf,tone*1.05);face(ridge,rightTip,right,leaf,tone*.95);
    face(base,right,left,leaf,tone*.61);face(left,right,tip,leaf,tone*.65);
    if(level<2&&age!=='young')tube([V(bend*.5,0,z+h*.04),pt(rr*.8,0,z-h*.025)],[tr*.23,tr*.045],bark,5);
   }
  }
  const top=V(bend*.5,0,h*1.03);
  for(let j=0;j<7;j++){
   const a=j*Math.PI*2/7,b=(j+1)*Math.PI*2/7;
   face(V(Math.cos(a)*r*.26,Math.sin(a)*r*.26,h*.83),V(Math.cos(b)*r*.26,Math.sin(b)*r*.26,h*.83),top,leaf,.9+(j%3)*.07);
  }
 }else{
  const count=age==='young'?3:age==='mature'?7:5;
  for(let i=0;i<count;i++){
   const a=i*2.39996+random()*.35,reach=r*(.48+random()*.35),z=h*(.63+random()*.19);
   const end=V(Math.cos(a)*reach,Math.sin(a)*reach,z);
   tube([V(bend*.7,0,h*(.32+i/count*.2)),V(end.x*.6,end.y*.6,z-h*.12),end],[tr*.53,tr*.29,tr*.09],bark,5);
   const s=r*(species==='birch'?.38:.46);
   clump(end,V(s*(.9+random()*.25),s,s*(species==='birch'?1.35:.64)),a,.88+random()*.19);
   if(age!=='young')clump(V(end.x*1.15,end.y*1.15,z+h*.045),V(s*.64,s*.60,s*.42),a,1.04);
   for(let spray=0;spray<3;spray++){
    const direction=a+(spray-1)*1.12,px=end.x+Math.cos(direction)*s*.72,py=end.y+Math.sin(direction)*s*.72;
    clump(V(px,py,z+(random()-.3)*s*.5),V(s*.38,s*.27,s*.28),direction,.94+random()*.18);
   }
  }
  clump(V(bend*.6,0,h*.88),V(r*.52,r*.50,h*.105),0,1.08);
  // Birch bark's dark horizontal lenticels.
  if(species==='birch')for(let i=0;i<9;i++){
   const a=random()*Math.PI*2,z=h*(.08+random()*.44),x=bend*z/h+Math.cos(a)*tr*.9,y=Math.sin(a)*tr*.9;
   tube([V(x-Math.sin(a)*tr*.55,y+Math.cos(a)*tr*.55,z),V(x+Math.sin(a)*tr*.55,y-Math.cos(a)*tr*.55,z)],[tr*.11,tr*.06],new THREE.Color('#665d4b'),4);
  }
 }
 ico.dispose();
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.computeBoundingSphere();return geometry;
}
