import * as THREE from 'three';
import {WINDOW_PANELS} from './windowPanels';

/** Warm, surface-aligned window lights shared by every building. */
export function createBuildingWindows(){
 const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
 const frame=new THREE.Color('#694526'),light=new THREE.Color('#ffca72');
 const geometry=(level:'village'|'city')=>{
  const positions:number[]=[],colors:number[]=[];
  const quad=(points:THREE.Vector3[],color:THREE.Color)=>{
   for(const i of [0,1,2,0,2,3]){const p=points[i]!;positions.push(p.x,p.y,p.z);colors.push(color.r,color.g,color.b);}
  };
  for(const [c,t,u] of WINDOW_PANELS[level]){
   const center=new THREE.Vector3(...c),tangent=new THREE.Vector3(...t),up=new THREE.Vector3(...u),normal=tangent.clone().cross(up).normalize();
   const corners=(x0:number,x1:number,y0:number,y1:number,lift=0)=>[
    [x0,y0],[x1,y0],[x1,y1],[x0,y1],
   ].map(([x,y])=>center.clone().addScaledVector(tangent,x!).addScaledVector(up,y!).addScaledVector(normal,lift));
   quad(corners(-1,1,-1,1),frame);
   // Four panes leave a narrow timber mullion across the light.
   for(const x of [-1,1])for(const y of [-1,1]){
    const x0=x<0?-.78:.09,x1=x<0?-.09:.78,y0=y<0?-.79:.09,y1=y<0?-.09:.79;
    quad(corners(x0,x1,y0,y1,.0005),light);
   }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeBoundingSphere();return g;
 };
 const geometries={village:geometry('village'),city:geometry('city')};
 const create=(level:1|2)=>{
  const mesh=new THREE.Mesh(level===1?geometries.village:geometries.city,material);
  mesh.userData.sharedBuildingWindows=true;mesh.visible=false;mesh.renderOrder=3;return mesh;
 };
 const update=(strength:number)=>{material.opacity=THREE.MathUtils.clamp(strength*.9,0,1);};
 const dispose=()=>{geometries.village.dispose();geometries.city.dispose();material.dispose();};
 return {create,update,dispose};
}
