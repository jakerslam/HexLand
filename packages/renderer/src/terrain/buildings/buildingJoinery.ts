import * as THREE from 'three';
import {WINDOW_PANELS} from './windowPanels';

/** Surface-aligned timber frames and open shutters for the authored windows. */
export function createBuildingJoinery(){
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,side:THREE.DoubleSide});
 const wood=new THREE.Color('#765036'),edge=new THREE.Color('#a8784d'),shade=new THREE.Color('#593e2b');
 const geometry=(level:'village'|'city')=>{
  const positions:number[]=[],colors:number[]=[];
  const quad=(points:THREE.Vector3[],color:THREE.Color)=>{
   for(const i of [0,1,2,0,2,3]){const p=points[i]!;positions.push(p.x,p.y,p.z);colors.push(color.r,color.g,color.b);}
  };
  for(const [c,t,u] of WINDOW_PANELS[level]){
   const center=new THREE.Vector3(...c),right=new THREE.Vector3(...t),up=new THREE.Vector3(...u);
   const normal=right.clone().cross(up).normalize();
   const at=(x:number,y:number,z=.0015)=>center.clone().addScaledVector(right,x).addScaledVector(up,y).addScaledVector(normal,z);
   const panel=(x0:number,x1:number,y0:number,y1:number,color:THREE.Color,z=.0015)=>
    quad([at(x0,y0,z),at(x1,y0,z),at(x1,y1,z),at(x0,y1,z)],color);
   panel(-1.22,-1,-1.2,1.2,wood);panel(1,1.22,-1.2,1.2,wood);
   panel(-1.22,1.22,1,1.23,edge);panel(-1.32,1.32,-1.27,-1,edge,.002);
   // Hinged shutters sit beyond the frame, angled away from the wall.
   for(const side of [-1,1]){
    const shutter=(x:number,y:number,lift=0)=>at(side*(1.25+x*.74),y,.002+x*.006+lift);
    quad([shutter(0,-1),shutter(1,-1),shutter(1,1),shutter(0,1)],shade);
    for(let slat=0;slat<5;slat++){
     const y=-.94+slat*.38;
     quad([shutter(.08,y,.0003),shutter(.92,y,.0003),shutter(.92,y+.30,.0003),shutter(.08,y+.30,.0003)],slat%2?wood:edge);
    }
   }
  }
  const result=new THREE.BufferGeometry();
  result.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  result.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  result.computeVertexNormals();result.computeBoundingSphere();return result;
 };
 const geometries={village:geometry('village'),city:geometry('city')};
 return {create(level:1|2,visible:boolean){
  const mesh=new THREE.Mesh(level===1?geometries.village:geometries.city,material);
  mesh.userData.sharedBuildingJoinery=true;mesh.visible=visible;mesh.receiveShadow=true;return mesh;
 },dispose(){geometries.village.dispose();geometries.city.dispose();material.dispose();}};
}
