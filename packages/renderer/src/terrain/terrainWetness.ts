import * as THREE from 'three';

type RainField={texture:THREE.DataTexture;bounds:THREE.Vector4};

/** Persistent, spatially varying dampness driven by the shared weather field. */
export function createTerrainWetness(){
 const size=24,data=new Uint8Array(size*size*4),levels=new Float32Array(size*size);
 const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
 texture.magFilter=texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;
 const uniforms={hexWetMap:{value:texture},hexWetBounds:{value:new THREE.Vector4(0,0,1,1)}};
 const treated=new WeakSet<THREE.Material>();let elapsed=0;
 const apply=(material:THREE.MeshStandardMaterial)=>{
  if(treated.has(material))return;treated.add(material);
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=(shader,renderer)=>{
   previous.call(material,shader,renderer);Object.assign(shader.uniforms,uniforms);
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
    varying vec2 hexWetPosition;varying float hexWetSlope;`).replace('#include <begin_vertex>',`#include <begin_vertex>
    hexWetPosition=(modelMatrix*vec4(position,1.0)).xy;
    hexWetSlope=abs(normalize(mat3(modelMatrix)*normal).z);`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
    uniform sampler2D hexWetMap;uniform vec4 hexWetBounds;varying vec2 hexWetPosition;varying float hexWetSlope;
    float wetHash(vec2 p){return fract(sin(dot(p,vec2(31.7,79.3)))*4173.19);}
    float wetNoise(vec2 p){
     vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
     return mix(mix(wetHash(i),wetHash(i+vec2(1,0)),f.x),
      mix(wetHash(i+vec2(0,1)),wetHash(i+vec2(1,1)),f.x),f.y);
    }
    float groundDampness(){
     vec2 uv=(hexWetPosition-hexWetBounds.xy)/hexWetBounds.zw;
     if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))return 0.0;
     return texture2D(hexWetMap,uv).r;
    }`)
    .replace('#include <color_fragment>',`#include <color_fragment>
     float damp=groundDampness();
     float pooled=0.0;
     if(damp>.015){
      float lowSpot=.7*wetNoise(hexWetPosition*2.3)+.3*wetNoise(hexWetPosition*7.1);
      pooled=smoothstep(.38,.76,lowSpot)*smoothstep(.82,.99,hexWetSlope);
     }
     diffuseColor.rgb*=1.0-damp*(.17+.045*pooled);`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
     roughnessFactor=mix(roughnessFactor,mix(0.62,0.48,pooled),damp*0.85);`);
  };
  material.customProgramCacheKey=()=>key+'|hexland-ground-wetness-v1';material.needsUpdate=true;
 };
 const update=(field:RainField|null,delta:number)=>{
  elapsed+=Math.max(0,delta);if(elapsed<.25)return;
  const dt=elapsed;elapsed=0;
  if(field)uniforms.hexWetBounds.value.copy(field.bounds);
  const source=field?.texture.image.data as Uint8Array|undefined;
  // Weather field is 24 by 24, with rain in its red channel.
  let changed=false;
  for(let i=0;i<levels.length;i++){
   const target=source?(source[i*4]??0)/255:0,rate=target>levels[i]!?.28:.035;
   const next=THREE.MathUtils.lerp(levels[i]!,target,1-Math.exp(-dt*rate));
   levels[i]=Math.abs(next-target)<.0001?target:next;
   const byte=Math.round(levels[i]!*255);
   if(data[i*4]!==byte){data[i*4]=byte;changed=true;}
  }
  if(changed)texture.needsUpdate=true;
 };
 return {apply,update,dispose(){texture.dispose();}};
}
