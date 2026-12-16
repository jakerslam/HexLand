import * as THREE from 'three';
import type {WoodlandSettings} from './woodlandSettings';

// Shared, periodic pigment and relief maps. Values are linear multipliers.
let maps:{bark:THREE.DataTexture;foliage:THREE.DataTexture}|undefined;
function surfaceMap(kind:'bark'|'foliage'){
 const size=128,data=new Uint8Array(size*size*4);
 const wave=(u:number,v:number,x:number,y:number,phase=0)=>Math.sin(2*Math.PI*(u*x+v*y)+phase);
 const random=(i:number)=>{let n=Math.imul(i+913,1597334677);n=Math.imul(n^(n>>>16),2246822519);return ((n^(n>>>13))>>>0)/4294967296;};
 const leaves=Array.from({length:180},(_,i)=>{
  const angle=random(i*5+2)*Math.PI*2;
  return {x:random(i*5)*size,y:random(i*5+1)*size,cs:Math.cos(angle),sn:Math.sin(angle),length:3+random(i*5+3)*5,width:1.2+random(i*5+4)*2,tone:random(i+701)};
 });
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size;
  let value:number;
  if(kind==='bark'){
   const warp=.025*wave(u,v,3,2)+.012*wave(u,v,7,3);
   const grain=wave(u+warp,v,13,0)+.45*wave(u+warp,v,29,1)+.3*wave(u,v,47,7);
   value=.76+.11*grain+.065*wave(u,v,4,3);
  }else{
   value=.70+.06*wave(u,v,3,4)+.035*wave(u,v,7,-5);
   for(const leaf of leaves){
    const dx=((x-leaf.x+size*1.5)%size)-size*.5,dy=((y-leaf.y+size*1.5)%size)-size*.5;
    if(Math.abs(dx)>9||Math.abs(dy)>9)continue;
    const a=(dx*leaf.cs+dy*leaf.sn)/leaf.length,b=(-dx*leaf.sn+dy*leaf.cs)/leaf.width;
    if(a*a+b*b<1){
     value=.78+leaf.tone*.18-(Math.abs(b)<.15?.11:0)-Math.abs(b)*.06;
    }
   }
  }
  const i=(y*size+x)*4;
  data[i]=Math.max(0,Math.min(255,value*255));
  data[i+1]=Math.max(0,Math.min(255,value*255));
  data[i+2]=Math.max(0,Math.min(255,value*255));data[i+3]=255;
 }
 const map=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
 map.wrapS=map.wrapT=THREE.RepeatWrapping;map.magFilter=THREE.LinearFilter;
 map.minFilter=THREE.LinearMipMapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;return map;
}
export function woodlandSurfaceMaps(){return maps??=( {bark:surfaceMap('bark'),foliage:surfaceMap('foliage')} );}

/** Compose with the existing wind shader. One material serves all tree instances. */
export function applyWoodlandSurfaces(material:THREE.Material,settings:WoodlandSettings){
 const previous=material.onBeforeCompile,textures=woodlandSurfaceMaps();
 material.onBeforeCompile=(shader,renderer)=>{
  previous.call(material,shader,renderer);
  Object.assign(shader.uniforms,{
   woodlandBark:{value:textures.bark},woodlandLeaves:{value:textures.foliage},
   woodlandBarkStrength:{value:settings.barkTexture},woodlandLeafStrength:{value:settings.foliageTexture},
   woodlandAO:{value:settings.canopyShading},woodlandNormal:{value:settings.normalIntensity},woodlandRoughness:{value:settings.foliageRoughness}
  });
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
   attribute float woodlandSurface;
   attribute vec2 woodlandUv;
   varying vec2 vWoodlandUv;
   varying vec3 vWoodlandPoint;
   varying float vWoodlandSurface;`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vWoodlandPoint = position;
    vWoodlandUv = woodlandUv;
    vWoodlandSurface = woodlandSurface;`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
   uniform sampler2D woodlandBark;
   uniform sampler2D woodlandLeaves;
   uniform float woodlandBarkStrength;
   uniform float woodlandLeafStrength;
   uniform float woodlandAO;
   uniform float woodlandNormal;
   uniform float woodlandRoughness;
   varying vec2 vWoodlandUv;
   varying vec3 vWoodlandPoint;
   varying float vWoodlandSurface;`)
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 wp = vWoodlandPoint;
    float barkPigment = texture2D(woodlandBark, vWoodlandUv * vec2(1.0, 1.8)).r;
    float leafPigment = texture2D(woodlandLeaves, vec2(wp.x + wp.z * .47, wp.y + wp.z * .31) * 5.0).r;
    float pigment = mix(1.0, barkPigment * 1.28, woodlandBarkStrength);
    float foliage = mix(1.0, leafPigment * 1.22, woodlandLeafStrength);
    diffuseColor.rgb *= mix(pigment, foliage, vWoodlandSurface);
    float lowerShade = mix(.79, 1.06, smoothstep(.12, 1.15, wp.z));
    diffuseColor.rgb *= mix(1.0, lowerShade, woodlandAO * vWoodlandSurface);
    float woodlandRelief = mix(barkPigment, leafPigment, vWoodlandSurface);`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor = mix(.97, woodlandRoughness, vWoodlandSurface);
    roughnessFactor = clamp(roughnessFactor + (woodlandRelief - .8) * .12, .5, 1.0);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal = normalize(normal + vec3(clamp(dFdx(woodlandRelief), -.12, .12), clamp(dFdy(woodlandRelief), -.12, .12), 0.0) * woodlandNormal);`);
 };
 material.customProgramCacheKey=()=> 'hexland-woodland-surfaces-v2';
}
