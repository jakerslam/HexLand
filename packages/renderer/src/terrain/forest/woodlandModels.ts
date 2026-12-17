import * as THREE from 'three';
import {TREE_DIMENSIONS,type TreeAge,type TreeSpecies} from './vegetationPlacement';

/** Original low-poly botanical models in board coordinates. All parts share one
 * vertex-colored mesh per species and age, suitable for instancing. */
export function createWoodlandTree(species:TreeSpecies,age:TreeAge,detail:'full'|'distance'='full'){
 const positions:number[]=[],colors:number[]=[],normals:number[]=[],surfaces:number[]=[],surfaceUvs:number[]=[];
 let surface=0;
 const dimensions=TREE_DIMENSIONS[species][age],h=dimensions.height,r=dimensions.radius,tr=dimensions.trunkRadius;
 let state=({oak:17,pine:41,birch:83}[species]+{young:2,established:11,mature:29}[age])*919;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const bark=new THREE.Color(species==='birch'?'#e4d7ad':species==='pine'?'#795338':'#805334');
 const leaf=new THREE.Color(species==='birch'?'#96ad47':species==='pine'?'#39744b':'#598b36');
 const vertex=(p:THREE.Vector3,n:THREE.Vector3,c:THREE.Color,k:number,uv?:number[])=>{positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);colors.push(c.r*k,c.g*k,c.b*k);surfaces.push(surface);surfaceUvs.push(uv?.[0]??p.x,uv?.[1]??p.z);};
 const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
 const face=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,col:THREE.Color,shade:number,uv?:number[][])=>{
  const n=new THREE.Vector3().subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a)).normalize();
  vertex(a,n,col,shade,uv?.[0]);vertex(b,n,col,shade,uv?.[1]);vertex(c,n,col,shade,uv?.[2]);
 };
 function tube(path:THREE.Vector3[],radii:number[],col:THREE.Color,sides=7){
  const rings=path.map((p,i)=>{const tangent=new THREE.Vector3().subVectors(path[Math.min(path.length-1,i+1)]!,path[Math.max(0,i-1)]!).normalize();
   const axis=Math.abs(tangent.z)>.9?V(1,0,0):V(0,0,1),u=new THREE.Vector3().crossVectors(tangent,axis).normalize(),v=new THREE.Vector3().crossVectors(tangent,u).normalize();
   return Array.from({length:sides},(_,j)=>p.clone().addScaledVector(u,Math.cos(j*2*Math.PI/sides)*radii[i]!).addScaledVector(v,Math.sin(j*2*Math.PI/sides)*radii[i]!));});
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++){const k=(j+1)%sides,shade=.73+.19*i/Math.max(1,rings.length-1)+(j%3)*.065;
   const u=j/sides,un=(j+1)/sides,v=i*.32,vn=(i+1)*.32;
   face(rings[i]![j]!,rings[i]![k]!,rings[i+1]![k]!,col,shade,[[u,v],[un,v],[un,vn]]);
   face(rings[i]![j]!,rings[i+1]![k]!,rings[i+1]![j]!,col,shade,[[u,v],[un,vn],[u,vn]]);}
 }
 const bend=(random()-.5)*r*.38;
 tube([V(0,0,0),V(0,0,h*.09),V(bend,0,h*.38),V(bend*.6,r*.08,h*.74)],[tr*1.65,tr,tr*.76,tr*.32],bark);
 const rootCount=age==='young'?3:5;
 for(let i=0;i<rootCount;i++){const a=i*Math.PI*2/rootCount+random()*.45,reach=tr*(1.25+random()*1.15);
  tube([V(Math.cos(a)*reach,Math.sin(a)*reach,Math.max(.008,tr*.12+.002)),V(Math.cos(a)*tr,Math.sin(a)*tr,h*.045),V(0,0,h*.12)],[tr*.12,tr*.43,tr*.62],bark,5);}
 // Rounded, asymmetric crown lobes are overlaid with small folded leaf sprays.

 function clump(center:THREE.Vector3,scale:THREE.Vector3,angle:number,tone:number,small=false){
  const cs=Math.cos(angle),sn=Math.sin(angle),salt=random()*8;
  const transform=(x:number,y:number,z:number)=>{
   const noise=1+.13*Math.sin(x*8+y*5+salt)*Math.cos(z*6-y*3)+.055*Math.cos(y*15+z*9);
   const lx=x*scale.x*noise,ly=y*scale.y*noise;
   return V(center.x+lx*cs-ly*sn,center.y+lx*sn+ly*cs,center.z+z*scale.z*noise);
  };
  // Scalloped, overlapping foliage shelves form a continuous crown.
  const segments=detail==='distance'?7:small?8:12,profile=small||detail==='distance'?[[-.55,.3],[0,1],[.85,.08]]:[[-.65,.25],[-.20,.91],[.12,1],[.66,.58],[.94,.035]];
  const rings=profile.map(([height,radius],row)=>Array.from({length:segments},(_,j)=>{
   const a=j*Math.PI*2/segments,scallop=1+.15*Math.sin(a*5+salt)+.09*Math.cos(a*3-salt);
   const x=Math.cos(a)*radius!*scallop,y=Math.sin(a)*radius!*scallop,z=height!+.10*radius!*Math.sin(a*5+salt);
   const point=transform(x,y,z);
   const normal=V((x*cs-y*sn)*.6,(x*sn+y*cs)*.6,row===0?-.55:row===1?.15:1).normalize();
   return {point,normal,shade:tone*(.64+row/(profile.length-1)*.38+.035*Math.sin(a*4+salt))};
  }));
  for(let row=0;row<rings.length-1;row++)for(let j=0;j<segments;j++){
   const n=(j+1)%segments,a=rings[row]![j]!,b=rings[row]![n]!,c=rings[row+1]![n]!,d=rings[row+1]![j]!;
   for(const v of [a,b,c,a,c,d])vertex(v.point,v.normal,leaf,v.shade);
  }
  // Small folded leaves interrupt the outline and catch light on the crown.
  for(let spray=0;spray<(small?0:species==='birch'?4:5);spray++){
   const az=random()*Math.PI*2,zz=-.35+random()*1.3,rad=Math.sqrt(1-zz*zz);
   const origin=transform(Math.cos(az)*rad,Math.sin(az)*rad,zz);
   for(let l=-1;l<=1;l++){
    const direction=az+angle+l*.72,len=Math.min(scale.x,scale.y)*(.16+random()*.13);
    const dx=Math.cos(direction)*len,dy=Math.sin(direction)*len;
    const tip=origin.clone().add(V(dx,dy,len*.36)),mid=origin.clone().add(V(dx*.5,dy*.5,len*.24));
    const left=mid.clone().add(V(-dy*.29,dx*.29,-len*.11)),right=mid.clone().add(V(dy*.29,-dx*.29,-len*.11));
    if(detail==='full'){
     face(origin,left,mid,leaf,tone*.98);face(left,tip,mid,leaf,tone*1.12);
     face(origin,mid,right,leaf,tone*.87);face(mid,tip,right,leaf,tone);
    }
   }
  }
 }
 surface=1;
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
    // Short, irregular needle fans break up the triangular bough edges.
    for(const side of [-1,1])for(let twig=0;twig<3;twig++){
     const along=rr*(.40+twig*.18),width=rr*(.31-twig*.065)*side;
     const root=pt(along,width*.65,z+h*.012);
     const end=pt(along+rr*(.19+random()*.09),width*1.44,z-h*(.025+random()*.025));
     const ridge=pt(along+rr*.09,width*1.03,z+h*.008);
     const shade=tone*(.93+random()*.16);
     if(detail==='full'){
      face(root,end,ridge,leaf,shade);
      face(root,ridge,pt(along+rr*.12,width*.55,z-h*.012),leaf,tone*.78);
     }
    }
    if(level<2&&age!=='young'){surface=0;tube([V(bend*.5,0,z+h*.04),pt(rr*.8,0,z-h*.025)],[tr*.23,tr*.045],bark,5);surface=1;}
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
   const a=i*2.39996+random()*.35,reach=r*(.38+random()*.31),z=h*(.63+random()*.19);
   const end=V(Math.cos(a)*reach,Math.sin(a)*reach,z);
   surface=0;tube([V(bend*.7,0,h*(.32+i/count*.2)),V(end.x*.6,end.y*.6,z-h*.12),end],[tr*.53,tr*.29,tr*.09],bark,5);surface=1;
   const s=r*(species==='birch'?.42:.56);
   clump(end,V(s*(.9+random()*.25),s,s*(species==='birch'?1.35:.49)),a,.88+random()*.19);
   if(age!=='young')clump(V(end.x*1.15,end.y*1.15,z+h*.045),V(s*.64,s*.60,s*.42),a,1.04,true);
   for(let spray=0;spray<3;spray++){
    const direction=a+(spray-1)*1.12,px=end.x+Math.cos(direction)*s*.72,py=end.y+Math.sin(direction)*s*.72;
    clump(V(px,py,z+(random()-.3)*s*.5),V(s*.38,s*.27,s*.28),direction,.94+random()*.18,true);
   }
  }
  if(species==='oak'&&age!=='young')clump(V(bend*.7,0,h*.69),V(r*.57,r*.55,h*.16),.4,.88);
  clump(V(bend*.6,0,h*.88),V(r*.52,r*.50,h*.105),0,1.08);
  // Birch bark's dark horizontal lenticels.
  surface=0;
  if(species==='birch')for(let i=0;i<9;i++){
   const a=random()*Math.PI*2,z=h*(.08+random()*.44),x=bend*z/h+Math.cos(a)*tr*.9,y=Math.sin(a)*tr*.9;
   tube([V(x-Math.sin(a)*tr*.55,y+Math.cos(a)*tr*.55,z),V(x+Math.sin(a)*tr*.55,y-Math.cos(a)*tr*.55,z)],[tr*.11,tr*.06],new THREE.Color('#665d4b'),4);
  }
 }

 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setAttribute('woodlandUv',new THREE.Float32BufferAttribute(surfaceUvs,2));
 geometry.setAttribute('woodlandSurface',new THREE.Float32BufferAttribute(surfaces,1));
 geometry.computeBoundingSphere();return geometry;
}
