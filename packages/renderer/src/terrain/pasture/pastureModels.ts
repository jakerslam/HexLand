import {MATERIAL_DEFINITIONS} from '../../materials/materialRegistry';
import * as THREE from 'three';

function combine(parts:THREE.BufferGeometry[]){
 const positions:number[]=[];
 for(const part of parts){const geometry=part.index?part.toNonIndexed():part,position=geometry.getAttribute('position');for(let index=0;index<position.count;index++)positions.push(position.getX(index),position.getY(index),position.getZ(index));if(geometry!==part)geometry.dispose();part.dispose();}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}
function ellipsoid(x:number,y:number,z:number,sx:number,sy:number,sz:number,geometry=new THREE.SphereGeometry(1,10,7)){
 geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion(),new THREE.Vector3(sx,sy,sz)));return geometry;
}

export function createSheepGeometries(){
 const fleeceParts:THREE.BufferGeometry[]=[ellipsoid(-.012,0,.151,.143,.099,.083),
  ellipsoid(-.09,-.068,.153,.039,.035,.043),ellipsoid(-.025,-.085,.16,.039,.034,.043),ellipsoid(.045,-.075,.158,.04,.035,.044),ellipsoid(.098,-.03,.151,.036,.037,.042),
  ellipsoid(.091,.045,.155,.038,.035,.043),ellipsoid(.025,.082,.16,.039,.034,.043),ellipsoid(-.052,.077,.158,.04,.035,.044),ellipsoid(-.119,.027,.155,.035,.036,.04),
  ellipsoid(-.075,-.02,.213,.037,.035,.035),ellipsoid(-.006,-.037,.222,.039,.034,.035),ellipsoid(.061,-.018,.215,.038,.036,.036),ellipsoid(-.027,.037,.218,.038,.036,.035),ellipsoid(.043,.044,.211,.035,.034,.034)];
 const faceParts:THREE.BufferGeometry[]=[ellipsoid(.139,0,.188,.064,.052,.067),ellipsoid(.165,-.038,.209,.026,.022,.026),ellipsoid(.165,.038,.209,.026,.022,.026)];
 const muzzleParts:THREE.BufferGeometry[]=[ellipsoid(.193,0,.16,.037,.038,.03)];
 const eyeParts:THREE.BufferGeometry[]=[ellipsoid(.17,-.052,.216,.009,.006,.009),ellipsoid(.17,.052,.216,.009,.006,.009)];
 const earParts:THREE.BufferGeometry[]=[ellipsoid(.112,-.064,.23,.015,.032,.014),ellipsoid(.112,.064,.23,.015,.032,.014)];
 const legParts:THREE.BufferGeometry[]=[];
 for(const x of [-.085,.076])for(const y of [-.061,.061]){const leg=new THREE.CylinderGeometry(.013,.017,.102,7,1);leg.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI/2));leg.applyMatrix4(new THREE.Matrix4().makeTranslation(x,y,.066));legParts.push(leg);}
 return{wool:combine(fleeceParts),face:combine(faceParts),muzzle:combine(muzzleParts),eyes:combine(eyeParts),ears:combine(earParts),legs:combine(legParts)};
}

export function createGrassTuftGeometry(baseColor?:string){
 const positions:number[]=[],colors:number[]=[];
 const groundColor=new THREE.Color(baseColor??MATERIAL_DEFINITIONS['terrain.grass'].baseColor).multiplyScalar(baseColor?1:1.28);
 const palette=[.95,1.04,1,.92].map(brightness=>groundColor.clone().multiplyScalar(brightness));
 for(let blade=0;blade<6;blade++){
  const angle=blade/6*Math.PI*2+.3,dx=Math.cos(angle),dy=Math.sin(angle),sideX=-dy*.009,sideY=dx*.009,height=.105+(blade%3)*.017,lean=.028+(blade%2)*.015,color=palette[blade%palette.length];
  const left=[-sideX*.25,-sideY*.25,0],right=[sideX*.25,sideY*.25,0],tip=[dx*lean,dy*lean,height],midLeft=[dx*lean*.5+sideX,dy*lean*.5+sideY,height*.56],midRight=[dx*lean*.5-sideX,dy*lean*.5-sideY,height*.56];
  for(const point of [left,midLeft,tip,left,tip,midRight,midRight,right,left,midRight,left]){positions.push(...point);const factor=point[2]===0?.96:1;colors.push(color.r*factor,color.g*factor,color.b*factor);}
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

export function createMeadowFlowerGeometry(){
 const parts:THREE.BufferGeometry[]=[];
 for(let petal=0;petal<5;petal++){const angle=petal/5*Math.PI*2,petalGeometry=new THREE.SphereGeometry(1,7,5);petalGeometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(angle)*.014,Math.sin(angle)*.014,.041),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),angle),new THREE.Vector3(.014,.009,.006)));parts.push(petalGeometry);}
 parts.push(ellipsoid(0,0,.044,.009,.009,.006));return combine(parts);
}

/** Three folded, heart-shaped leaflets on a short stem. */
export function createCloverGeometry(){
 const vertices:number[]=[],colors:number[]=[],leaf=new THREE.Color('#81a958'),vein=new THREE.Color('#a7c67a');
 const triangle=(a:number[],b:number[],c:number[],light=false)=>{
  vertices.push(...a,...b,...c);
  const color=light?vein:leaf;
  for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b);
 };
 triangle([-.002,0,0],[.002,0,0],[0,0,.048]);
 for(let i=0;i<3;i++){
  const angle=i*Math.PI*2/3,cs=Math.cos(angle),sn=Math.sin(angle);
  const point=(x:number,y:number,z:number)=>[cs*x-sn*y,sn*x+cs*y,z];
  const root=point(0,0,.043),mid=point(.022,0,.049),left=point(.017,.012,.045),right=point(.017,-.012,.045);
  const tipL=point(.033,.007,.05),tipR=point(.033,-.007,.05),notch=point(.029,0,.05);
  triangle(root,left,mid);triangle(left,tipL,mid);triangle(tipL,notch,mid,true);
  triangle(root,mid,right);triangle(right,mid,tipR);triangle(tipR,mid,notch,true);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}
