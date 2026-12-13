import {useEffect,useRef,useState,type ReactNode} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {commandRejectionReason,constructionSiteReason,type GameState} from '@hexlands/engine';
import {seededRandom,type WorldConnection,type WorldGraph} from '@hexlands/world';
import {RULESET} from '@hexlands/content';
import {CONNECTION_PICK_TOLERANCE_PX,NODE_PICK_TOLERANCE_PX,pickConnectionAt,pickNodeAt,type ScreenConnection,type ScreenNode,type ScreenPoint} from './picking';
import {createForestLayer,type ForestRenderOptions} from './terrain/forest/ForestTile';
import {createMountainLayer,type MountainRenderOptions} from './terrain/mountain/MountainTile';
import {createLakeLayer,type LakeRenderOptions} from './terrain/lake/LakeTile';
import {createFarmlandLayer,type FarmlandRenderOptions} from './terrain/farmland/FarmlandTile';
import {createClayLayer,type ClayRenderOptions} from './terrain/clay/ClayTile';
import {createPastureLayer,type PastureRenderOptions} from './terrain/pasture/PastureTile';
import {createRoadGeometry} from './roadGeometry';
import {buildingBaseHeight,roadNodeHeight,roadSurfaceHeight} from './terrain/terrainPlacement';
import {buildingVisualRotation} from './terrain/buildingFootprint';
import {ART_LIGHTING_PRESETS,ROAD_ART} from './visualConfiguration';
import {createMaterialRuntime,type MaterialAliases,type MaterialId,type MaterialRuntime,type MaterialSettingsById} from './materials/materialRegistry';
export type {ForestRenderOptions} from './terrain/forest/ForestTile';
export type {MountainRenderOptions} from './terrain/mountain/MountainTile';
export type {LakeRenderOptions} from './terrain/lake/LakeTile';
export type {FarmlandRenderOptions} from './terrain/farmland/FarmlandTile';
export type {ClayRenderOptions} from './terrain/clay/ClayTile';
export type {PastureRenderOptions} from './terrain/pasture/PastureTile';
export type {ForestVariant} from './terrain/forest/forestComposition';
export {ART_CAMERA_PRESETS,ART_LIGHTING_PRESETS,ROAD_ART} from './visualConfiguration';
export type {ArtLightingPreset} from './visualConfiguration';
export {MATERIAL_DEFINITIONS,MATERIAL_IDS,materialIdsForCategory,getMaterialDefinition,createMaterialRuntime} from './materials/materialRegistry';
export type {MaterialId,MaterialCategory,MaterialDefinition,MaterialPreviewShape,MaterialSettings,MaterialSettingsById,MaterialRuntime} from './materials/materialRegistry';

type Mode='inspect'|'road'|'settlement'|'upgrade'|'robber';
export type CityModelPreview='city'|'town-hall'|'marketplace'|'brewery'|'furnace'|'windmill';
type SpatialPick={kind:'node'|'connection';id:string};
type Pick=SpatialPick|{kind:'tile';id:string};
type View={x:number;y:number;zoom:number};
type StaticWorldLayer={world:WorldGraph;settingsKey:string;group:THREE.Group;tileMeshes:THREE.Object3D[];boundaries:THREE.Object3D[];geometries:THREE.BufferGeometry[];materials:THREE.Material[];textures:THREE.Texture[];materialRuntime:MaterialRuntime};
export interface ForestRenderStats{fps:number;drawCalls:number;triangles:number;geometries:number;textures:number;cpuRenderP95Ms?:number;animationUpdateP95Ms?:number;initializationMs?:number;estimatedTextureMemoryBytes?:number}
let cachedWorldLayer:StaticWorldLayer|null=null;
type TerrainLayer={group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[]};
const cachedTerrainLayers=new Map<string,{world:WorldGraph;key:string;layer:TerrainLayer;runtime:MaterialRuntime}>();
function terrainLayer<T extends TerrainLayer>(kind:string,world:WorldGraph,key:string,settings:MaterialSettingsById|undefined,previewId:MaterialId|undefined,build:(runtime:MaterialRuntime)=>T):T{
 const cached=cachedTerrainLayers.get(kind);
 if(cached?.world===world&&cached.key===key)return cached.layer as T;
 if(cached){cached.layer.group.removeFromParent();for(const geometry of cached.layer.geometries)geometry.dispose();for(const material of cached.layer.materials)material.dispose();cached.runtime.dispose();}
 const runtime=createMaterialRuntime(settings??{},materialAliasesForPreview(previewId)),layer=build(runtime);
 cachedTerrainLayers.set(kind,{world,key,layer,runtime});
 return layer;
}
let cachedVillageModel:THREE.Group|null=null;
let villageModelRequest:Promise<THREE.Group>|null=null;
let cachedCityModel:THREE.Group|null=null;
let cachedCityAnimations:THREE.AnimationClip[]=[];
let cityModelRequest:Promise<THREE.Group>|null=null;
type StandaloneCityComponent='windmill'|'brewery'|'furnace';
const cachedCityComponents:Partial<Record<StandaloneCityComponent,THREE.Group>>={};
const cityComponentRequests:Partial<Record<StandaloneCityComponent,Promise<THREE.Group>>>={};

function loadVillageModel(){
 if(cachedVillageModel)return Promise.resolve(cachedVillageModel);
 if(!villageModelRequest){
  const loader=new GLTFLoader();
  villageModelRequest=loader.loadAsync('/assets/buildings/hexland-village.glb?revision=7').then(gltf=>{
   cachedVillageModel=gltf.scene;
   cachedVillageModel.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;}});
   return cachedVillageModel;
  });
 }
 return villageModelRequest;
}

function loadCityModel(){
 if(cachedCityModel)return Promise.resolve(cachedCityModel);
 if(!cityModelRequest){
  const loader=new GLTFLoader();
  cityModelRequest=loader.loadAsync('/assets/buildings/hexland-city.glb?revision=3').then(gltf=>{
   cachedCityModel=gltf.scene;cachedCityAnimations=gltf.animations;
   cachedCityModel.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;}});
   return cachedCityModel;
  });
 }
 return cityModelRequest;
}

function loadCityComponent(component:StandaloneCityComponent){
 if(cachedCityComponents[component])return Promise.resolve(cachedCityComponents[component]!);
 if(!cityComponentRequests[component]){
  const loader=new GLTFLoader();
  cityComponentRequests[component]=loader.loadAsync(`/assets/buildings/hexland-${component}.glb?revision=1`).then(gltf=>{
   const model=gltf.scene;model.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;}});cachedCityComponents[component]=model;return model;
  });
 }
 return cityComponentRequests[component]!;
}

function cloneVillageModel(tint:string,opacity:number,ownedMaterials:THREE.Material[]){
 const model=cachedVillageModel!.clone(true);
 // The board renderer is Z-up; glTF stores this asset with Y-up coordinates.
 model.rotation.x=Math.PI/2;
 model.traverse(object=>{
  if(!(object instanceof THREE.Mesh))return;
  const cloneMaterial=(source:THREE.Material)=>{
   const material=source.clone();
   if(/owner[_ ]roof/i.test(source.name)&&(material as THREE.MeshStandardMaterial).color)(material as THREE.MeshStandardMaterial).color.set(tint);
   material.transparent=opacity<1||source.transparent;
   material.opacity=opacity;
   material.depthWrite=opacity>=1&&source.depthWrite;
   material.side=THREE.DoubleSide;
   ownedMaterials.push(material);
   return material;
  };
  object.material=Array.isArray(object.material)?object.material.map(cloneMaterial):cloneMaterial(object.material);
 });
 return model;
}

function cloneCityModel(tint:string,opacity:number,ownedMaterials:THREE.Material[],preview:CityModelPreview='city'){
 const model=cachedCityModel!.clone(true),composition=model.getObjectByName('City_Composition'),library=model.getObjectByName('City_Component_Library');
 model.rotation.x=Math.PI/2;
 if(composition&&library){
  const libraryPreview=preview==='brewery'||preview==='furnace';
  composition.visible=!libraryPreview;library.visible=libraryPreview;
  if(preview==='city'){
   for(const child of composition.children)child.visible=true;
   for(const child of library.children)child.visible=false;
  }else if(libraryPreview){
   for(const child of composition.children)child.visible=false;
   for(const child of library.children)child.visible=child.name===(preview==='brewery'?'Asset_Brewery':'Asset_Furnace');
  }else{
   const target=preview==='town-hall'?'City_TownHall':preview==='marketplace'?'City_Marketplace':'City_Landmark_Windmill';
   for(const child of composition.children)child.visible=child.name===target;
   for(const child of library.children)child.visible=false;
  }
 }
 model.traverse(object=>{
  if(!(object instanceof THREE.Mesh))return;
  const cloneMaterial=(source:THREE.Material)=>{
   const material=source.clone();
   if(/owner[_ ]roof/i.test(source.name)&&(material as THREE.MeshStandardMaterial).color)(material as THREE.MeshStandardMaterial).color.set(tint);
   material.transparent=opacity<1||source.transparent;material.opacity=opacity;material.depthWrite=opacity>=1&&source.depthWrite;material.side=THREE.DoubleSide;ownedMaterials.push(material);return material;
  };
  object.material=Array.isArray(object.material)?object.material.map(cloneMaterial):cloneMaterial(object.material);
 });
 return model;
}

