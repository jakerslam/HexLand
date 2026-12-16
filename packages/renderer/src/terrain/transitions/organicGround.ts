import * as THREE from 'three';
import {sampleTerrainInfluences,TERRAIN_IDS,TERRAIN_TRANSITION_PRESETS,type TerrainTransitionSettings,type TerrainId,type WorldGraph} from '@hexlands/world';
import {MATERIAL_DEFINITIONS,type MaterialId,type MaterialSettingsById,type MaterialRuntime} from '../../materials/materialRegistry';
import {vegetationNoise} from '../forest/vegetationPlacement';

const ids:Record<TerrainId,MaterialId>={forest:'terrain.forest-soil',farmland:'terrain.agricultural-soil',pasture:'terrain.grass',clay:'terrain.clay',mountain:'terrain.mountain-rock',desert:'terrain.desert-sand',lake:'water.deep'};

export function createTerrainPigmentSampler(world:WorldGraph,overrides:MaterialSettingsById={},settings:TerrainTransitionSettings=TERRAIN_TRANSITION_PRESETS.classic){
 const palette=Object.fromEntries(TERRAIN_IDS.map(id=>[id,new THREE.Color(overrides[ids[id]]?.tint??MATERIAL_DEFINITIONS[ids[id]].baseColor)])) as Record<TerrainId,THREE.Color>;
 const cache=new Map<string,{r:number;g:number;b:number}>();
 const colorAt=(x:number,y:number)=>{
  const key=`${Math.round(x*10000)},${Math.round(y*10000)}`;let color=cache.get(key);if(color)return color;
  const w=sampleTerrainInfluences(world,x,y,settings),c=new THREE.Color(0,0,0);
  for(const id of TERRAIN_IDS){c.r+=palette[id].r*w[id];c.g+=palette[id].g*w[id];c.b+=palette[id].b*w[id];}
  const detail=.95+.08*vegetationNoise(world.seed+51,x*1.6,y*1.6);
  color={r:c.r*detail,g:c.g*detail,b:c.b*detail};cache.set(key,color);return color;
 };
 return colorAt;
}
/** Shared world-space pigment and UVs. Each tile samples the same field at shared edges. */
export function createOrganicGround(world:WorldGraph,runtime:MaterialRuntime,overrides:MaterialSettingsById,settings:TerrainTransitionSettings=TERRAIN_TRANSITION_PRESETS.classic){
 const colorAt=createTerrainPigmentSampler(world,overrides,settings);
 const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,map:runtime.texture('terrain.grass'),roughness:.97,side:THREE.DoubleSide});
 // Reuse the existing painted ground texture as neutral pigment over the shared palette.
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float pigment = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
   diffuseColor.rgb = vec3(mix(1.0, clamp(pigment * 1.65, 0.72, 1.18), 0.58));`);
 };
 material.customProgramCacheKey=()=> 'hexland-organic-pigment-v1';
 const apply=(geometry:THREE.BufferGeometry,cx:number,cy:number)=>{
  const p=geometry.getAttribute('position'),colors:number[]=[],uv:number[]=[];
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)+cx,y=p.getY(i)+cy,c=colorAt(x,y);
   colors.push(c.r,c.g,c.b);uv.push(x*.5,y*.5);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 };
 return {material,apply};
}
