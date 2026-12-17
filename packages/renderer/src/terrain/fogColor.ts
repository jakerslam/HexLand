import * as THREE from 'three';

/** Give concealed ground a neutral palette, then restore its original material
 * color as the tile is discovered. Materials on the cached world are untouched. */
export function createFogColor(tiles:THREE.Object3D[],hidden:Set<string>,revealing:Set<string>){
 const entries:{mesh:THREE.Mesh;original:THREE.Material|THREE.Material[];material:THREE.MeshStandardMaterial;uniform:{value:number};z:number;water:boolean}[]=[];
 for(const tile of tiles){
  if(!(tile instanceof THREE.Mesh))continue;
  const id=String(tile.userData.id);
  if(!hidden.has(id)&&!revealing.has(id))continue;
  const original=tile.material;
  if(Array.isArray(original)||!(original instanceof THREE.MeshStandardMaterial))continue;
  const water=!original.colorWrite,material=water
   ?new THREE.MeshStandardMaterial({color:'#858585',roughness:1,side:THREE.DoubleSide})
   :original.clone();
  const uniform={value:0};
  if(!water){
   const compile=original.onBeforeCompile,key=original.customProgramCacheKey();
   material.onBeforeCompile=(shader,renderer)=>{
    compile.call(material,shader,renderer);
    shader.uniforms.hexFogColor=uniform;
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float hexFogColor;')
     .replace('#include <opaque_fragment>',`float fogLuma=dot(outgoingLight,vec3(0.2126,0.7152,0.0722));
      outgoingLight=mix(vec3(fogLuma),outgoingLight,hexFogColor);
      #include <opaque_fragment>`);
   };
   material.customProgramCacheKey=()=>key+'-fog-color';
  }else{
   material.transparent=true;material.depthWrite=false;
  }
  const z=tile.position.z;
  if(water)tile.position.z+=.035;
  tile.material=material;
  entries.push({mesh:tile,original,material,uniform,z,water});
 }
 return {
  update(progress:number){
   const t=THREE.MathUtils.smoothstep(progress,0,1);
   for(const entry of entries){
    if(!revealing.has(String(entry.mesh.userData.id)))continue;
    entry.uniform.value=t;
    if(entry.water)entry.material.opacity=1-t;
   }
  },
  dispose(){for(const entry of entries){entry.mesh.material=entry.original;entry.mesh.position.z=entry.z;entry.material.dispose();}}
 };
}
