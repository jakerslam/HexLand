import * as THREE from 'three';

/** Shared, scale-aware tile relief on authored roof materials. */
export function createRoofSurface(){
 const wetness={value:0};
 const treated=new WeakSet<THREE.Material>();
 return {
  apply(root:THREE.Object3D){
   root.traverse(object=>{
    if(!(object instanceof THREE.Mesh))return;
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
     if(!/owner[_ ]roof/i.test(material.name)||treated.has(material))continue;
     treated.add(material);
     const previous=material.onBeforeCompile;
     material.onBeforeCompile=(shader:Parameters<THREE.Material['onBeforeCompile']>[0],renderer:Parameters<THREE.Material['onBeforeCompile']>[1])=>{
      previous.call(material,shader,renderer);
      shader.uniforms.roofWetness=wetness;
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
       varying vec3 roofPosition; varying vec3 roofNormal;`)
       .replace('#include <begin_vertex>',`#include <begin_vertex>
       roofPosition=(modelMatrix*vec4(position,1.0)).xyz;
       roofNormal=normalize(mat3(modelMatrix)*normal);`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
       varying vec3 roofPosition; varying vec3 roofNormal; uniform float roofWetness;`)
       .replace('#include <color_fragment>',`#include <color_fragment>
       vec2 slope=normalize(roofNormal.xy+vec2(0.00001));
       vec2 tangent=vec2(-slope.y,slope.x);
       vec2 tile=vec2(dot(roofPosition.xy,tangent)/0.028,
                      dot(roofPosition.xy,slope)/0.032);
       tile.x+=mod(floor(tile.y),2.0)*0.5;
       vec2 f=fract(tile);
       vec2 aa=clamp(fwidth(tile),vec2(0.001),vec2(0.35));
       float seamX=1.0-smoothstep(0.035,0.035+aa.x,f.x);
       float seamY=1.0-smoothstep(0.055,0.055+aa.y,f.y);
       float visible=1.0-smoothstep(0.20,0.75,max(aa.x,aa.y));
       float variation=fract(sin(dot(floor(tile),vec2(37.1,91.7)))*4375.31);
       float relief=(0.95+variation*0.09)*(1.0-0.27*max(seamX,seamY))
                    *(0.96+0.07*sin(f.y*3.14159));
       diffuseColor.rgb*=mix(1.0,relief,visible)*(1.0-roofWetness*0.13);`)
       .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       roughnessFactor=mix(roughnessFactor,0.43,roofWetness*0.8);`);
     };
     material.customProgramCacheKey=()=> 'hexland-roof-surface-v1';
     material.needsUpdate=true;
    }
   });
  },
  update(rain:number,delta:number){
   const target=THREE.MathUtils.clamp(rain,0,1);
   wetness.value+=(target-wetness.value)*(1-Math.exp(-Math.max(0,delta)*.8));
  }
 };
}
