import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {TreeModel} from './forestComposition';

type Tier={bottom:number;top:number;radius:number};
const TIERS:Record<Exclude<TreeModel,'broadleaf'>,readonly Tier[]>={
 // Keep the footprints small enough that each crown reads as a tree from the
 // board camera. The previous broad tiers merged into continuous green blobs.
 mature:[{bottom:.12,top:.79,radius:.245},{bottom:.4,top:1.1,radius:.215},{bottom:.7,top:1.4,radius:.176},{bottom:1,top:1.66,radius:.135}],
 medium:[{bottom:.1,top:.66,radius:.235},{bottom:.38,top:1,radius:.192},{bottom:.69,top:1.29,radius:.145}],
 young:[{bottom:.08,top:.55,radius:.2},{bottom:.33,top:.82,radius:.16},{bottom:.61,top:1.02,radius:.115}],
};

export function createCanopyGeometry(model:Exclude<TreeModel,'broadleaf'>){
 const positions:number[]=[],colors:number[]=[],uvs:number[]=[],segments=9;
 const addTriangle=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,brightness:number)=>{for(const point of [a,b,c]){positions.push(point.x,point.y,point.z);colors.push(brightness,brightness,brightness);uvs.push(point.x*14,point.y*14);}};
 for(const [layer,tier] of TIERS[model].entries()){
  const profile=[[0,.62],[.13,1],[.38,.91],[.72,.62],[.92,.31],[1,.035]] as const,rings:THREE.Vector3[][]=[];
  for(const [ringIndex,[progress,radiusFactor]] of profile.entries()){
   const z=tier.bottom+(tier.top-tier.bottom)*progress,ring:THREE.Vector3[]=[],offsetX=Math.sin(layer*1.83)*.018,offsetY=Math.cos(layer*2.12)*.018;
   for(let sector=0;sector<segments;sector++){const angle=(sector/segments)*Math.PI*2+layer*.21,irregular=1+.09*Math.sin(sector*2.31+layer*1.7)+.045*Math.cos(sector*1.43+layer),radius=tier.radius*radiusFactor*irregular;ring.push(new THREE.Vector3(Math.cos(angle)*radius+offsetX,Math.sin(angle)*radius+offsetY,z));}
   rings.push(ring);
  }
  for(let row=0;row<rings.length-1;row++)for(let sector=0;sector<segments;sector++){
   const next=(sector+1)%segments,a=rings[row][sector],b=rings[row][next],c=rings[row+1][next],d=rings[row+1][sector],shade=.79+((row+1)/(rings.length-1))*.25+(sector%3)*.012;
   addTriangle(a,b,c,shade);addTriangle(a,c,d,shade);
  }
  const bottomCenter=new THREE.Vector3(0,0,tier.bottom+.07),topCenter=new THREE.Vector3(0,0,tier.top);
  for(let sector=0;sector<segments;sector++){const next=(sector+1)%segments;addTriangle(bottomCenter,rings[0][next],rings[0][sector],.68);addTriangle(topCenter,rings[rings.length-1][sector],rings[rings.length-1][next],1.08);}
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

/** A clustered, faceted broadleaf crown to contrast the slender conifer accents. */
export function createBroadleafGeometry(){
 const positions:number[]=[],colors:number[]=[],uvs:number[]=[],source=new THREE.IcosahedronGeometry(1,0);
 const clusters=[
  {x:0,y:0,z:.91,sx:.205,sy:.19,sz:.22,tint:1.08},
  {x:-.135,y:-.015,z:.69,sx:.205,sy:.19,sz:.205,tint:.96},
  {x:.13,y:.025,z:.71,sx:.21,sy:.185,sz:.205,tint:1.03},
  {x:.005,y:.135,z:.68,sx:.19,sy:.19,sz:.2,tint:.92},
  {x:-.01,y:-.14,z:.66,sx:.19,sy:.195,sz:.19,tint:1.06},
  {x:0,y:0,z:.47,sx:.16,sy:.16,sz:.17,tint:.9},
 ];
 const sourcePositions=source.getAttribute('position');
 for(const cluster of clusters)for(let i=0;i<sourcePositions.count;i++){
  const x=sourcePositions.getX(i),y=sourcePositions.getY(i),z=sourcePositions.getZ(i),shade=cluster.tint*(.86+.14*Math.max(0,z));
  positions.push(cluster.x+x*cluster.sx,cluster.y+y*cluster.sy,cluster.z+z*cluster.sz);colors.push(shade,shade,shade);uvs.push(x*8,y*8);
 }
 source.dispose();const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

export function createTrunkGeometry(){const geometry=new THREE.CylinderGeometry(.052,.082,.64,6,1,false);geometry.rotateX(Math.PI/2);geometry.translate(0,0,.32);return geometry;}
export function createRockGeometry(){return new THREE.DodecahedronGeometry(1,0);}
export function createBushGeometry(){
 const parts=Array.from({length:7},(_,i)=>{
  const angle=i*2.39996,r=i?Math.sqrt(i/7)*.62:0,g=new THREE.IcosahedronGeometry(1,0);
  g.scale(.43,.39,.35+(i%3)*.1);g.translate(Math.cos(angle)*r,Math.sin(angle)*r,.3+(i===0?.23:0));return g;
 });
 const geometry=mergeGeometries(parts)!;parts.forEach(part=>part.dispose());return geometry;
}
export function createLogGeometry(){
 const trunk=new THREE.CylinderGeometry(.17,.22,1,8,1,false);trunk.rotateZ(Math.PI/2);
 const branch=new THREE.CylinderGeometry(.035,.07,.37,5,1,false);branch.rotateZ(-.8);branch.translate(.12,.14,.12);
 const geometry=mergeGeometries([trunk,branch])!;trunk.dispose();branch.dispose();return geometry;
}
export function createStumpGeometry(){const geometry=new THREE.CylinderGeometry(.065,.09,.16,7,1,false);geometry.rotateX(Math.PI/2);geometry.translate(0,0,.08);return geometry;}
export function createGrassGeometry(){
 const geometry=new THREE.BufferGeometry(),vertices:number[]=[],colors:number[]=[],uvs:number[]=[],blades=[[-.08,0,.14,-.018],[0,.025,.21,.012],[.07,-.015,.16,.04],[-.03,-.05,.17,-.09]] as const;
 for(const [x,y,height,bend] of blades){const base=new THREE.Vector3(x,y,0),tip=new THREE.Vector3(x+bend,y+.02,height),side=new THREE.Vector3(-.025,0,height*.3);for(const point of [base,base.clone().add(side),tip]){vertices.push(point.x,point.y,point.z);colors.push(1,1,1);uvs.push(point.x*16,point.z*16);}}
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();return geometry;
}
export function createFlowerGeometry(){return new THREE.IcosahedronGeometry(.06,0);}

/** Small feathered fern fronds, reused as one instanced mesh. */
export function createFernGeometry(){
 const positions:number[]=[],colors:number[]=[],uvs:number[]=[];
 const tri=(a:number[],b:number[],c:number[],shade:number)=>{for(const p of [a,b,c]){positions.push(...p);colors.push(shade,shade,shade);uvs.push(p[0],p[1]);}};
 for(let frond=0;frond<7;frond++){
  const angle=frond*2.39996,dx=Math.cos(angle),dy=Math.sin(angle),length=.17+(frond%3)*.025;
  const point=(t:number,side=0)=>[dx*length*t-dy*side,dy*length*t+dx*side,Math.sin(t*Math.PI*.72)*length*.75];
  for(let i=1;i<=5;i++){
   const t=i/6,base=point(t),tip=point(Math.min(1,t+.21)),spread=.045*(1-t*.7);
   for(const side of [-1,1])tri(base,point(t+.10,side*spread),tip,.76+t*.26);
  }
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();return geometry;
}

export function createMushroomGeometry(){
 const parts:THREE.BufferGeometry[]=[];
 const add=(geometry:THREE.BufferGeometry,color:string)=>{
  const c=new THREE.Color(color),colors:number[]=[];
  for(let i=0;i<geometry.getAttribute('position').count;i++)colors.push(c.r,c.g,c.b);
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));parts.push(geometry.toNonIndexed());geometry.dispose();
 };
 for(let i=0;i<3;i++){
  const x=[0,.065,-.047][i]!,y=[0,.025,.045][i]!,h=[.075,.05,.055][i]!;
  const stem=new THREE.CylinderGeometry(.009,.014,h,6);stem.translate(x,y,h/2);add(stem,'#dfc99a');
  const cap=new THREE.SphereGeometry(1,7,3,0,Math.PI*2,0,Math.PI/2);cap.scale(.035,.035,.025);cap.translate(x,y,h*.9);add(cap,'#bb6140');
 }
 const geometry=mergeGeometries(parts)!;parts.forEach(part=>part.dispose());return geometry;
}