function cloneStandaloneCityComponent(component:StandaloneCityComponent,tint:string,opacity:number,ownedMaterials:THREE.Material[]){
 const model=cachedCityComponents[component]!.clone(true);model.rotation.x=Math.PI/2;
 model.traverse(object=>{
  if(!(object instanceof THREE.Mesh))return;
  const cloneMaterial=(source:THREE.Material)=>{const material=source.clone();if(/owner[_ ]roof/i.test(source.name)&&(material as THREE.MeshStandardMaterial).color)(material as THREE.MeshStandardMaterial).color.set(tint);material.transparent=opacity<1||source.transparent;material.opacity=opacity;material.depthWrite=opacity>=1&&source.depthWrite;material.side=THREE.DoubleSide;ownedMaterials.push(material);return material;};
  object.material=Array.isArray(object.material)?object.material.map(cloneMaterial):cloneMaterial(object.material);
 });
 return model;
}

const VILLAGE_CHIMNEY_POSITIONS:[[number,number,number],[number,number,number],[number,number,number]]=[[-.14,.344,-.0125],[.14,.400,-.0055],[0,.316,-.275]];
const CITY_CHIMNEY_POSITIONS:[[number,number,number],[number,number,number],[number,number,number]]=[[-.005,.288,-.254],[-.24,.325,.056],[-.005,.269,.023]];
const SMOKE_CYCLE_SECONDS=4.4,SMOKE_PUFF_LIFETIME=2.35;

function createSmokeTexture(){
 const canvas=document.createElement('canvas');canvas.width=96;canvas.height=96;
 const context=canvas.getContext('2d');if(!context)throw new Error('Unable to create chimney smoke texture.');
 for(const [x,y,radius] of [[48,45,29],[31,53,20],[64,55,21],[48,30,18]] as const){
  const gradient=context.createRadialGradient(x,y,1,x,y,radius);
  gradient.addColorStop(0,'rgba(242,244,239,.72)');gradient.addColorStop(.48,'rgba(227,231,226,.48)');gradient.addColorStop(1,'rgba(218,224,220,0)');
  context.fillStyle=gradient;context.fillRect(x-radius,y-radius,radius*2,radius*2);
 }
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
type ChimneySmokePuff={position:THREE.Vector3;phase:number};
function updateChimneySmoke(mesh:THREE.InstancedMesh,puffs:ChimneySmokePuff[],camera:THREE.Camera,time:number){
 const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),scale=new THREE.Vector3(),color=new THREE.Color(),low=new THREE.Color('#b8c2c1'),high=new THREE.Color('#edf0e9');
 for(let index=0;index<puffs.length;index++){
  const puff=puffs[index],age=(time+puff.phase+SMOKE_CYCLE_SECONDS*2)%SMOKE_CYCLE_SECONDS,visible=age<SMOKE_PUFF_LIFETIME,progress=visible?age/SMOKE_PUFF_LIFETIME:0,fade=visible?Math.sin(Math.PI*progress):0,radius=visible?(.038+.058*progress)*Math.pow(fade,.42):0;
  position.copy(puff.position);position.x+=Math.sin(age*1.6+puff.phase)*.012;position.y+=Math.cos(age*1.25+puff.phase)*.01;position.z+=.035+progress*.22;
  scale.set(radius*1.35,radius,1);matrix.compose(position,camera.quaternion,scale);mesh.setMatrixAt(index,matrix);color.copy(low).lerp(high,progress);mesh.setColorAt(index,color);
 }
 mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
}

type WindmillPlayer={mixer?:THREE.AnimationMixer;rotor?:THREE.Object3D;bounds:THREE.Sphere;elapsed:number;startRotation:number};
function createWindmillPlayer(model:THREE.Object3D,preferRuntime=false):WindmillPlayer|null{
 const bounds=new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere()),mixer=new THREE.AnimationMixer(model),clip=preferRuntime?undefined:cachedCityAnimations.find(animation=>/windmill_rotation/i.test(animation.name))??cachedCityAnimations[0];
 if(clip){mixer.clipAction(clip).play();return{mixer,bounds,elapsed:0,startRotation:0};}
 const rotor=model.getObjectByName('Windmill_Rotor');return rotor?{rotor,bounds,elapsed:0,startRotation:rotor.rotation.y}:null;
}

