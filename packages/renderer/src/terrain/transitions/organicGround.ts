import * as THREE from 'three';
import {sampleLayeredSurface,layeredSurfaceChannels,sampleTerrainInfluences,sampleTerrainSlope,sampleTerrainCurvature,sampleTerrainHeight,sampleGeologicalRelief,terrainSurfaceWeights,TERRAIN_IDS,TERRAIN_TRANSITION_PRESETS,type TerrainTransitionSettings,type TerrainId,type WorldGraph} from '@hexlands/world';
import {MATERIAL_DEFINITIONS,type MaterialId,type MaterialSettingsById,type MaterialRuntime} from '../../materials/materialRegistry';
import {vegetationNoise} from '../forest/vegetationPlacement';
import {foothillGrass,foothillTurfColor} from '../mountain/foothillGrass';

const ids:Record<TerrainId,MaterialId>={forest:'terrain.forest-soil',farmland:'terrain.agricultural-soil',pasture:'terrain.grass',clay:'terrain.clay',mountain:'terrain.mountain-rock',desert:'terrain.desert-sand',lake:'water.deep'};

function createSurfaceField(world:WorldGraph,settings:TerrainTransitionSettings){
 const cache=new Map<string,{weights:ReturnType<typeof sampleTerrainInfluences>;slope:number}>();
 return (x:number,y:number)=>{
  const key=`${Math.round(x*10000)},${Math.round(y*10000)}`;let field=cache.get(key);
  if(!field){field={weights:sampleTerrainInfluences(world,x,y,settings),slope:sampleTerrainSlope(world,x,y).gradient};cache.set(key,field);}
  return field;
 };
}
export function createTerrainPigmentSampler(world:WorldGraph,overrides:MaterialSettingsById={},settings:TerrainTransitionSettings=TERRAIN_TRANSITION_PRESETS.classic,field=createSurfaceField(world,settings)){
 const palette=Object.fromEntries(TERRAIN_IDS.map(id=>[id,new THREE.Color(overrides[ids[id]]?.tint??MATERIAL_DEFINITIONS[ids[id]].baseColor)])) as Record<TerrainId,THREE.Color>;
 const exposedRock=palette.mountain,clay=palette.clay,wetSand=new THREE.Color('#a49370'),forestSoil=new THREE.Color('#665237'),highStone=new THREE.Color('#c8c5b6'),cliffStone=new THREE.Color('#545e61'),foothillTurf=foothillTurfColor();
 const cache=new Map<string,{r:number;g:number;b:number}>();
 const colorAt=(x:number,y:number)=>{
  const key=`${Math.round(x*10000)},${Math.round(y*10000)}`;let color=cache.get(key);if(color)return color;
  const {weights:w,slope}=field(x,y),c=new THREE.Color(0,0,0);
  for(const id of TERRAIN_IDS){c.r+=palette[id].r*w[id];c.g+=palette[id].g*w[id];c.b+=palette[id].b*w[id];}
  const surface=sampleLayeredSurface(world,x,y,slope);
  if(surface){
   const shades:[THREE.Color,number][]=[
    [palette.pasture,surface.grass],[palette.farmland,surface.fertileSoil],
    [forestSoil,surface.earth],[palette.clay,surface.clay],[palette.desert,surface.sand],
    [exposedRock,surface.rock+surface.gravel]];
   const mixed=new THREE.Color(0,0,0);
   for(const [shade,weight] of shades){mixed.r+=shade.r*weight;mixed.g+=shade.g*weight;mixed.b+=shade.b*weight;}
   c.lerp(mixed,.58*(1-w.lake));
  }
  // Shared world-space exposure keeps pigment continuous across tile edges.
  const noise=vegetationNoise(world.seed+83,x*1.2,y*1.2),smooth=(a:number,b:number,v:number)=>THREE.MathUtils.smoothstep(v,a,b);
  c.lerp(exposedRock,smooth(.3,1.15,slope)*settings.geology*(w.pasture+w.forest)*.55);
  c.lerp(clay,smooth(.22,.85,slope)*w.clay*.18);
  c.lerp(forestSoil,w.forest*(1-smooth(.25,.8,slope))*(.07+.13*noise));
  c.lerp(wetSand,w.desert*Math.min(1,w.lake*3)*.32);
  if(world.geology?.enabled&&world.geology.mode==='continuous'){
   if(w.clay>.01){
    const z=sampleTerrainHeight(world,x,y),band=Math.sin(z*48+x*.9-y*.55+Math.sin(y*1.3)*.7);
    c.multiplyScalar(1+w.clay*band*.19);
   }
   if(w.mountain>.01){
    const z=sampleTerrainHeight(world,x,y),strata=Math.sin(z*27+x*1.4-y*.8+Math.sin(y*2)*.8);
    const chips=vegetationNoise(world.seed+119,x*5.1,y*5.1)-.5;
    c.lerp(cliffStone,w.mountain*smooth(.45,1.65,slope)*.42);
    c.multiplyScalar(1+w.mountain*(strata*.14+chips*.45));
    c.lerp(highStone,w.mountain*smooth(1.35,2.1,z+chips*.22)*.72);
   }
  }
  if(w.mountain>.001){
   const grass=foothillGrass(sampleGeologicalRelief(world,x,y),slope);
   const turf=foothillTurf.clone().multiplyScalar(.88+.16*noise);
   c.lerp(turf,w.mountain*grass*.98);
  }
  const detail=.95+.08*vegetationNoise(world.seed+51,x*1.6,y*1.6);
  color={r:c.r*detail,g:c.g*detail,b:c.b*detail};cache.set(key,color);return color;
 };
 return colorAt;
}
/** Shared world-space pigment and UVs. Each tile samples the same field at shared edges. */
export function createOrganicGround(world:WorldGraph,runtime:MaterialRuntime,overrides:MaterialSettingsById,settings:TerrainTransitionSettings=TERRAIN_TRANSITION_PRESETS.classic){
 const field=createSurfaceField(world,settings),colorAt=createTerrainPigmentSampler(world,overrides,settings,field);
 const grassMap=runtime.texture('terrain.grass'),soilMap=runtime.texture('terrain.forest-soil'),rockMap=runtime.texture('terrain.mountain-rock');
 const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,map:grassMap,roughness:.97,side:THREE.DoubleSide});
 // One shared material blends surface detail continuously in world space.
 // The weights also drive roughness and restrained, derivative-based relief.
 material.onBeforeCompile=shader=>{
  shader.uniforms.hexSoilMap={value:soilMap};shader.uniforms.hexRockMap={value:rockMap};
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
   attribute vec4 hexSurfaceWeights;
   attribute float hexSurfaceOcclusion;
   varying float vHexSurfaceOcclusion;
   varying vec4 vHexSurfaceWeights;`).replace('#include <begin_vertex>',`#include <begin_vertex>
   vHexSurfaceWeights=hexSurfaceWeights;
   vHexSurfaceOcclusion=hexSurfaceOcclusion;`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
   uniform sampler2D hexSoilMap;
   uniform sampler2D hexRockMap;
   varying float vHexSurfaceOcclusion;
   varying vec4 vHexSurfaceWeights;`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 grassSample=texture2D(map,vMapUv).rgb;
   vec3 soilSample=texture2D(hexSoilMap,vMapUv*1.17).rgb;
   vec3 rockSample=texture2D(hexRockMap,vMapUv*.83).rgb;
   vec3 lum=vec3(.2126,.7152,.0722);
   vec4 weights=normalize(max(vHexSurfaceWeights,vec4(0.00001)));
   weights/=dot(weights,vec4(1.0));
   float surfaceGrain=dot(grassSample,lum)*weights.x+dot(soilSample,lum)*weights.y+dot(rockSample,lum)*weights.z+dot(soilSample,lum)*weights.w;
   float grainTone=mix(1.0,clamp(surfaceGrain*1.65,.72,1.18),.58);
   diffuseColor.rgb*=grainTone*(1.0-vHexSurfaceOcclusion);
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(dot(weights,vec4(.98,.99,.88,.94))+(surfaceGrain-.5)*.06,.8,1.0);`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 sigmaX=normalize(dFdx(-vViewPosition));
   vec3 sigmaY=normalize(dFdy(-vViewPosition));
   vec3 r1=cross(sigmaY,normal),r2=cross(normal,sigmaX);
   float determinant=dot(sigmaX,r1)*faceDirection;
   vec2 dh=vec2(dFdx(surfaceGrain),dFdy(surfaceGrain))*(.015+.025*weights.z);
   vec3 gradient=sign(determinant)*(dh.x*r1+dh.y*r2);
   normal=normalize(max(abs(determinant),.0001)*normal-gradient);
  `);
 };
 material.customProgramCacheKey=()=> 'hexland-organic-surface-v2';
 const weightCache=new Map<string,number[]>();
 const surfaceAt=(x:number,y:number)=>{
  const key=`${Math.round(x*10000)},${Math.round(y*10000)}`;
  let values=weightCache.get(key);if(values)return values;
  const {weights:w,slope}=field(x,y);
  const surface=sampleLayeredSurface(world,x,y,slope);
  values=surface?layeredSurfaceChannels(surface):terrainSurfaceWeights(w,slope,settings.geology);
  if(w.mountain>.001){
   const grass=foothillGrass(sampleGeologicalRelief(world,x,y),slope);
   const cover=values[2]*grass;
   values[0]+=cover;values[2]-=cover;
  }
  // Concave terrain and woodland litter retain a little ambient shade.
  const curvature=sampleTerrainCurvature(world,x,y);
  values.push(THREE.MathUtils.clamp(Math.max(0,curvature)*.035+w.forest*.035,0,.13));
  weightCache.set(key,values);return values;
 };
 const apply=(geometry:THREE.BufferGeometry,cx:number,cy:number)=>{
  const p=geometry.getAttribute('position'),colors:number[]=[],uv:number[]=[],weights:number[]=[],occlusion:number[]=[];
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)+cx,y=p.getY(i)+cy,c=colorAt(x,y);
   colors.push(c.r,c.g,c.b);uv.push(x*.5,y*.5);const surface=surfaceAt(x,y);weights.push(...surface.slice(0,4));occlusion.push(surface[4]!);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('hexSurfaceWeights',new THREE.Float32BufferAttribute(weights,4));
  geometry.setAttribute('hexSurfaceOcclusion',new THREE.Float32BufferAttribute(occlusion,1));
 };
 return {material,apply};
}