function forestGroundGeometry(seed:number,tileId:string){
 let hash=2166136261;for(let i=0;i<tileId.length;i++)hash=Math.imul(hash^tileId.charCodeAt(i),16777619);
 const random=seededRandom((seed^hash)>>>0),segments=24,rings=[1,.74,.48,.23],positions:number[]=[],uvs:number[]=[],indices:number[]=[];
 for(const radius of rings)for(let i=0;i<segments;i++){
  const angle=i/segments*Math.PI*2,unitX=Math.cos(angle),unitY=Math.sin(angle),sector=Math.floor(angle/(Math.PI/3)),normalAngle=(sector+.5)*Math.PI/3,boundaryRadius=Math.cos(Math.PI/6)/Math.cos(angle-normalAngle),scale=radius*boundaryRadius,x=unitX*scale,y=unitY*scale,height=radius===1?0:.012+random()*(radius<.3?.014:.032);
  positions.push(x,y,height);uvs.push(x,y);
 }
 for(let ring=0;ring<rings.length-1;ring++)for(let i=0;i<segments;i++){
  const next=(i+1)%segments,a=ring*segments+i,b=ring*segments+next,c=(ring+1)*segments+next,d=(ring+1)*segments+i;indices.push(a,b,c,a,c,d);
 }
 const centerIndex=positions.length/3;positions.push(0,0,.012+random()*.018);uvs.push(.5,.5);
 for(let i=0;i<segments;i++)indices.push((rings.length-1)*segments+i,(rings.length-1)*segments+(i+1)%segments,centerIndex);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

function lakeSurfaceGeometry(){
 const segments=48,rings=[1,.82,.64,.46,.28,.1],positions:number[]=[],colors:number[]=[],uvs:number[]=[],indices:number[]=[],edge=new THREE.Color('#8cd2dd'),mid=new THREE.Color('#56acc8'),deep=new THREE.Color('#367fa8');
 for(const radius of rings)for(let i=0;i<segments;i++){
  const angle=i/segments*Math.PI*2,unitX=Math.cos(angle),unitY=Math.sin(angle),sector=Math.floor(angle/(Math.PI/3)),normalAngle=(sector+.5)*Math.PI/3,boundaryRadius=Math.cos(Math.PI/6)/Math.cos(angle-normalAngle),scale=radius*boundaryRadius,x=unitX*scale,y=unitY*scale;
  positions.push(x,y,.025);uvs.push(x,y);const inward=THREE.MathUtils.clamp((1-radius)/.58,0,1),color=inward<.55?edge.clone().lerp(mid,inward/.55):mid.clone().lerp(deep,(inward-.55)/.45);colors.push(color.r,color.g,color.b);
 }
 for(let ring=0;ring<rings.length-1;ring++)for(let i=0;i<segments;i++){
  const next=(i+1)%segments,a=ring*segments+i,b=ring*segments+next,c=(ring+1)*segments+next,d=(ring+1)*segments+i;indices.push(a,b,c,a,c,d);
 }
 const centerIndex=positions.length/3;positions.push(0,0,.025);uvs.push(0,0);colors.push(deep.r,deep.g,deep.b);
 for(let i=0;i<segments;i++)indices.push((rings.length-1)*segments+i,(rings.length-1)*segments+(i+1)%segments,centerIndex);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

function fittedWorldView(world:WorldGraph,width:number,height:number,tiltDegrees:number,rotationDegrees:number){
 const aspect=Math.max(.25,width/Math.max(1,height)),camera=new THREE.OrthographicCamera(-8.5*aspect,8.5*aspect,8.5,-8.5,.1,100),centers=Object.values(world.tiles).map(tile=>({tile,x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)}));
 if(!centers.length)return{x:0,y:0,zoom:1};
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(const center of centers)for(let i=0;i<6;i++){const angle=i*Math.PI/3,x=center.x+Math.cos(angle)*1.08,y=center.y+Math.sin(angle)*1.08;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 const x=(minX+maxX)/2,y=(minY+maxY)/2,rotation=THREE.MathUtils.degToRad(rotationDegrees),tilt=THREE.MathUtils.degToRad(tiltDegrees),distance=30;camera.up.set(0,0,1);camera.position.set(x+Math.sin(rotation)*Math.sin(tilt)*distance,y-Math.cos(rotation)*Math.sin(tilt)*distance,Math.cos(tilt)*distance);camera.lookAt(x,y,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 let extentX=0,extentY=0;const include=(px:number,py:number,z:number)=>{const point=new THREE.Vector3(px,py,z).project(camera);extentX=Math.max(extentX,Math.abs(point.x));extentY=Math.max(extentY,Math.abs(point.y));};
 for(const center of centers){for(let i=0;i<6;i++){const angle=i*Math.PI/3;include(center.x+Math.cos(angle)*1.08,center.y+Math.sin(angle)*1.08,0);}include(center.x,center.y,center.tile.terrainId==='mountain'?2.45:center.tile.terrainId==='forest'?2.05:1.55);if(center.tile.terrainId==='mountain')for(let i=0;i<6;i++){const angle=i*Math.PI/3;include(center.x+Math.cos(angle)*.62,center.y+Math.sin(angle)*.62,2.2);}}
 for(const node of Object.values(world.nodes))include(node.x,node.y,1.55);
 const portraitLayout=width<=900&&height>width,fitHorizontal=width<=520&&portraitLayout ? .94 : portraitLayout ? .86 : .9,fitVertical=portraitLayout ? .7 : .84,zoom=THREE.MathUtils.clamp(Math.min(fitHorizontal/Math.max(.01,extentX),fitVertical/Math.max(.01,extentY)),.32,2.5);
 if(portraitLayout){const screenShift=Math.min(160,height*.16),worldShift=screenShift*17/(Math.max(1,height)*zoom);return{x:x+Math.sin(rotation)*Math.cos(tilt)*worldShift,y:y-Math.cos(rotation)*Math.cos(tilt)*worldShift,zoom};}
 return{x,y,zoom};
}

function artBackdropTexture(color:string){
 const canvas=document.createElement('canvas');canvas.width=8;canvas.height=256;const context=canvas.getContext('2d');
 if(context){const base=new THREE.Color(color),gradient=context.createLinearGradient(0,0,0,canvas.height);gradient.addColorStop(0,base.clone().lerp(new THREE.Color('#eef4e9'),.24).getStyle());gradient.addColorStop(.56,base.getStyle());gradient.addColorStop(1,base.clone().multiplyScalar(.86).getStyle());context.fillStyle=gradient;context.fillRect(0,0,canvas.width,canvas.height);const glow=context.createRadialGradient(2,40,0,2,40,175);glow.addColorStop(0,'rgba(255,255,255,.16)');glow.addColorStop(1,'rgba(255,255,255,0)');context.fillStyle=glow;context.fillRect(0,0,canvas.width,canvas.height);}
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}

function materialAliasesForPreview(id?:MaterialId):MaterialAliases{
 if(!id)return{};
 if(id==='terrain.exposed-dirt')return{'terrain.clay':id};
 if(id==='terrain.shoreline-sand')return{'terrain.grass':id};
 if(id==='architecture.rough-stone')return{'architecture.cut-stone':id};
 if(id==='architecture.roof-shingles')return{'architecture.roof-tiles':id};
 if(id==='architecture.metal')return{'architecture.timber':id};
 if(id.startsWith('infrastructure.'))return{'infrastructure.worn-dirt':id};
 if(id.startsWith('water.')&&id!=='water.surface-detail')return{'water.deep':id};
 return{};
}

function staticWorldLayer(world:WorldGraph,settings:MaterialSettingsById={},previewId?:MaterialId):StaticWorldLayer {
 const settingsKey=JSON.stringify({settings,previewId});
 if(cachedWorldLayer?.world===world&&cachedWorldLayer.settingsKey===settingsKey)return cachedWorldLayer;
 if(cachedWorldLayer){cachedWorldLayer.group.removeFromParent();for(const geometry of cachedWorldLayer.geometries)geometry.dispose();for(const material of cachedWorldLayer.materials)material.dispose();for(const texture of cachedWorldLayer.textures)texture.dispose();cachedWorldLayer.materialRuntime.dispose();}
 const group=new THREE.Group(),tileMeshes:THREE.Object3D[]=[],boundaries:THREE.Object3D[]=[],geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],textures:THREE.Texture[]=[],terrainMaterials=new Map<MaterialId,THREE.MeshStandardMaterial>(),materialRuntime=createMaterialRuntime(settings,materialAliasesForPreview(previewId));
 const hexShape=new THREE.Shape();for(let i=0;i<6;i++){const angle=i*Math.PI/3,x=Math.cos(angle),y=Math.sin(angle);i===0?hexShape.moveTo(x,y):hexShape.lineTo(x,y);}hexShape.closePath();
 for(const tile of Object.values(world.tiles)){
  const pos={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},geometry=tile.terrainId==='forest'?forestGroundGeometry(world.seed,tile.id):tile.terrainId==='lake'?lakeSurfaceGeometry():new THREE.ShapeGeometry(hexShape);geometries.push(geometry);
  // ShapeGeometry uses its local XY coordinates as UVs. Remap this unit hex to
  // the full 0..1 range so each terrain SVG is drawn once across its own tile.
  const uv=geometry.getAttribute('uv');let hash=2166136261;for(const character of tile.id)hash=Math.imul(hash^character.charCodeAt(0),16777619);const random=seededRandom((world.seed^hash)>>>0),offsetU=random(),offsetV=random(),angle=tile.terrainId==='farmland'?0:random()*Math.PI*2,cos=Math.cos(angle),sin=Math.sin(angle);for(let i=0;i<uv.count;i++){const u=(uv.getX(i)+1)/2-.5,v=(uv.getY(i)+1)/2-.5;uv.setXY(i,(u*cos-v*sin)+.5+offsetU,(u*sin+v*cos)+.5+offsetV);}uv.needsUpdate=true;
  const materialId:MaterialId=tile.terrainId==='forest'?'terrain.forest-soil':tile.terrainId==='mountain'?'terrain.mountain-rock':tile.terrainId==='clay'?'terrain.clay':tile.terrainId==='farmland'?'terrain.agricultural-soil':tile.terrainId==='pasture'?'terrain.grass':tile.terrainId==='desert'?'terrain.desert-sand':'water.deep';let terrainMaterial=terrainMaterials.get(materialId);if(!terrainMaterial){terrainMaterial=materialRuntime.standard(materialId,{}, {color:tile.terrainId==='lake'?'#ffffff':undefined,vertexColors:tile.terrainId==='lake',side:THREE.DoubleSide});terrainMaterials.set(materialId,terrainMaterial);materials.push(terrainMaterial);}const mesh=new THREE.Mesh(geometry,terrainMaterial);mesh.scale.set(.998,.998,1);mesh.position.set(pos.x,pos.y,0);mesh.userData={kind:'tile',id:tile.id};mesh.receiveShadow=tile.terrainId!=='pasture'&&tile.terrainId!=='clay';group.add(mesh);tileMeshes.push(mesh);
 }
 for(const connection of Object.values(world.connections).filter(connection=>connection.kind==='perimeter')){const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId],borderZ=connection.adjacentTileIds.some(tileId=>['clay','mountain'].includes(world.tiles[tileId]?.terrainId??''))?.045:.16,geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a.x,a.y,borderZ),new THREE.Vector3(b.x,b.y,borderZ)]),border=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:'#25241f',transparent:true,opacity:.56}));geometries.push(geometry);materials.push(border.material);group.add(border);boundaries.push(border);}
 cachedWorldLayer={world,settingsKey,group,tileMeshes,boundaries,geometries,materials,textures,materialRuntime};return cachedWorldLayer;
}

function buildingVisualSeed(worldSeed:number,nodeId:string){let hash=(worldSeed^2166136261)>>>0;for(const character of nodeId)hash=Math.imul(hash^character.charCodeAt(0),16777619);return hash>>>0;}

export function WorldView({state,mode,onPick,onHover,overlays,forestOptions,mountainOptions,lakeOptions,farmlandOptions,clayOptions,pastureOptions,materialOverrides,materialPreviewId,cityModelPreview='city',animationPaused=false,onRenderStats,onCanvas,onCapture}:{state:GameState;mode:Mode;onPick:(kind:Pick['kind'],id:string)=>void;onHover?:(target:(SpatialPick&{legal:boolean;reason?:string})|null)=>void;overlays?:ReactNode;forestOptions?:ForestRenderOptions;mountainOptions?:MountainRenderOptions;lakeOptions?:LakeRenderOptions;farmlandOptions?:FarmlandRenderOptions;clayOptions?:ClayRenderOptions;pastureOptions?:PastureRenderOptions;materialOverrides?:MaterialSettingsById;materialPreviewId?:MaterialId;cityModelPreview?:CityModelPreview;animationPaused?:boolean;onRenderStats?:(stats:ForestRenderStats)=>void;onCanvas?:(canvas:HTMLCanvasElement|null)=>void;onCapture?:(capture:(()=>string)|null)=>void}) {
 const [allowCanvasInit,setAllowCanvasInit]=useState(false),[canvasReady,setCanvasReady]=useState(false),firstFrameRef=useRef(false);
 const [villageAssetReady,setVillageAssetReady]=useState(Boolean(cachedVillageModel));
 const [cityAssetReady,setCityAssetReady]=useState(Boolean(cachedCityModel));
 useEffect(()=>{
  let secondFrame=0;
  const firstFrame=requestAnimationFrame(()=>{secondFrame=requestAnimationFrame(()=>setAllowCanvasInit(true));});
  return()=>{cancelAnimationFrame(firstFrame);cancelAnimationFrame(secondFrame);};
 },[]);
 useEffect(()=>{
  let active=true;
  const standalone=forestOptions?.gallery&&['windmill','brewery','furnace'].includes(cityModelPreview)?cityModelPreview as StandaloneCityComponent:null;
  if(standalone)setCityAssetReady(false);
  loadVillageModel().then(()=>{if(active)setVillageAssetReady(true);}).catch(()=>{if(active)setVillageAssetReady(false);});
  const cityLoads:Promise<unknown>[]=[loadCityModel()];if(standalone)cityLoads.push(loadCityComponent(standalone));
  Promise.all(cityLoads).then(()=>{if(active)setCityAssetReady(true);}).catch(()=>{if(active)setCityAssetReady(false);});
  return()=>{active=false;};
 },[cityModelPreview,forestOptions?.gallery]);
 const useKayKitVillage=villageAssetReady&&cachedVillageModel!==null;
 const useKayKitCity=cityAssetReady&&cachedCityModel!==null;
 const host=useRef<HTMLDivElement>(null),popLayerRef=useRef<HTMLDivElement>(null),refreshPopPositionsRef=useRef<()=>void>(()=>{}),rendererRef=useRef<THREE.WebGLRenderer|null>(null),labelLayerRef=useRef<HTMLDivElement>(null),pickRef=useRef(onPick),hoverRef=useRef(onHover),viewRef=useRef<View|null>(null),manualViewRef=useRef(false),pointerPositionRef=useRef<ScreenPoint|null>(null),canvasCallbackRef=useRef(onCanvas),captureCallbackRef=useRef(onCapture),animationPausedRef=useRef(animationPaused);
 const statsRef=useRef(onRenderStats),worldViewRef=useRef<WorldGraph|null>(null);pickRef.current=onPick;hoverRef.current=onHover;statsRef.current=onRenderStats;canvasCallbackRef.current=onCanvas;captureCallbackRef.current=onCapture;animationPausedRef.current=animationPaused;
 const density=forestOptions?.density??1,detailDensity=forestOptions?.detailDensity??1,variant=forestOptions?.variant??'auto',forestSpecies=forestOptions?.species??'mixed',variantMapKey=JSON.stringify(forestOptions?.variantByTile??{}),showProductivity=forestOptions?.showProductivity??true,showBoundaries=forestOptions?.showBoundaries??true,showInfrastructure=forestOptions?.showInfrastructure??true,wireframe=forestOptions?.wireframe??false,lightDirection=forestOptions?.lightDirection??ART_LIGHTING_PRESETS.daylight.direction,lightIntensity=forestOptions?.lightIntensity??ART_LIGHTING_PRESETS.daylight.intensity,ambientIntensity=forestOptions?.ambientIntensity??ART_LIGHTING_PRESETS.daylight.ambient,lightColor=forestOptions?.lightColor??ART_LIGHTING_PRESETS.daylight.light,hemisphereSkyColor=forestOptions?.hemisphereSkyColor??ART_LIGHTING_PRESETS.daylight.sky,hemisphereGroundColor=forestOptions?.hemisphereGroundColor??ART_LIGHTING_PRESETS.daylight.ground,shadowIntensity=forestOptions?.shadowIntensity??ART_LIGHTING_PRESETS.daylight.shadowIntensity,shadows=forestOptions?.shadows??true,backgroundColor=forestOptions?.backgroundColor??ART_LIGHTING_PRESETS.daylight.background,cameraTilt=forestOptions?.cameraTilt??0,cameraRotation=forestOptions?.cameraRotation??0,cameraZoom=forestOptions?.zoom??(state.world.radius===2?1.4:state.world.radius===3?1.15:.85),gallery=forestOptions?.gallery??false;
 const currentRoads=new Map(Object.values(state.roads).map(road=>[road.connectionId,road.ownerId])),currentStructures=new Map(Object.values(state.structures).map(structure=>[structure.nodeId,`${structure.ownerId}:${structure.level}`])),previousRoadsRef=useRef<Map<string,string>|null>(null),previousStructuresRef=useRef<Map<string,string>|null>(null),newRoadIds=new Set(previousRoadsRef.current?[...currentRoads].filter(([id,owner])=>previousRoadsRef.current?.get(id)!==owner).map(([id])=>id):[]),newStructureIds=new Set(previousStructuresRef.current?[...currentStructures].filter(([id,signature])=>previousStructuresRef.current?.get(id)!==signature).map(([id])=>id):[]);
 const roadKey=JSON.stringify(Object.values(state.roads).map(road=>[road.connectionId,road.ownerId])),structureKey=JSON.stringify(Object.values(state.structures).map(structure=>[structure.nodeId,structure.ownerId,structure.level])),playerColorKey=state.players.map(player=>`${player.id}:${player.color}`).join('|'),materialOverridesKey=JSON.stringify(materialOverrides??{}),legalityKey=`${state.phase}:${state.turnStep}:${state.activePlayerIndex}:${state.setupIndex}:${state.robberTileId}:${state.pendingSetupSettlementNodeId??''}`;
 useEffect(()=>{
  if(!allowCanvasInit)return;
  const root=host.current,labelLayer=labelLayerRef.current;if(!root||!labelLayer)return;const initializationStarted=performance.now();labelLayer.replaceChildren();
  const scene=new THREE.Scene(),backgroundTexture=artBackdropTexture(backgroundColor);scene.background=backgroundTexture;
  const camera=new THREE.OrthographicCamera(-11,11,8,-8,.1,100),sameWorld=worldViewRef.current===state.world,savedView=sameWorld&&manualViewRef.current?viewRef.current:null,fit=fittedWorldView(state.world,root.clientWidth,root.clientHeight,cameraTilt,cameraRotation),rotation=THREE.MathUtils.degToRad(cameraRotation),tilt=THREE.MathUtils.degToRad(cameraTilt),distance=30;worldViewRef.current=state.world;if(!sameWorld){viewRef.current=null;manualViewRef.current=false;}let userAdjusted=Boolean(savedView),targetX=gallery?0:savedView?.x??fit.x,targetY=gallery?0:savedView?.y??fit.y;
  const orientCamera=()=>{if(cameraTilt<.5){camera.up.set(gallery?Math.sin(rotation):0,gallery?Math.cos(rotation):1,0);camera.position.set(targetX,targetY,distance);}else{camera.up.set(0,0,1);camera.position.set(targetX+Math.sin(rotation)*Math.sin(tilt)*distance,targetY-Math.cos(rotation)*Math.sin(tilt)*distance,Math.cos(tilt)*distance);}camera.lookAt(targetX,targetY,0);};
  orientCamera();camera.zoom=gallery?cameraZoom:savedView?.zoom??fit.zoom;camera.updateProjectionMatrix();
  const renderer=rendererRef.current??new THREE.WebGLRenderer({antialias:true,alpha:false});if(!rendererRef.current){rendererRef.current=renderer;renderer.setPixelRatio(Math.min(devicePixelRatio*(gallery||window.innerWidth<700?1:1.25),gallery||window.innerWidth<700?2:2.5));renderer.setSize(root.clientWidth,root.clientHeight);}renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=shadows;renderer.shadowMap.type=THREE.PCFSoftShadowMap;if(renderer.domElement.parentElement!==root)root.appendChild(renderer.domElement);canvasCallbackRef.current?.(renderer.domElement);captureCallbackRef.current?.(()=>{renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');});
  const hemisphere=new THREE.HemisphereLight(hemisphereSkyColor,hemisphereGroundColor,ambientIntensity);hemisphere.position.set(0,0,1);scene.add(hemisphere);
  const sunAngle=THREE.MathUtils.degToRad(lightDirection),sun=new THREE.DirectionalLight(lightColor,lightIntensity);sun.position.set(Math.cos(sunAngle)*9,Math.sin(sunAngle)*9,15);sun.castShadow=shadows;sun.shadow.intensity=shadowIntensity;sun.shadow.mapSize.set(3072,3072);sun.shadow.camera.left=-13;sun.shadow.camera.right=13;sun.shadow.camera.top=13;sun.shadow.camera.bottom=-13;sun.shadow.camera.near=.5;sun.shadow.camera.far=44;sun.shadow.bias=-.0005;sun.shadow.normalBias=.025;sun.shadow.radius=3;scene.add(sun,sun.target);
  const targetObjects=new Map<string,THREE.Object3D>(),materials:THREE.Material[]=[],geometries:THREE.BufferGeometry[]=[],textures:THREE.Texture[]=[],windmillPlayers:WindmillPlayer[]=[],smokeEmitters:{parent:THREE.Object3D;localPosition:THREE.Vector3;phase:number}[]=[],landingAnimations:{object:THREE.Object3D;targetZ:number;startedAt:number;duration:number}[]=[],motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)'),materialRuntime=createMaterialRuntime(materialOverrides,materialAliasesForPreview(materialPreviewId));
  const addLandingAnimation=(object:THREE.Object3D,targetZ:number)=>{if(motionPreference.matches||animationPausedRef.current){object.position.z=targetZ;return;}object.position.z=targetZ+.42;landingAnimations.push({object,targetZ,startedAt:performance.now(),duration:540});};
  const addSmokeEmitters=(parent:THREE.Object3D,nodeId:string,positions:readonly (readonly [number,number,number])[])=>{const phase=buildingVisualSeed(state.world.seed,`${nodeId}:chimney`)/0xffffffff*SMOKE_CYCLE_SECONDS;positions.forEach((position,index)=>smokeEmitters.push({parent,localPosition:new THREE.Vector3(...position),phase:(phase+index*.73)%SMOKE_CYCLE_SECONDS}));};
  const worldLayer=staticWorldLayer(state.world,materialOverrides,materialPreviewId);scene.add(worldLayer.group);const tileMeshes=worldLayer.tileMeshes;for(const boundary of worldLayer.boundaries)boundary.visible=showBoundaries;
  let updateOcean=()=>{};
  if(!gallery){
   const oceanShape=new THREE.Shape();
   for(let side=0;side<6;side++){const angle=side*Math.PI/3;side?oceanShape.lineTo(Math.cos(angle),Math.sin(angle)):oceanShape.moveTo(Math.cos(angle),Math.sin(angle));}
   oceanShape.closePath();
   const oceanGeometry=new THREE.ShapeGeometry(oceanShape),oceanMaterial=new THREE.MeshBasicMaterial({color:'#ffffff',side:THREE.DoubleSide});
   const oceanTiles=[] as {q:number;r:number}[];
   for(let q=-20;q<=20;q++)for(let r=-20;r<=20;r++)if(Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))<=20)oceanTiles.push({q,r});
   const ocean=new THREE.InstancedMesh(oceanGeometry,oceanMaterial,oceanTiles.length),matrix=new THREE.Matrix4();
   const waterColors=['#5c9eb8','#65a8bf','#6babc1','#60a3bc'];
   let centeredQ=Infinity,centeredR=Infinity;
   updateOcean=()=>{
    const originQ=Math.round(targetX/1.5),originR=Math.round(targetY/Math.sqrt(3)-originQ/2);
    if(originQ===centeredQ&&originR===centeredR)return;
    centeredQ=originQ;centeredR=originR;
    oceanTiles.forEach(({q:offsetQ,r:offsetR},index)=>{
     const q=originQ+offsetQ,r=originR+offsetR;
     matrix.makeTranslation(1.5*q,Math.sqrt(3)*(r+q/2),-.18);
     if(state.world.tiles[`${q},${r}`])matrix.scale(new THREE.Vector3(0,0,0));
     ocean.setMatrixAt(index,matrix);
     ocean.setColorAt(index,new THREE.Color(waterColors[((q+2*r)%waterColors.length+waterColors.length)%waterColors.length]));
    });
    ocean.instanceMatrix.needsUpdate=true;
    if(ocean.instanceColor)ocean.instanceColor.needsUpdate=true;
   };
   updateOcean();scene.add(ocean);geometries.push(oceanGeometry);materials.push(oceanMaterial);
  }
  let robberGroup:THREE.Group|null=null;const robberTile=state.world.tiles[state.robberTileId];if(robberTile){robberGroup=new THREE.Group();const cloakGeometry=new THREE.ConeGeometry(.2,.46,7),cloakMaterial=new THREE.MeshStandardMaterial({color:'#343536',roughness:.96}),cloak=new THREE.Mesh(cloakGeometry,cloakMaterial),hoodGeometry=new THREE.SphereGeometry(.145,8,7),hoodMaterial=new THREE.MeshStandardMaterial({color:'#25282a',roughness:.92}),hood=new THREE.Mesh(hoodGeometry,hoodMaterial),faceGeometry=new THREE.SphereGeometry(.066,7,6),faceMaterial=new THREE.MeshStandardMaterial({color:'#b99672',roughness:1}),face=new THREE.Mesh(faceGeometry,faceMaterial);cloakGeometry.rotateX(Math.PI/2);cloak.position.z=.27;hood.position.set(0,-.012,.52);face.position.set(.064,-.087,.515);robberGroup.add(cloak,hood,face);robberGroup.position.set(1.5*robberTile.q,Math.sqrt(3)*(robberTile.r+robberTile.q/2),.03);robberGroup.name=`RendererOnly:Robber:${robberTile.id}`;scene.add(robberGroup);geometries.push(cloakGeometry,hoodGeometry,faceGeometry);materials.push(cloakMaterial,hoodMaterial,faceMaterial);}
  const placementOptions={mountainPeakScale:mountainOptions?.peakScale,clayReliefScale:clayOptions?.reliefScale};
  const visibleRoads=showInfrastructure?state.roads:{},visibleStructures=showInfrastructure?state.structures:{};
  const terrainKey=(terrain:string,options:unknown)=>JSON.stringify({options,materialOverridesKey,materialPreviewId,wireframe,roads:Object.values(visibleRoads).filter(road=>{const edge=state.world.connections[road.connectionId];return edge&&[edge.fromNodeId,edge.toNodeId].some(nodeId=>state.world.nodes[nodeId]?.adjacentTileIds.some(tileId=>state.world.tiles[tileId]?.terrainId===terrain));}).map(road=>road.connectionId),structures:Object.values(visibleStructures).filter(structure=>state.world.nodes[structure.nodeId]?.adjacentTileIds.some(tileId=>state.world.tiles[tileId]?.terrainId===terrain)).map(structure=>[structure.nodeId,structure.level])});
  const forestRenderOptions={density,detailDensity,variant,species:forestSpecies,variantByTile:forestOptions?.variantByTile,showProductivity,showBoundaries,showInfrastructure,lightDirection,cameraTilt,cameraRotation,zoom:cameraZoom,gallery};
  const forestLayer=terrainLayer('forest',state.world,terrainKey('forest',forestRenderOptions),materialOverrides,materialPreviewId,runtime=>createForestLayer(state.world,visibleRoads,visibleStructures,forestRenderOptions,runtime));scene.add(forestLayer.group);
  const mountainRenderOptions={...mountainOptions,showInfrastructure};
  const mountainLayer=terrainLayer('mountain',state.world,terrainKey('mountain',mountainRenderOptions),materialOverrides,materialPreviewId,runtime=>createMountainLayer(state.world,visibleRoads,visibleStructures,mountainRenderOptions,runtime));scene.add(mountainLayer.group);
  const lakeRenderOptions={...lakeOptions,structures:visibleStructures};
  const lakeLayer=terrainLayer('lake',state.world,terrainKey('lake',{...lakeOptions,showInfrastructure}),materialOverrides,materialPreviewId,runtime=>createLakeLayer(state.world,lakeRenderOptions,runtime));scene.add(lakeLayer.group);
  const farmlandRenderOptions={...farmlandOptions,showInfrastructure,structures:visibleStructures};
  const farmlandLayer=terrainLayer('farmland',state.world,terrainKey('farmland',{...farmlandOptions,showInfrastructure}),materialOverrides,materialPreviewId,runtime=>createFarmlandLayer(state.world,visibleRoads,farmlandRenderOptions,runtime));scene.add(farmlandLayer.group);
  const clayRenderOptions={...clayOptions,showInfrastructure,structures:visibleStructures};
  const clayLayer=terrainLayer('clay',state.world,terrainKey('clay',{...clayOptions,showInfrastructure}),materialOverrides,materialPreviewId,runtime=>createClayLayer(state.world,visibleRoads,clayRenderOptions,runtime));scene.add(clayLayer.group);
  const pastureRenderOptions={...pastureOptions,showInfrastructure};
  const pastureLayer=terrainLayer('pasture',state.world,terrainKey('pasture',pastureRenderOptions),materialOverrides,materialPreviewId,runtime=>createPastureLayer(state.world,visibleRoads,visibleStructures,pastureRenderOptions,runtime));scene.add(pastureLayer.group);
  if(showInfrastructure){const material=materialRuntime.standard('infrastructure.worn-dirt',{tint:'#ffffff',textureInfluence:.18},{color:'#ffffff',vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});materials.push(material);const settledRoads=Object.fromEntries(Object.values(state.roads).filter(road=>!newRoadIds.has(road.connectionId)).map(road=>[road.connectionId,road]));const settledGeometry=createRoadGeometry(state.world,settledRoads,state.players,ROAD_ART.width,state.structures,placementOptions);if(settledGeometry){geometries.push(settledGeometry);const roads=new THREE.Mesh(settledGeometry,material);roads.castShadow=false;roads.receiveShadow=false;roads.renderOrder=2;scene.add(roads);}for(const road of Object.values(state.roads).filter(item=>newRoadIds.has(item.connectionId))){const geometry=createRoadGeometry(state.world,{[road.connectionId]:road},state.players,ROAD_ART.width,state.structures,placementOptions);if(!geometry)continue;geometries.push(geometry);const piece=new THREE.Mesh(geometry,material);piece.castShadow=false;piece.receiveShadow=false;piece.renderOrder=2;scene.add(piece);addLandingAnimation(piece,0);}}
   if(showInfrastructure){
    if(useKayKitVillage&&cachedVillageModel){
     for(const structure of Object.values(state.structures).filter(item=>item.level===1)){
      const node=state.world.nodes[structure.nodeId];if(!node)continue;
      const color=state.players.find(player=>player.id===structure.ownerId)?.color??'#376db6',model=cloneVillageModel(color,1,materials),placement=new THREE.Group();
      placement.name=`KayKitVillage:${structure.nodeId}`;const landingZ=buildingBaseHeight(state.world,node.id,state.structures,placementOptions,1);placement.position.set(node.x,node.y,landingZ);placement.scale.setScalar(.75);
      placement.rotation.z=buildingVisualRotation(state.world.seed,node.id);placement.add(model);scene.add(placement);if(newStructureIds.has(structure.nodeId))addLandingAnimation(placement,landingZ);addSmokeEmitters(model,node.id,VILLAGE_CHIMNEY_POSITIONS);
     }
    }
    if(useKayKitCity&&cachedCityModel){
     for(const structure of Object.values(state.structures).filter(item=>item.level===2)){
      const node=state.world.nodes[structure.nodeId];if(!node)continue;
      const color=state.players.find(player=>player.id===structure.ownerId)?.color??'#376db6',standalone=gallery&&(['windmill','brewery','furnace'] as const).find(component=>component===cityModelPreview),model=standalone&&cachedCityComponents[standalone]?cloneStandaloneCityComponent(standalone,color,1,materials):cloneCityModel(color,1,materials,standalone&&cityModelPreview!=='windmill'?'city':cityModelPreview),placement=new THREE.Group();
      placement.name=`HexLandCity:${structure.nodeId}`;const landingZ=buildingBaseHeight(state.world,node.id,state.structures,placementOptions,2);placement.position.set(node.x,node.y,landingZ);placement.rotation.z=buildingVisualRotation(state.world.seed,node.id);placement.scale.setScalar(.75);placement.add(model);scene.add(placement);if(newStructureIds.has(structure.nodeId))addLandingAnimation(placement,landingZ);
      if(cityModelPreview==='city')addSmokeEmitters(model,node.id,CITY_CHIMNEY_POSITIONS);
      if(cityModelPreview==='city'||cityModelPreview==='windmill'){const player=createWindmillPlayer(model,cityModelPreview==='windmill');if(player)windmillPlayers.push(player);}
     }
    }
   }
  let smokeMesh:THREE.InstancedMesh|undefined;const smokePuffs:ChimneySmokePuff[]=[];
  if(smokeEmitters.length){scene.updateMatrixWorld(true);for(const emitter of smokeEmitters){const position=emitter.parent.localToWorld(emitter.localPosition.clone());for(let parent:THREE.Object3D|null=emitter.parent;parent;parent=parent.parent){const landing=landingAnimations.find(item=>item.object===parent);if(landing){position.z-=parent.position.z-landing.targetZ;break;}}smokePuffs.push({position,phase:emitter.phase});}
   const smokeTexture=createSmokeTexture(),smokeGeometry=new THREE.PlaneGeometry(1,1),smokeMaterial=new THREE.MeshBasicMaterial({color:'#dfe4df',map:smokeTexture,transparent:true,opacity:.46,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}),capacity=smokePuffs.length;
   textures.push(smokeTexture);geometries.push(smokeGeometry);materials.push(smokeMaterial);smokeMesh=new THREE.InstancedMesh(smokeGeometry,smokeMaterial,capacity);smokeMesh.name='RendererOnly:ChimneySmoke';smokeMesh.frustumCulled=false;smokeMesh.renderOrder=4;scene.add(smokeMesh);updateChimneySmoke(smokeMesh,smokePuffs,camera,0);
  }
  const activePlayerId=state.players[state.activePlayerIndex]?.id,legalConnections=new Set(Object.values(state.world.connections).filter(connection=>activePlayerId&&constructionSiteReason(state,{type:'buildRoad',playerId:activePlayerId,connectionId:connection.id})===undefined).map(connection=>connection.id)),legalSettlementNodes=new Set(Object.values(state.world.nodes).filter(node=>activePlayerId&&constructionSiteReason(state,{type:'buildSettlement',playerId:activePlayerId,nodeId:node.id})===undefined).map(node=>node.id)),legalUpgradeNodes=new Set(Object.values(state.structures).filter(structure=>activePlayerId&&constructionSiteReason(state,{type:'upgrade',playerId:activePlayerId,nodeId:structure.nodeId})===undefined).map(structure=>structure.nodeId)),legalNodes=mode==='upgrade'?legalUpgradeNodes:legalSettlementNodes;
  const previewMaterial=(color:string,dashed=false)=>{const material=dashed?new THREE.LineDashedMaterial({color,dashSize:.12,gapSize:.08,transparent:true,opacity:.9}):new THREE.MeshBasicMaterial({color,transparent:true,opacity:.65});materials.push(material);return material;};
  if(mode==='road')for(const connection of Object.values(state.world.connections).filter(c=>legalConnections.has(c.id))){const a=state.world.nodes[connection.fromNodeId],b=state.world.nodes[connection.toNodeId];if(!a||!b)continue;const points=Array.from({length:9},(_,index)=>{const t=index/8;return new THREE.Vector3(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,roadSurfaceHeight(state.world,connection.id,t,state.structures,placementOptions)+ROAD_ART.surfaceLift);}),geometry=new THREE.BufferGeometry().setFromPoints(points),line=new THREE.Line(geometry,previewMaterial('#fff4bd',true));geometries.push(geometry);line.computeLineDistances();line.userData={kind:'connection',id:connection.id};scene.add(line);targetObjects.set(`connection:${connection.id}`,line);}
  // Node placement targets are intentionally indicated by the snapped hover ghost, not static dots.
  const ghost=new THREE.Group();ghost.visible=false;scene.add(ghost);
  const roadGhostMat=new THREE.MeshBasicMaterial({color:'#ffffff',vertexColors:true,side:THREE.DoubleSide,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});materials.push(roadGhostMat);
  const roadGhostGeometry=new THREE.BufferGeometry(),roadGhost=new THREE.Mesh(roadGhostGeometry,roadGhostMat);geometries.push(roadGhostGeometry);roadGhost.visible=false;ghost.add(roadGhost);
   const villageGhost=new THREE.Group(),cityGhost=new THREE.Group();
   if(useKayKitVillage&&cachedVillageModel){villageGhost.add(cloneVillageModel('#fff1ad',.48,materials));}
   if(useKayKitCity&&cachedCityModel){const city=cloneCityModel('#fff1ad',.48,materials,cityModelPreview);cityGhost.add(city);}
   villageGhost.scale.setScalar(.75);cityGhost.scale.setScalar(.75);ghost.add(villageGhost,cityGhost);
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let hoveredKey:string|null=null,ghostPieceKey='';
  const screen=(x:number,y:number,z=0):ScreenPoint=>{camera.updateMatrixWorld();const projected=new THREE.Vector3(x,y,z).project(camera),rect=renderer.domElement.getBoundingClientRect();return{x:(projected.x+1)*rect.width/2,y:(1-projected.y)*rect.height/2};};
  refreshPopPositionsRef.current=()=>{const layer=popLayerRef.current;if(!layer)return;for(const element of Array.from(layer.querySelectorAll<HTMLElement>('[data-tile-id]'))){const tile=state.world.tiles[element.dataset.tileId??''];if(!tile)continue;const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2),point=screen(x,y,tile.terrainId==='mountain'?1.6:.35);element.style.left=`${point.x}px`;element.style.top=`${point.y}px`;}};
  const productivityLabels=showProductivity?Object.values(state.world.tiles).filter(tile=>tile.numberToken!==undefined).map(tile=>{const label=document.createElement('span'),value=String(tile.numberToken);label.className=`world-productivity-label${tile.terrainId==='forest'?' world-productivity-label--forest':''}${tile.numberToken===6||tile.numberToken===8?' world-productivity-label--hot':''}${state.turnStep==='actions'&&tile.numberToken===(state.lastRoll?.[0]??0)+(state.lastRoll?.[1]??0)?' world-productivity-label--rolled':''}${tile.id===state.robberTileId?' world-productivity-label--blocked':''}`;label.textContent=value;label.setAttribute('role','img');label.setAttribute('aria-label',`Number token ${value}`);labelLayer.appendChild(label);return{element:label,x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)-.48};}):[];
  const portLabels=state.ports.map(port=>{const connection=state.world.connections[port.connectionId],a=state.world.nodes[connection.fromNodeId],b=state.world.nodes[connection.toNodeId],label=document.createElement('span');label.className='world-port-label';label.textContent=`${port.ratio}:1${port.resourceId?` ${({wood:'♣',brick:'◆',ore:'⬟',wheat:'✳',wool:'●',water:'≈'} as Record<string,string>)[port.resourceId]}`:''}`;label.setAttribute('role','img');label.setAttribute('aria-label',port.resourceId?`${port.ratio} for 1 ${port.resourceId} port`:`${port.ratio} for 1 generic port`);labelLayer.appendChild(label);const midpointX=(a.x+b.x)/2,midpointY=(a.y+b.y)/2,coastTile=state.world.tiles[connection.adjacentTileIds[0]],centerX=1.5*coastTile.q,centerY=Math.sqrt(3)*(coastTile.r+coastTile.q/2),directionX=midpointX-centerX,directionY=midpointY-centerY,length=Math.hypot(directionX,directionY)||1;return{element:label,x:midpointX+directionX/length*.55,y:midpointY+directionY/length*.55};});
  let screenNodes:ScreenNode[]=[],screenConnections:ScreenConnection[]=[];
  const refreshProjections=()=>{screenNodes=Object.values(state.world.nodes).map(node=>{const z=mode==='settlement'?buildingBaseHeight(state.world,node.id,state.structures,placementOptions,1):mode==='upgrade'?buildingBaseHeight(state.world,node.id,state.structures,placementOptions,2):roadNodeHeight(state.world,node.id,state.structures,placementOptions);return{id:node.id,point:screen(node.x,node.y,z)};});screenConnections=Object.values(state.world.connections).map(connection=>{const a=state.world.nodes[connection.fromNodeId],b=state.world.nodes[connection.toNodeId],path=Array.from({length:9},(_,index)=>{const t=index/8,z=roadSurfaceHeight(state.world,connection.id,t,state.structures,placementOptions)+ROAD_ART.surfaceLift;return screen(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,z);});return{id:connection.id,from:path[0],to:path[path.length-1],path};});for(const item of productivityLabels){const point=screen(item.x,item.y,.04);item.element.style.left=`${point.x}px`;item.element.style.top=`${point.y}px`;item.element.style.setProperty('--label-scale',String(THREE.MathUtils.clamp(camera.zoom/1.4,.72,1.25)));}for(const item of portLabels){const point=screen(item.x,item.y,.12);item.element.style.left=`${point.x}px`;item.element.style.top=`${point.y}px`;item.element.style.setProperty('--label-scale',String(THREE.MathUtils.clamp(camera.zoom/1.4,.72,1.1)));}refreshPopPositionsRef.current();};
  refreshProjections();
  const targetAt=(point:ScreenPoint):SpatialPick|null=>{
   if(mode==='robber')return null;
   if(mode==='road'){const candidates=screenConnections.filter(connection=>legalConnections.has(connection.id)),id=pickConnectionAt(point,candidates,CONNECTION_PICK_TOLERANCE_PX);return id?{kind:'connection',id}:null;}
   if(mode==='settlement'||mode==='upgrade'){const id=pickNodeAt(point,screenNodes,NODE_PICK_TOLERANCE_PX);return id?{kind:'node',id}:null;}
   const node=pickNodeAt(point,screenNodes,8);if(node)return{kind:'node',id:node};const connection=pickConnectionAt(point,screenConnections,6);return connection?{kind:'connection',id:connection}:null;
  };
  const updateHover=(target:SpatialPick|null)=>{
   if(hoveredKey){const previous=targetObjects.get(hoveredKey);if(previous){const material=previous instanceof THREE.Line?previous.material as THREE.LineDashedMaterial:(previous as THREE.Mesh).material as THREE.MeshBasicMaterial;material.color.set(previous instanceof THREE.Line?'#fff4bd':'#fff1ad');if(previous instanceof THREE.Mesh)previous.scale.setScalar(1);}}
   hoveredKey=null;
   let legal=false,reason:string|undefined;roadGhost.visible=false;villageGhost.visible=false;cityGhost.visible=false;
   if(target){const command=mode==='road'&&target.kind==='connection'?{type:'buildRoad' as const,playerId:activePlayerId??'',connectionId:target.id}:mode==='settlement'&&target.kind==='node'?{type:'buildSettlement' as const,playerId:activePlayerId??'',nodeId:target.id}:mode==='upgrade'&&target.kind==='node'?{type:'upgrade' as const,playerId:activePlayerId??'',nodeId:target.id}:null;reason=command?constructionSiteReason(state,command):'This location does not match the selected piece.';legal=reason===undefined;if(legal&&command)reason=commandRejectionReason(state,command);const key=`${target.kind}:${target.id}`,object=targetObjects.get(key);if(object){hoveredKey=key;const material=object instanceof THREE.Line?object.material as THREE.LineDashedMaterial:(object as THREE.Mesh).material as THREE.MeshBasicMaterial;material.color.set('#ffe072');if(target.kind==='node')object.scale.setScalar(legal?1.65:1.35);}
    ghost.visible=legal&&((mode==='road'&&target.kind==='connection')||(mode==='settlement'&&target.kind==='node')||(mode==='upgrade'&&target.kind==='node'));
    if(ghost.visible&&target.kind==='connection'){const key=`road:${target.id}:${activePlayerId}`;if(key!==ghostPieceKey){const previous=roadGhost.geometry,next=createRoadGeometry(state.world,{[`preview:${target.id}`]:{id:`preview:${target.id}`,connectionId:target.id,ownerId:activePlayerId??''}},state.players,ROAD_ART.width,state.structures,placementOptions);if(next){const geometryIndex=geometries.indexOf(previous);roadGhost.geometry=next;if(geometryIndex>=0)geometries[geometryIndex]=next;else geometries.push(next);previous.dispose();ghostPieceKey=key;}}roadGhost.position.set(0,0,.002);roadGhost.rotation.set(0,0,0);roadGhost.scale.set(1,1,1);roadGhost.visible=true;}
    else if(ghost.visible&&target.kind==='node'){const node=state.world.nodes[target.id],upgrading=mode==='upgrade',level=upgrading?2:1,baseZ=buildingBaseHeight(state.world,node.id,state.structures,placementOptions,level),seedRotation=buildingVisualRotation(state.world.seed,node.id);ghost.position.set(node.x,node.y,0);villageGhost.visible=!upgrading;cityGhost.visible=upgrading;villageGhost.position.set(0,0,useKayKitVillage&&!upgrading?baseZ:0);cityGhost.position.set(0,0,useKayKitCity&&upgrading?baseZ:0);villageGhost.rotation.z=useKayKitVillage&&!upgrading?seedRotation:0;cityGhost.rotation.z=useKayKitCity&&upgrading?seedRotation:0;}
   } else ghost.visible=false;
   hoverRef.current?.(target?{...target,legal,reason}:null);
  };
  const tileAt=(point:ScreenPoint)=>{const rect=renderer.domElement.getBoundingClientRect();pointer.set(point.x/rect.width*2-1,-point.y/rect.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(tileMeshes,false)[0]?.object.userData.id as string|undefined;};
  let robberDragging=false,robberDestination:string|null=null;
  const move=(event:PointerEvent)=>{if(drag)return;const rect=renderer.domElement.getBoundingClientRect(),point={x:event.clientX-rect.left,y:event.clientY-rect.top};pointerPositionRef.current=point;if(robberDragging){const id=tileAt(point);robberDestination=id&&state.world.tiles[id]?id:null;if(robberDestination){const tile=state.world.tiles[robberDestination]!;robberGroup?.position.set(1.5*tile.q,Math.sqrt(3)*(tile.r+tile.q/2),.03);}return;}updateHover(targetAt(point));};
  const leave=()=>{pointerPositionRef.current=null;updateHover(null);};
  const click=(event:PointerEvent)=>{
   if(event.button!==0||drag)return;const rect=renderer.domElement.getBoundingClientRect(),point={x:event.clientX-rect.left,y:event.clientY-rect.top};if(mode==='robber'&&robberTile){const projected=screen(1.5*robberTile.q,Math.sqrt(3)*(robberTile.r+robberTile.q/2),.35);if(Math.hypot(point.x-projected.x,point.y-projected.y)<40){robberDragging=true;renderer.domElement.setPointerCapture(event.pointerId);return;}}const target=targetAt(point);
   if(target){pickRef.current(target.kind,target.id);return;}
   const tileId=tileAt(point);if(tileId)pickRef.current('tile',tileId);
  };
  const releaseRobber=()=>{if(!robberDragging)return;robberDragging=false;if(robberDestination&&robberDestination!==state.robberTileId)pickRef.current('tile',robberDestination);else if(robberTile)robberGroup?.position.set(1.5*robberTile.q,Math.sqrt(3)*(robberTile.r+robberTile.q/2),.03);robberDestination=null;};
  renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerleave',leave);renderer.domElement.addEventListener('pointerdown',click);renderer.domElement.addEventListener('pointerup',releaseRobber);
  if(pointerPositionRef.current)updateHover(targetAt(pointerPositionRef.current));
  const rememberView=()=>{viewRef.current={x:targetX,y:targetY,zoom:camera.zoom};updateOcean();refreshProjections();};
  const refreshHover=()=>{if(pointerPositionRef.current)updateHover(targetAt(pointerPositionRef.current));};
  const minZoom=gallery?.45:.65,maxZoom=gallery?6.5:2.5;

  const keys=(event:KeyboardEvent)=>{if(event.key==='+'||event.key==='='){userAdjusted=true;manualViewRef.current=true;camera.zoom=THREE.MathUtils.clamp(camera.zoom*1.12,minZoom,maxZoom);}if(event.key==='-'){userAdjusted=true;manualViewRef.current=true;camera.zoom=THREE.MathUtils.clamp(camera.zoom/1.12,minZoom,maxZoom);}if(event.key==='Home'){userAdjusted=false;manualViewRef.current=false;const fit=fittedWorldView(state.world,root.clientWidth,root.clientHeight,cameraTilt,cameraRotation);targetX=gallery?0:fit.x;targetY=gallery?0:fit.y;camera.zoom=gallery?cameraZoom:fit.zoom;orientCamera();}camera.updateProjectionMatrix();rememberView();refreshHover();};window.addEventListener('keydown',keys);
  let drag=false,lastX=0,lastY=0;const startPan=(event:PointerEvent)=>{if(event.button===2){drag=true;lastX=event.clientX;lastY=event.clientY;}};const pan=(event:PointerEvent)=>{if(!drag)return;userAdjusted=true;manualViewRef.current=true;const rect=renderer.domElement.getBoundingClientRect(),dx=event.clientX-lastX,dy=event.clientY-lastY,scale=17/(renderer.domElement.clientHeight*camera.zoom),cosTilt=Math.max(.25,Math.cos(tilt));pointerPositionRef.current={x:event.clientX-rect.left,y:event.clientY-rect.top};targetX+=(-dx*Math.cos(rotation)-dy*Math.sin(rotation)/cosTilt)*scale;targetY+=(-dx*Math.sin(rotation)+dy*Math.cos(rotation)/cosTilt)*scale;orientCamera();lastX=event.clientX;lastY=event.clientY;rememberView();refreshHover();};const release=(event:PointerEvent)=>{if(!drag)return;drag=false;const rect=renderer.domElement.getBoundingClientRect();pointerPositionRef.current={x:event.clientX-rect.left,y:event.clientY-rect.top};refreshHover();};const cancel=()=>{drag=false;};const context=(event:MouseEvent)=>event.preventDefault();renderer.domElement.addEventListener('pointerdown',startPan);renderer.domElement.addEventListener('pointermove',pan);renderer.domElement.addEventListener('pointerup',release);renderer.domElement.addEventListener('pointercancel',cancel);renderer.domElement.addEventListener('contextmenu',context);
  scene.traverse(object=>{if(object instanceof THREE.Mesh){const list=Array.isArray(object.material)?object.material:[object.material];for(const material of list)if('wireframe' in material)(material as THREE.MeshBasicMaterial).wireframe=wireframe;}});
  const resize=()=>{const width=root.clientWidth,height=root.clientHeight,aspect=width/Math.max(1,height);camera.left=-8.5*aspect;camera.right=8.5*aspect;camera.top=8.5;camera.bottom=-8.5;if(!gallery&&!userAdjusted){const fit=fittedWorldView(state.world,width,height,cameraTilt,cameraRotation);targetX=fit.x;targetY=fit.y;camera.zoom=fit.zoom;orientCamera();}camera.updateProjectionMatrix();if(renderer.getSize(new THREE.Vector2()).x!==width||renderer.getSize(new THREE.Vector2()).y!==height)renderer.setSize(width,height);updateOcean();refreshProjections();refreshHover();};const observer=new ResizeObserver(resize);observer.observe(root);resize();const initializationMs=performance.now()-initializationStarted,estimatedTextureMemoryBytes=()=>materialRuntime.textureMemoryBytes()+worldLayer.materialRuntime.textureMemoryBytes()+((backgroundTexture.image as HTMLCanvasElement).width*(backgroundTexture.image as HTMLCanvasElement).height*4),projectionView=new THREE.Matrix4(),animationFrustum=new THREE.Frustum();let frame=0,statFrames=0,lastStatsTime=performance.now(),lastAnimationTime=performance.now(),initialStatsReported=false,cpuRenderTimes:number[]=[],animationCpuTimes:number[]=[];const draw=()=>{frame=requestAnimationFrame(draw);const now=performance.now(),delta=Math.min(.1,(now-lastAnimationTime)/1000);lastAnimationTime=now;const animationStarted=performance.now();if(!animationPausedRef.current&&!motionPreference.matches){for(let index=landingAnimations.length-1;index>=0;index--){const item=landingAnimations[index],progress=Math.min(1,(now-item.startedAt)/item.duration),eased=1-Math.pow(1-progress,3);item.object.position.z=item.targetZ+.42*(1-eased);if(progress>=1){item.object.position.z=item.targetZ;landingAnimations.splice(index,1);}}}if(smokeMesh&&!animationPausedRef.current&&!motionPreference.matches){camera.updateMatrixWorld();updateChimneySmoke(smokeMesh,smokePuffs,camera,now/1000);}if(windmillPlayers.length&&!animationPausedRef.current&&!motionPreference.matches){camera.updateMatrixWorld();animationFrustum.setFromProjectionMatrix(projectionView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));for(const player of windmillPlayers){if(!animationFrustum.intersectsSphere(player.bounds))continue;if(player.mixer)player.mixer.update(delta);else if(player.rotor){player.elapsed=(player.elapsed+delta)%12;player.rotor.rotation.y=player.startRotation+player.elapsed*Math.PI*2/12;}}}animationCpuTimes.push(performance.now()-animationStarted);const renderStarted=performance.now();renderer.render(scene,camera);if(!firstFrameRef.current){firstFrameRef.current=true;setCanvasReady(true);}const elapsed=now-lastStatsTime;cpuRenderTimes.push(performance.now()-renderStarted);statFrames++;if(statsRef.current&&(!initialStatsReported||elapsed>=750)){const ordered=[...cpuRenderTimes].sort((a,b)=>a-b),p95=ordered[Math.min(ordered.length-1,Math.floor(ordered.length*.95))]??0,animationOrdered=[...animationCpuTimes].sort((a,b)=>a-b),animationP95=animationOrdered[Math.min(animationOrdered.length-1,Math.floor(animationOrdered.length*.95))]??0;statsRef.current({fps:initialStatsReported?Math.round(statFrames*1000/elapsed):0,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,cpuRenderP95Ms:p95,animationUpdateP95Ms:animationP95,initializationMs,estimatedTextureMemoryBytes:estimatedTextureMemoryBytes()});statFrames=0;cpuRenderTimes=[];animationCpuTimes=[];lastStatsTime=now;initialStatsReported=true;}};draw();
  return()=>{rememberView();hoverRef.current?.(null);canvasCallbackRef.current?.(null);captureCallbackRef.current?.(null);cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('keydown',keys);renderer.domElement.removeEventListener('pointermove',move);renderer.domElement.removeEventListener('pointermove',pan);renderer.domElement.removeEventListener('pointerleave',leave);renderer.domElement.removeEventListener('pointerdown',click);renderer.domElement.removeEventListener('pointerup',releaseRobber);renderer.domElement.removeEventListener('pointerdown',startPan);renderer.domElement.removeEventListener('pointerup',release);renderer.domElement.removeEventListener('pointercancel',cancel);renderer.domElement.removeEventListener('contextmenu',context);for(const geometry of geometries)geometry.dispose();for(const material of materials)material.dispose();for(const texture of textures)texture.dispose();backgroundTexture.dispose();materialRuntime.dispose();labelLayer.replaceChildren();};
 },[allowCanvasInit,state.world,roadKey,structureKey,playerColorKey,materialOverridesKey,materialPreviewId,useKayKitVillage,useKayKitCity,cityModelPreview,legalityKey,mode,density,detailDensity,variant,forestSpecies,variantMapKey,showProductivity,showBoundaries,showInfrastructure,wireframe,lightDirection,lightIntensity,ambientIntensity,lightColor,hemisphereSkyColor,hemisphereGroundColor,shadowIntensity,shadows,backgroundColor,cameraTilt,cameraRotation,cameraZoom,gallery,mountainOptions?.peakScale,mountainOptions?.snowCoverage,mountainOptions?.detailDensity,lakeOptions?.waveIntensity,lakeOptions?.waveDensity,farmlandOptions?.cropDensity,clayOptions?.reliefScale,clayOptions?.rubbleDensity,pastureOptions?.sheepDensity,pastureOptions?.grassDensity]);
 useEffect(()=>{previousRoadsRef.current=currentRoads;previousStructuresRef.current=currentStructures;},[roadKey,structureKey]);
 useEffect(()=>{refreshPopPositionsRef.current();},[overlays]);
 useEffect(()=>()=>{rendererRef.current?.dispose();rendererRef.current?.domElement.remove();rendererRef.current=null;},[]);
 return <div className={`world-view${canvasReady?'':' world-view--loading'}`} ref={host} aria-label="Interactive hex world"><div className="world-label-layer" ref={labelLayerRef}/><div className="world-resource-pop-layer" ref={popLayerRef}>{overlays}</div>{!canvasReady&&<div className="world-canvas-loading" role="status" aria-live="polite"><div className="world-canvas-loading-card"><span className="world-canvas-loading-mark" aria-hidden="true">✦</span><strong>HEXLANDS</strong><span>Preparing the board…</span><div className="world-canvas-loading-track" aria-hidden="true"><i/></div></div></div>}</div>;
}
