import {createWindGusts} from './atmosphere/windGusts';
import {createRoofRunoff} from './atmosphere/roofRunoff';
import {createRoofSurface} from './terrain/buildings/roofSurface';
import {createTerrainWetness} from './terrain/terrainWetness';
import {createBuildingJoinery} from './terrain/buildings/buildingJoinery';
import {batchGround} from './terrain/batchGround';
import {createHexBorders} from './terrain/hexBorders';
import {fittedWorldView,playableMapBounds,clampMapTarget,setOrthographicViewport} from './cameraFit';
import {interpolateCamera,smoothCameraZoom,type CameraPose} from './cameraMotion';
import {createFallbackArchitecture} from './architecture/fallbackArchitecture';
import {createDriftingClouds,cloudTexture} from './atmosphere/driftingClouds';
import {TerrainInteraction} from './atmosphere/terrainInteraction';
import {createGroundDisturbance} from './atmosphere/groundDisturbance';
import {createDesertDust} from './terrain/desertDust';
import {createFireflies} from './atmosphere/fireflies';
import {createMeadowWildlife} from './atmosphere/meadowWildlife';
import {createWoodlandBirds} from './atmosphere/woodlandBirds';
import {createShoreDucks} from './atmosphere/shoreDucks';
import {createSettlementWildlife} from './atmosphere/settlementWildlife';
import {createLandscapeDetails} from './terrain/landscapeDetails';
import {createButterflies} from './atmosphere/butterflies';
import {createRain} from './atmosphere/rain';
import {tryWeatherPresentation} from './atmosphere/optionalWeather';
import {createWeatherField} from './atmosphere/weatherField';
import {sampleAtmosphere} from '@hexlands/world';
import {createBanditActor} from './bandits/actor';
import {createCitiesPresentation} from './cities/presentation';
import {layPillagedCityOnSide} from './cities/pillagedCity';
import {createMerchantTrainPresentation} from './architecture/merchantTrains';
import {createTradePresentation} from './architecture/tradersTrade';
import {createAttackPresentation} from './architecture/barbarianAttack';
import {createOceanWildlife} from './aquatic/oceanWildlife';
import {createAquaticShoals} from './aquatic/shoals';
import {aquaticDockIndex} from './aquatic/docks';
import {createHideoutPresenter,hideoutForTile,banditTownTile,chooseBanditBossSite,createBanditCargo,createKnightArrival} from './bandits/hideout';
import {createGoldFields} from './terrain/goldFields';
import {createWonderLandmarks} from './architecture/wonderLandmarks';
import {createNeutralVillages} from './architecture/neutralVillages';
import {loadSeafarersAsset} from './architecture/seafarersAssets';
import {createPirateLair} from './nautical/pirateLair';
import {createNavalLandmarks} from './nautical/navalLandmarks';
import {createCombustionEffects} from './nautical/combustionEffects';
import {createWreckageLibrary} from './nautical/wreckage';
import {createWaterDisturbances} from './nautical/waterDisturbance';
import {createSailWear} from './nautical/sailWear';
import {createEncounterPresentations} from './nautical/encounterPresentation';
import {createFogIslandsCover,createResourceRise,fogPresentationWorld} from './terrain/fogIslands';
import {createFogColor} from './terrain/fogColor';
import {AdaptiveResolution} from '@hexlands/world';
import {shipTransferPath,sampleShipTransfer} from './nautical/shipRouteAnimation';
import {samplePortTradeVoyage} from './nautical/portTradeVoyage';
import {createPortCargo} from './nautical/portCargo';
import {createPortLanterns} from './nautical/portLanterns';
import {PORT_DOCK,portBerth} from './nautical/portDock';
import {createWalkwayResources,createPortWalkway,createDockExtension} from './nautical/portWalkway';
import {createOrganicGround,createTerrainPigmentSampler} from './terrain/transitions/organicGround';
import {TERRAIN_TRANSITION_PRESETS,type TerrainTransitionSettings} from '@hexlands/world';
import {terrainTileGeometry,conformTerrainRelief,createTerrainDiagnostic,type TerrainDiagnostic} from './terrain/terrainSurface';
import {sampleTerrainHeight} from '@hexlands/world';
import {createContactShadowResources,buildingContactShadow} from './lighting/contactShadows';
import {RESOURCE_ICON_ARTWORK,RESOURCE_ICON_VIEWBOX} from './icons/resourceArtwork';
export {RESOURCE_ICON_ARTWORK,RESOURCE_ICON_VIEWBOX} from './icons/resourceArtwork';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {commandRejectionReason,constructionSiteReason,navalRoute,type GameState} from '@hexlands/engine';
import {graphicsProfile,graphicsPixelRatio,touchGraphicsProfile,worldClockReading,worldSolarLighting,worldMoonLighting,type GraphicsPreset,type WorldLightingMode} from '@hexlands/world';
import {LIGHTING_SCENE_PHASE,seededRandom,EnvironmentClock,ENVIRONMENT_DEFAULTS,normalizeEnvironment,sampleEnvironment,respondBearing,boardAngleFromBearing,normalizeBearing,type AtmosphericState,type EnvironmentConfig,type ResourceId,type TerrainId,type WorldConnection,type WorldGraph} from '@hexlands/world';
import {WorldCompass} from './WorldCompass';
import {RESOURCE_INFO,RULESET,type DevelopmentTrack} from '@hexlands/content';
import {CONNECTION_PICK_TOLERANCE_PX,NODE_PICK_TOLERANCE_PX,pickConnectionAt,pickNodeAt,type ScreenConnection,type ScreenNode,type ScreenPoint} from './picking';
import {createForestLayer,type ForestRenderOptions} from './terrain/forest/ForestTile';
import {vegetationNoise,vegetationForWorld,type VegetationPoint} from './terrain/forest/vegetationPlacement';
import {createWoodlandFloorTexture} from './terrain/forest/forestGround';
import {normalizeWoodlandSettings,type WoodlandSettings} from './terrain/forest/woodlandSettings';
import {createMountainLayer,type MountainRenderOptions} from './terrain/mountain/MountainTile';
import type {LakeRenderOptions} from './terrain/lake/LakeTile';
import {createFarmlandLayer,type FarmlandRenderOptions} from './terrain/farmland/FarmlandTile';
import {createClayLayer,type ClayRenderOptions} from './terrain/clay/ClayTile';
import {createPastureLayer,type PastureRenderOptions} from './terrain/pasture/PastureTile';
import {resourcePipsForTile} from './terrain/resourceVolume';
import {createCoastalBeachGeometry,createCoastalLandColorTransitionGeometry,createTerrainColorTransitionGeometry} from './terrain/transitions/edgeTransitions';
import {createRoadGeometry} from './roadGeometry';
import {createRiverPresentation,createBridgePresentation} from './riverPresentation';
export {createRoadGeometry} from './roadGeometry';
import type {RoadProfileId} from './roadProfiles';
export {ROAD_PROFILES,type RoadProfileId} from './roadProfiles';
import {coastalTileShape,COASTAL_BEACH_WIDTH} from './terrain/transitions/coastline';
import {registerAssetDetail,setAssetDetail,reducedAssetDetail} from './terrain/buildings/assetDetail';
import {cloneInstanceMaterials,cityMaterialStage} from './terrain/buildings/instanceMaterials';
import {createBuildingWindows} from './terrain/buildings/buildingWindows';
import {createBuildingFoundation} from './terrain/buildings/buildingFoundation';
import {buildingBaseHeight,roadNodeHeight,roadSurfaceHeight,terrainSurfaceHeight} from './terrain/terrainPlacement';
import {buildingVisualRotation} from './terrain/buildingFootprint';
import {PAINTOVER_MATERIALS,PAINTOVER_OCEAN,PAINTOVER_WOODLAND} from './paintover';
import {ART_LIGHTING_PRESETS,MAP_INDICATOR_OPACITY,ROAD_ART,WORLD_MOTION_DIRECTIONS} from './visualConfiguration';
import {advanceForwardMotionAgent,createForwardMotionAgent,type ForwardMotionAgent} from './animation/forwardMotion';
import {createTradeCaravans} from './animation/tradeCaravan';
import {createProductionFeedback,type ProductionFeedbackEvent} from './animation/productionFeedback';
import {createEconomicActors} from './animation/economicActors';
import {findVillageRoadPath} from './animation/townsperson';
import {createTownspersonInstances} from './animation/townspersonInstances';
import {advanceFieldActivity,fieldActivityTarget,nearOtherTileCenter} from './animation/fieldActivity';
import {createCityUpgradeTransitions} from './animation/cityUpgradeTransition';
import {createSettlementDetails} from './architecture/settlementDetails';
import {createSettlementActivity} from './animation/settlementActivity';
import {createGpuFrameTimer} from './core/gpuFrameTimer';
import {createMaterialRuntime,MATERIAL_DEFINITIONS,type MaterialAliases,type MaterialId,type MaterialRuntime,type MaterialSettingsById} from './materials/materialRegistry';
import {PerformanceMonitor} from './diagnostics/PerformanceMonitor';
import {EntityRegistry} from './core/EntityRegistry';
import {WorldHintPulseLayer,type WorldHintAnchor,type WorldHintPulse} from './worldHintPulses';
import {WorldHintDirectionLayer} from './worldHintDirections';
import {CLASSIC_SAILBOAT,wakeTravelOrigin,appendWakePoint,createNavigationPilot,stepNavigationFleet,buildNavigableWater,createIslandCircuit,advanceNavigationTime,pruneWakePoints,isNavigablePoint,type NavigationObstacle,type NavigationPilot,type WakePoint} from './nautical';
import {createOceanSurface,normalizeOcean,createWakeRenderer,type OceanSettings} from './water';
import {clipOceanToLakeTiles} from './water/lakeOcean';
import {createPierWater} from './water/pierWater';
import {sampleVesselBuoyancy,smoothBuoyancy} from './nautical/buoyancy';
export * from './water';
import {createNavigationDebug} from './nautical/navigationDebug';
export type {ForestRenderOptions} from './terrain/forest/ForestTile';
export type {MountainRenderOptions} from './terrain/mountain/MountainTile';
export type {LakeRenderOptions} from './terrain/lake/LakeTile';
export type {FarmlandRenderOptions} from './terrain/farmland/FarmlandTile';
export type {ClayRenderOptions} from './terrain/clay/ClayTile';
export type {PastureRenderOptions} from './terrain/pasture/PastureTile';
export {resourcePipsForTile,resourceVolumeForTile} from './terrain/resourceVolume';
export type {ForestVariant} from './terrain/forest/forestComposition';
export {WOODLAND_DIAGNOSTICS,type WoodlandDiagnostic} from './terrain/forest/woodlandDiagnostics';
export {WOODLAND_SETTINGS_DEFAULTS,WOODLAND_SETTING_LIMITS,normalizeWoodlandSettings,type WoodlandSettings,type WoodlandSettingKey} from './terrain/forest/woodlandSettings';
export {ART_CAMERA_PRESETS,ART_LIGHTING_PRESETS,MAP_INDICATOR_OPACITY,ROAD_ART,WORLD_MOTION_DIRECTIONS} from './visualConfiguration';
export * from './nautical';
export {advanceForwardMotionAgent,createForwardMotionAgent} from './animation/forwardMotion';
export type {ForwardMotionAgent} from './animation/forwardMotion';
export type {ArtLightingPreset} from './visualConfiguration';
export type {WorldHintAnchor,WorldHintPulse} from './worldHintPulses';
export {MATERIAL_DEFINITIONS,MATERIAL_IDS,materialIdsForCategory,getMaterialDefinition,createMaterialRuntime} from './materials/materialRegistry';
export type {MaterialId,MaterialCategory,MaterialDefinition,MaterialPreviewShape,MaterialSettings,MaterialSettingsById,MaterialRuntime} from './materials/materialRegistry';

type Mode='inspect'|'road'|'bridge'|'ship'|'moveShip'|'settlement'|'upgrade'|'robber'|'selectRoute'|'selectNode'|'selectTile';
export type CityModelPreview='city'|'town-hall'|'marketplace'|'brewery'|'furnace'|'windmill';
type SpatialPick={kind:'node'|'connection';id:string};
type Pick=SpatialPick|{kind:'tile';id:string};
type View={x:number;y:number;zoom:number};
type StaticWorldLayer={wetness:ReturnType<typeof createTerrainWetness>;world:WorldGraph;settingsKey:string;group:THREE.Group;tileMeshes:THREE.Object3D[];boundaries:THREE.Object3D[];geometries:THREE.BufferGeometry[];materials:THREE.Material[];textures:THREE.Texture[];materialRuntime:MaterialRuntime;setTerrainTransitionWidth:(width:number)=>void};
export interface ForestRenderStats{forestTrees?:number;forestDetails?:number;forestSpecies?:Record<'oak'|'pine'|'birch',number>;fps:number;averageFps?:number;frameMs?:number;frameP95Ms?:number;frameP99Ms?:number;frameMaxMs?:number;frameSpikes?:number;recentFrameTimes?:number[];drawCalls:number;triangles:number;geometries:number;textures:number;materials?:number;cpuRenderP95Ms?:number;gpuFrameMs?:number;gpuTimingSupported?:boolean;animationUpdateP95Ms?:number;initializationMs?:number;reconciliationMs?:number;dispatchMs?:number;persistenceMs?:number;initializationCount?:number;terrainLayerBuildCount?:number;terrainLayerCacheHits?:number;estimatedTextureMemoryBytes?:number;reflectionMs?:number;reflectionBytes?:number;wakeSamples?:number;vessels?:number}
let cachedWorldLayer:StaticWorldLayer|null=null;
let rendererInitializationCount=0,terrainLayerBuildCount=0,terrainLayerCacheHits=0;
type TerrainLayer={group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];update?:(time:number)=>void};
const cachedTerrainLayers=new Map<string,{world:WorldGraph;key:string;layer:TerrainLayer;runtime:MaterialRuntime}>();
function terrainLayer<T extends TerrainLayer>(kind:string,world:WorldGraph,key:string,settings:MaterialSettingsById|undefined,previewId:MaterialId|undefined,build:(runtime:MaterialRuntime)=>T,transitions?:TerrainTransitionSettings):T{
 const cached=cachedTerrainLayers.get(kind);
 if(cached?.world===world&&cached.key===key){terrainLayerCacheHits++;return cached.layer as T;}
 if(cached){cached.layer.group.removeFromParent();for(const geometry of cached.layer.geometries)geometry.dispose();for(const material of cached.layer.materials)material.dispose();cached.runtime.dispose();}
 const runtime=createMaterialRuntime(settings??{},materialAliasesForPreview(previewId)),layer=build(runtime);if(kind==='mountain'||kind==='clay')conformTerrainRelief(world,layer.group,layer.geometries,transitions?.enabled?createTerrainPigmentSampler(world,settings??{},transitions):undefined,kind==='mountain'?'mountain':'clay',transitions?.width??.3);terrainLayerBuildCount++;
 cachedTerrainLayers.set(kind,{world,key,layer,runtime});
 return layer;
}
let cachedVillageModel:THREE.Group|null=null;
/** Allow the board to start with procedural assets if a download stalls. */
function withAssetDeadline<T>(load:Promise<T>):Promise<T>{
 return new Promise((resolve,reject)=>{
  const timer=window.setTimeout(()=>reject(new Error('Map asset load timed out')),12000);
  load.then(value=>{window.clearTimeout(timer);resolve(value);},error=>{window.clearTimeout(timer);reject(error);});
 });
}
let villageModelRequest:Promise<THREE.Group>|null=null;
let cachedCityModel:THREE.Group|null=null;
let cachedCityAnimations:THREE.AnimationClip[]=[];
let cityModelRequest:Promise<THREE.Group>|null=null;
let cachedPortShipModel:THREE.Group|null=null;
let portShipModelRequest:Promise<THREE.Group>|null=null;
let cachedPortDockModel:THREE.Group|null=null;
let portDockModelRequest:Promise<THREE.Group>|null=null;
type StandaloneCityComponent='windmill'|'brewery'|'furnace';
const cachedCityComponents:Partial<Record<StandaloneCityComponent,THREE.Group>>={};
const cityComponentRequests:Partial<Record<StandaloneCityComponent,Promise<THREE.Group>>>={};

function loadVillageModel(){
 if(cachedVillageModel)return Promise.resolve(cachedVillageModel);
 if(!villageModelRequest){
  const loader=new GLTFLoader();
  villageModelRequest=loader.loadAsync('/assets/buildings/hexland-village.glb?revision=7').then(async gltf=>{
   await registerAssetDetail(gltf,'village');cachedVillageModel=gltf.scene;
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
  cityModelRequest=loader.loadAsync('/assets/buildings/hexland-city.glb?revision=5').then(async gltf=>{
   await registerAssetDetail(gltf,'city');cachedCityModel=gltf.scene;cachedCityAnimations=gltf.animations;
   cachedCityModel.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;}});
   return cachedCityModel;
  });
 }
 return cityModelRequest;
}

type ExpeditionMissionVisual={tileId:string;kind:'lair'|'fish'|'spice'};
const expeditionMissionModels=new Map<string,Promise<THREE.Group>>();
function loadExpeditionMission(kind:ExpeditionMissionVisual['kind']){
 let request=expeditionMissionModels.get(kind);
 if(!request){
  request=kind==='lair'?loadSeafarersAsset('fortress'):new GLTFLoader()
   .loadAsync('/assets/exploration/'+(kind==='fish'?'fish-shoal':'spice-market')+'.glb')
   .then(gltf=>{const model=gltf.scene;model.rotation.x=Math.PI/2;return model;});
  request=request.catch(error=>{expeditionMissionModels.delete(kind);throw error;});
  expeditionMissionModels.set(kind,request);
 }
 return request;
}

let cachedExpeditionHarbor:THREE.Group|null=null,expeditionHarborRequest:Promise<THREE.Group>|null=null;
function loadExpeditionHarbor(){
 if(cachedExpeditionHarbor)return Promise.resolve(cachedExpeditionHarbor);
 if(!expeditionHarborRequest)expeditionHarborRequest=new GLTFLoader().loadAsync('/assets/exploration/harbor.glb').then(gltf=>{
  cachedExpeditionHarbor=gltf.scene;cachedExpeditionHarbor.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});return cachedExpeditionHarbor;
 });
 return expeditionHarborRequest;
}
function cloneExpeditionHarbor(tint:string,owned:THREE.Material[]){
 const model=cachedExpeditionHarbor!.clone(true);model.rotation.x=Math.PI/2;
 model.traverse(object=>{
  if(!(object instanceof THREE.Mesh))return;
  const copy=(source:THREE.Material)=>{
   const material=source.clone();
   if(source.name==='Ownership cloth'&&material instanceof THREE.MeshStandardMaterial)material.color.set(tint);
   material.side=THREE.DoubleSide;owned.push(material);return material;
  };
  object.material=Array.isArray(object.material)?object.material.map(copy):copy(object.material);
 });
 return model;
}

function loadPortShipModel(){
 if(cachedPortShipModel)return Promise.resolve(cachedPortShipModel);
 if(!portShipModelRequest){const loader=new GLTFLoader();portShipModelRequest=loader.loadAsync('/assets/ships/hexland-sail-ship.glb?revision=1').then(gltf=>{cachedPortShipModel=gltf.scene;cachedPortShipModel.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=false;object.receiveShadow=false;}});return cachedPortShipModel;});}
 return portShipModelRequest;
}

function loadPortDockModel(){
 if(cachedPortDockModel)return Promise.resolve(cachedPortDockModel);
 if(!portDockModelRequest)portDockModelRequest=new GLTFLoader().loadAsync('/assets/docks/hexland-port-dock.glb').then(gltf=>{
  cachedPortDockModel=gltf.scene;
  cachedPortDockModel.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;}});
  return cachedPortDockModel;
 });
 return portDockModelRequest;
}

function visualHullConfig(group:THREE.Group){
 const hull=group.userData.hull as {length:number;width:number}|undefined;
 return hull?{...CLASSIC_SAILBOAT,hullLength:hull.length,hullWidth:hull.width}:CLASSIC_SAILBOAT;
}
function clonePortShipModel(){
 const model=cachedPortShipModel!.clone(true);model.rotation.x=Math.PI/2;model.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3()),scale=Math.min(.92/Math.max(size.x,size.y),.78/size.z);
 model.position.set(-center.x*scale,-center.y*scale,-bounds.min.z*scale);model.scale.setScalar(scale);
 const marker=(name:string)=>model.getObjectByName('HexLand_'+name)?.getWorldPosition(new THREE.Vector3());
 const bow=marker('Bow'),stern=marker('Stern'),port=marker('Port'),starboard=marker('Starboard'),waterline=marker('Waterline');
 if(bow&&stern&&port&&starboard&&waterline){
  model.userData.hull={length:Math.hypot(bow.x-stern.x,bow.y-stern.y),width:Math.hypot(port.x-starboard.x,port.y-starboard.y)};
  // Center the hull waterline, whose midpoint can differ from the full
  // model bounds because of sails and rigging. Berths use this local origin.
  model.position.x-=waterline.x;model.position.y-=waterline.y;model.position.z-=waterline.z;
  // Measure the actual hull at the center waterline rather than using its
  // widest bounding box, which can leave a visible gap beside the pier.
  model.updateMatrixWorld(true);
  const hullMesh=model.getObjectByName('BigShip'),ray=new THREE.Raycaster();
  const reach=(side:number)=>{
   if(!hullMesh)return (model.userData.hull as {width:number}).width/2;
   ray.set(new THREE.Vector3(side*2,0,0),new THREE.Vector3(-side,0,0));
   const hit=ray.intersectObject(hullMesh,true)[0];
   return hit?Math.abs(hit.point.x):(model.userData.hull as {width:number}).width/2;
  };
  model.userData.waterlineSides={positive:reach(1),negative:reach(-1)};
 }
 return model;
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

function configureBuildingMaterials(model:THREE.Object3D,tint:string,opacity:number,owned:THREE.Material[],staged=false){
 cloneInstanceMaterials(model,owned,(material,source)=>{
  if(/owner[_ ]roof/i.test(source.name)&&material instanceof THREE.MeshStandardMaterial)material.color.set(tint);
  material.transparent=opacity<1||source.transparent;
  material.opacity=opacity;
  material.depthWrite=opacity>=1&&source.depthWrite;
  material.side=THREE.DoubleSide;
 },staged?mesh=>cityMaterialStage(mesh,model):undefined);
}

function cloneVillageModel(tint:string,opacity:number,ownedMaterials:THREE.Material[]){
 const model=cachedVillageModel!.clone(true);
 // The board renderer is Z-up; glTF stores this asset with Y-up coordinates.
 model.rotation.x=Math.PI/2;
 configureBuildingMaterials(model,tint,opacity,ownedMaterials);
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
 configureBuildingMaterials(model,tint,opacity,ownedMaterials,true);
 return model;
}

function cloneStandaloneCityComponent(component:StandaloneCityComponent,tint:string,opacity:number,ownedMaterials:THREE.Material[]){
 const model=cachedCityComponents[component]!.clone(true);model.rotation.x=Math.PI/2;
 configureBuildingMaterials(model,tint,opacity,ownedMaterials);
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
function updateChimneySmoke(mesh:THREE.InstancedMesh,puffs:ChimneySmokePuff[],camera:THREE.Camera,time:number,wind=0,strength=.72){
 const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),scale=new THREE.Vector3(),color=new THREE.Color(),low=new THREE.Color('#b8c2c1'),high=new THREE.Color('#edf0e9');
 for(let index=0;index<puffs.length;index++){
  const puff=puffs[index],age=(time+puff.phase+SMOKE_CYCLE_SECONDS*2)%SMOKE_CYCLE_SECONDS,visible=age<SMOKE_PUFF_LIFETIME,progress=visible?age/SMOKE_PUFF_LIFETIME:0,fade=visible?Math.sin(Math.PI*progress):0,radius=visible?(.038+.058*progress)*Math.pow(fade,.42):0;
  position.copy(puff.position);position.x+=Math.cos(wind)*progress*.10*strength/.72;position.y+=Math.sin(wind)*progress*.10*strength/.72;position.x+=Math.sin(age*1.6+puff.phase)*.012;position.y+=Math.cos(age*1.25+puff.phase)*.01;position.z+=.035+progress*.22;
  scale.set(radius*1.35,radius,1);matrix.compose(position,camera.quaternion,scale);mesh.setMatrixAt(index,matrix);color.copy(low).lerp(high,progress);mesh.setColorAt(index,color);
 }
 mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
}

type WindmillPlayer={mixer?:THREE.AnimationMixer;rotor?:THREE.Object3D;root:THREE.Object3D;bounds:THREE.Sphere;elapsed:number;startRotation:number};
function createWindmillPlayer(model:THREE.Object3D,preferRuntime=false):WindmillPlayer|null{
 const bounds=new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere()),mixer=new THREE.AnimationMixer(model),clip=preferRuntime?undefined:cachedCityAnimations.find(animation=>/windmill_rotation/i.test(animation.name))??cachedCityAnimations[0];
 if(clip){mixer.clipAction(clip).play();return{mixer,root:model,bounds,elapsed:0,startRotation:0};}
 const rotor=model.getObjectByName('Windmill_Rotor');return rotor?{rotor,root:model,bounds,elapsed:0,startRotation:rotor.rotation.y}:null;
}

function forestGroundGeometry(seed:number,tileId:string,shape:THREE.Shape,settings:WoodlandSettings,trees:readonly VegetationPoint[]){
 const [q,r]=tileId.split(',').map(Number),cx=1.5*q!,cy=Math.sqrt(3)*(r!+q!/2);
 const outline=shape.getPoints().slice(0,-1),boundary=outline.flatMap((point,index)=>{const next=outline[(index+1)%outline.length]!,steps=Math.max(1,Math.ceil(point.distanceTo(next)/.12));return Array.from({length:steps},(_,step)=>point.clone().lerp(next,step/steps));}),segments=boundary.length;
 const positions:number[]=[],uvs:number[]=[],colors:number[]=[],indices:number[]=[],rings=[1,.8,.6,.4,.2];
 const moss=new THREE.Color('#688d42'),earth=new THREE.Color('#897044'),grass=new THREE.Color('#88a64c');
 const add=(x:number,y:number)=>{
  const wx=x+cx,wy=y+cy,patch=vegetationNoise(seed+18,wx*1.3,wy*1.3),moisture=vegetationNoise(seed+32,wx*.62,wy*.62);
  const color=moss.clone().lerp(earth,Math.min(1,Math.max(0,1-settings.mossCoverage)*.35+Math.max(0,patch-.38)*.85*settings.groundVariation*settings.soilCoverage)).lerp(grass,Math.min(1,Math.max(0,moisture-.42)*.8*settings.groundVariation*settings.grassCoverage));
  let cover=0;
  for(const tree of trees){
   const distance=Math.hypot(wx-tree.x,wy-tree.y),radius=tree.radius*1.35;
   const t=Math.max(0,1-distance/radius);
   cover+=t*t*(3-2*t);
  }
  color.multiplyScalar(1-Math.min(.27,cover*.19)*settings.contactShadow);
  positions.push(x,y,.004+vegetationNoise(seed+61,wx*1.1,wy*1.1)*.006);uvs.push(wx,wy);colors.push(color.r,color.g,color.b);
 };
 for(const radius of rings)for(const point of boundary)add(point.x*radius,point.y*radius);
 for(let ring=0;ring<rings.length-1;ring++)for(let i=0;i<segments;i++){
  const next=(i+1)%segments,a=ring*segments+i,b=ring*segments+next,c=(ring+1)*segments+next,d=(ring+1)*segments+i;indices.push(a,b,c,a,c,d);
 }
 const centerIndex=positions.length/3;add(0,0);
 for(let i=0;i<segments;i++)indices.push((rings.length-1)*segments+i,(rings.length-1)*segments+(i+1)%segments,centerIndex);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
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

function staticWorldLayer(world:WorldGraph,settings:MaterialSettingsById={},previewId?:MaterialId,terrainTransitionWidth=.08,forestGroundOptions:Partial<WoodlandSettings>={},forestOptions?:ForestRenderOptions,transitions:TerrainTransitionSettings=TERRAIN_TRANSITION_PRESETS.classic,dynamicGroundIds:ReadonlySet<string>=new Set()):StaticWorldLayer {
 const ground=normalizeWoodlandSettings(forestGroundOptions),settingsKey=JSON.stringify({settings,previewId,transitions,dynamicGroundIds:[...dynamicGroundIds].sort(),ground:[ground.groundVariation,ground.soilCoverage,ground.grassCoverage,ground.mossCoverage,ground.leafLitter,ground.contactShadow,ground,forestOptions?.density,forestOptions?.variant,forestOptions?.species,forestOptions?.variantByTile]});
 if(cachedWorldLayer?.world===world&&cachedWorldLayer.settingsKey===settingsKey){cachedWorldLayer.setTerrainTransitionWidth(terrainTransitionWidth);return cachedWorldLayer;}
 if(cachedWorldLayer){cachedWorldLayer.wetness.dispose();cachedWorldLayer.group.removeFromParent();for(const geometry of cachedWorldLayer.geometries)geometry.dispose();for(const material of cachedWorldLayer.materials)material.dispose();for(const texture of cachedWorldLayer.textures)texture.dispose();cachedWorldLayer.materialRuntime.dispose();}
 const group=new THREE.Group(),tileMeshes:THREE.Object3D[]=[],boundaries:THREE.Object3D[]=[],geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],textures:THREE.Texture[]=[],terrainMaterials=new Map<MaterialId,THREE.MeshStandardMaterial>(),materialRuntime=createMaterialRuntime(settings,materialAliasesForPreview(previewId));
 const floorTrees=vegetationForWorld(world,{woodland:ground,density:forestOptions?.density,profile:forestOptions?.variant&&forestOptions.variant!=='auto'?forestOptions.variant:'mixed',species:forestOptions?.species},tile=>forestOptions?.variantByTile?.[tile.id]??(forestOptions?.variant&&forestOptions.variant!=='auto'?forestOptions.variant:'mixed'));
 const organic=transitions.enabled?createOrganicGround(world,materialRuntime,settings,transitions):null;if(organic)materials.push(organic.material);
 const woodlandFloor=Object.values(world.tiles).some(tile=>tile.terrainId==='forest')?createWoodlandFloorTexture(ground.leafLitter):null;if(woodlandFloor)textures.push(woodlandFloor);
 for(const tile of Object.values(world.tiles)){
  const pos={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},shape=coastalTileShape(world,tile.id),geometry=tile.terrainId==='forest'?forestGroundGeometry(world.seed,tile.id,shape,ground,floorTrees.filter(tree=>Math.hypot(tree.x-pos.x,tree.y-pos.y)<1.65)):tile.terrainId==='lake'?lakeSurfaceGeometry():terrainTileGeometry(world,tile.id,shape);geometries.push(geometry);
  // ShapeGeometry uses its local XY coordinates as UVs. Remap this unit hex to
  // the full 0..1 range so each terrain SVG is drawn once across its own tile.
  if(tile.terrainId==='forest'){const p=geometry.getAttribute('position');for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+sampleTerrainHeight(world,p.getX(i)+pos.x,p.getY(i)+pos.y));geometry.computeVertexNormals();}
  const uv=geometry.getAttribute('uv');let hash=2166136261;for(const character of tile.id)hash=Math.imul(hash^character.charCodeAt(0),16777619);const random=seededRandom((world.seed^hash)>>>0),offsetU=random(),offsetV=random(),angle=tile.terrainId==='farmland'?0:random()*Math.PI*2,cos=Math.cos(angle),sin=Math.sin(angle);for(let i=0;i<uv.count;i++){const u=(uv.getX(i)+1)/2-.5,v=(uv.getY(i)+1)/2-.5;uv.setXY(i,(u*cos-v*sin)+.5+offsetU,(u*sin+v*cos)+.5+offsetV);}uv.needsUpdate=true;
  const materialId:MaterialId=tile.goldField?'terrain.gold-field':tile.terrainId==='forest'?'terrain.forest-soil':tile.terrainId==='mountain'?'terrain.mountain-rock':tile.terrainId==='clay'?'terrain.clay':tile.terrainId==='farmland'?'terrain.agricultural-soil':tile.terrainId==='pasture'?'terrain.grass':tile.terrainId==='desert'?'terrain.desert-sand':'water.deep';let terrainMaterial=terrainMaterials.get(materialId);if(!terrainMaterial){terrainMaterial=materialRuntime.standard(materialId,{}, {color:tile.terrainId==='lake'||tile.terrainId==='forest'?'#ffffff':undefined,vertexColors:tile.terrainId==='lake'||tile.terrainId==='forest',...(tile.terrainId==='forest'?{map:woodlandFloor}:{}),side:THREE.DoubleSide});terrainMaterials.set(materialId,terrainMaterial);materials.push(terrainMaterial);}if(organic&&tile.terrainId!=='lake'&&!tile.goldField){organic.apply(geometry,pos.x,pos.y);terrainMaterial=organic.material;}if(tile.terrainId==='lake'){terrainMaterial=new THREE.MeshStandardMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide});materials.push(terrainMaterial);}const mesh=new THREE.Mesh(geometry,terrainMaterial);if(tile.terrainId==='lake')mesh.renderOrder=-2;mesh.scale.set(1.0015,1.0015,1);mesh.position.set(pos.x,pos.y,0);mesh.userData={kind:'tile',id:tile.id};mesh.receiveShadow=tile.terrainId!=='lake';group.add(mesh);tileMeshes.push(mesh);
 }
 const terrainMaterialId:Record<TerrainId,MaterialId>={forest:'terrain.forest-soil',farmland:'terrain.agricultural-soil',mountain:'terrain.mountain-rock',clay:'terrain.clay',pasture:'terrain.grass',lake:'water.deep',desert:'terrain.desert-sand'},terrainBaseColors=Object.fromEntries(Object.entries(terrainMaterialId).map(([terrain,id])=>[terrain,MATERIAL_DEFINITIONS[id].baseColor])) as Record<TerrainId,string>,blendMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,side:THREE.DoubleSide,roughness:1,metalness:0,transparent:true,opacity:1,depthWrite:false});materials.push(blendMaterial);
 const beachGeometry=createCoastalBeachGeometry(world,COASTAL_BEACH_WIDTH,(x,y,tileId)=>terrainSurfaceHeight(world,x,y,[tileId]));
 if(beachGeometry){const beachMaterial=new THREE.MeshBasicMaterial({color:'#ffffff',vertexColors:true,side:THREE.DoubleSide,toneMapped:false,transparent:true,depthWrite:false}),beach=new THREE.Mesh(beachGeometry,beachMaterial);beach.name='TerrainTransition:CoastalBeach';beach.renderOrder=1;beach.castShadow=false;beach.receiveShadow=false;group.add(beach);geometries.push(beachGeometry);materials.push(beachMaterial);}
 let blendMesh:THREE.Mesh|null=null,coastBlendMesh:THREE.Mesh|null=null,blendWidth=-1;const setTerrainTransitionWidth=(width:number)=>{const nextWidth=THREE.MathUtils.clamp(width,0,.4);if(Math.abs(nextWidth-blendWidth)<.0001)return;blendWidth=nextWidth;for(const oldMesh of [blendMesh,coastBlendMesh])if(oldMesh){group.remove(oldMesh);const index=geometries.indexOf(oldMesh.geometry);if(index>=0)geometries.splice(index,1);oldMesh.geometry.dispose();}blendMesh=null;coastBlendMesh=null;if(nextWidth<=.001)return;const geometry=transitions.enabled?null:createTerrainColorTransitionGeometry(world,terrainBaseColors,nextWidth,(x,y)=>sampleTerrainHeight(world,x,y)+.025);if(geometry){blendMesh=new THREE.Mesh(geometry,blendMaterial);blendMesh.name='TerrainTransition:BaseColorBlend';blendMesh.renderOrder=1;blendMesh.castShadow=false;blendMesh.receiveShadow=false;group.add(blendMesh);geometries.push(geometry);}const coastalGeometry=createCoastalLandColorTransitionGeometry(world,nextWidth,(x,y,tileId)=>terrainSurfaceHeight(world,x,y,[tileId]));if(coastalGeometry){coastBlendMesh=new THREE.Mesh(coastalGeometry,blendMaterial);coastBlendMesh.name='TerrainTransition:CoastalLandBlend';coastBlendMesh.renderOrder=.95;coastBlendMesh.castShadow=false;coastBlendMesh.receiveShadow=false;group.add(coastBlendMesh);geometries.push(coastalGeometry);}};setTerrainTransitionWidth(terrainTransitionWidth);
 const wetness=createTerrainWetness();
 for(const tile of tileMeshes)if(tile instanceof THREE.Mesh&&world.tiles[String(tile.userData.id)]?.terrainId!=='lake'&&!Array.isArray(tile.material)&&tile.material instanceof THREE.MeshStandardMaterial&&tile.material.colorWrite)wetness.apply(tile.material);
 const groundBatches=batchGround(tileMeshes,dynamicGroundIds);group.add(groundBatches.group);geometries.push(...groundBatches.geometries);
 const borders=createHexBorders(world);group.add(borders);boundaries.push(borders);geometries.push(borders.geometry);materials.push(borders.material);
 cachedWorldLayer={wetness,world,settingsKey,group,tileMeshes,boundaries,geometries,materials,textures,materialRuntime,setTerrainTransitionWidth};return cachedWorldLayer;
}

function buildingVisualSeed(worldSeed:number,nodeId:string){let hash=(worldSeed^2166136261)>>>0;for(const character of nodeId)hash=Math.imul(hash^character.charCodeAt(0),16777619);return hash>>>0;}

export interface CinematicKeyframe {x:number;y:number;rotation:number;tilt:number;zoom:number}
export interface CinematicPath {keyframes:readonly CinematicKeyframe[];duration:number;playing:boolean;position:number}

export type WorldCameraBookmark=CameraPose;
export type WorldCameraSubject={id:string;label:string;x:number;y:number};
export type WorldCameraControls={capture:()=>WorldCameraBookmark;restore:(bookmark:WorldCameraBookmark)=>void;subjects:()=>WorldCameraSubject[];animateTo:(bookmark:WorldCameraBookmark,durationMs:number,onComplete?:()=>void)=>void;cancelAnimation:()=>void};

export function WorldView({state,mode,buildingContactStudy=false,showWindGusts=false,paintover=false,ambientOceanFish=false,productionEvents,expeditionHarbors,expeditionShips,onExpeditionShipPick,onFishingGroundInspect,placementTargets,expeditionMissions,cameraFocusTileIds,ambientOrbit=false,onCameraControls,onViewSample,onAtmosphereSample,wildlifeDensity=1,graphicsQuality,adaptiveResolution=false,constructionPreview=0,workerPreview=0,cityUpgradePreview=0,measureGpu=false,worldLighting,movingShipId,showRoadPlayerColors=true,showRoadOutlines=false,roadProfile='cobblestone',showRobber=true,showIndicators=true,portTrade,onPick,onDevelopmentClick,onHover,onTileHover,onTileInteraction,onPortClick,onPortHover,overlays,hintPulses,roadNetworkHighlight,shipNetworkHighlight,forestOptions:baseForestOptions,environmentOptions,showCompass,environmentPaused=false,environmentTime,onEnvironmentSample,oceanOptions:baseOceanOptions,oceanLab=false,oceanLabOpen=false,roadJunctionPreview=false,riverStylePreview=false,oceanLabVessels=2,oceanLabRoute='circuit',mountainOptions,lakeOptions,farmlandOptions,clayOptions,pastureOptions,materialOverrides:baseMaterialOverrides,materialPreviewId,cityModelPreview='city',cinematicCamera=false,cinematicPath,onCinematicPosition,onTerrainInspect,terrainDiagnostic,terrainContourInterval=.1,terrainTransitions=TERRAIN_TRANSITION_PRESETS.classic,animationPaused=false,showPlacementOptions=true,showPortIndicators=true,terrainTransitionWidth=.08,onRenderStats,onCanvas,onCapture,onFirstFrame,onSheepFlee,onKnightTravel,diagnostics=false,enableBoardProbe=false,diagnosticTimings}:{state:GameState;mode:Mode;buildingContactStudy?:boolean;showWindGusts?:boolean;paintover?:boolean;ambientOceanFish?:boolean;productionEvents?:readonly ProductionFeedbackEvent[];cameraFocusTileIds?:readonly string[];ambientOrbit?:boolean;onCameraControls?:(controls:WorldCameraControls|null)=>void;onViewSample?:(view:{x:number;y:number;zoom:number;bearing:number})=>void;onAtmosphereSample?:(sample:AtmosphericState,phase:number)=>void;wildlifeDensity?:number;onExpeditionShipPick?:(id:string)=>void;placementTargets?:{kind:'node'|'connection';ids:readonly string[]};onFishingGroundInspect?:(id:string)=>void;expeditionHarbors?:Record<string,number>;expeditionShips?:readonly {id:string;routeId:string;ownerId:string}[];expeditionMissions?:readonly ExpeditionMissionVisual[];graphicsQuality?:GraphicsPreset;adaptiveResolution?:boolean;constructionPreview?:number;workerPreview?:number;cityUpgradePreview?:number;measureGpu?:boolean;worldLighting?:WorldLightingMode;movingShipId?:string|null;showRoadPlayerColors?:boolean;showRoadOutlines?:boolean;roadProfile?:RoadProfileId;showRobber?:boolean;showIndicators?:boolean;portTrade?:{portId:string;sequence:number}|null;onPick:(kind:Pick['kind'],id:string)=>void;onDevelopmentClick?:(ownerId:string,track:DevelopmentTrack)=>void;onHover?:(target:(SpatialPick&{legal:boolean;reason?:string})|null)=>void;onTileHover?:(tileId:string|null)=>void;onTileInteraction?:(tileId:string)=>void;onPortClick?:(portId:string)=>void;onPortHover?:(portId:string|null)=>void;overlays?:ReactNode;hintPulses?:readonly WorldHintPulse[];roadNetworkHighlight?:{connectionIds:readonly string[];color:string;kind?:'road'|'ship'}|null;shipNetworkHighlight?:{connectionIds:readonly string[];color:string;kind:'ship'}|null;forestOptions?:ForestRenderOptions;environmentOptions?:Partial<EnvironmentConfig>;showCompass?:boolean;environmentPaused?:boolean;environmentTime?:number;onEnvironmentSample?:(sample:ReturnType<typeof sampleEnvironment>)=>void;oceanOptions?:Partial<Omit<OceanSettings,'waves'>>&{waves?:Partial<OceanSettings['waves']>};oceanLab?:boolean;oceanLabOpen?:boolean;roadJunctionPreview?:boolean;riverStylePreview?:boolean;oceanLabVessels?:number;oceanLabRoute?:'circuit'|'s-curve'|'straight';mountainOptions?:MountainRenderOptions;lakeOptions?:LakeRenderOptions;farmlandOptions?:FarmlandRenderOptions;clayOptions?:ClayRenderOptions;pastureOptions?:PastureRenderOptions;materialOverrides?:MaterialSettingsById;materialPreviewId?:MaterialId;cityModelPreview?:CityModelPreview;cinematicCamera?:boolean;cinematicPath?:CinematicPath;onCinematicPosition?:(position:number)=>void;onTerrainInspect?:(point:{x:number;y:number}|null)=>void;terrainDiagnostic?:TerrainDiagnostic;terrainContourInterval?:number;terrainTransitions?:TerrainTransitionSettings;animationPaused?:boolean;showPlacementOptions?:boolean;showPortIndicators?:boolean;terrainTransitionWidth?:number;onRenderStats?:(stats:ForestRenderStats)=>void;onCanvas?:(canvas:HTMLCanvasElement|null)=>void;onCapture?:(capture:(()=>string)|null)=>void;onSheepFlee?:()=>void;onKnightTravel?:(active:boolean)=>void;onFirstFrame?:()=>void;diagnostics?:boolean;enableBoardProbe?:boolean;diagnosticTimings?:{dispatchMs:number;persistenceMs:number}}) {

 const forestOptions=paintover?{...baseForestOptions,woodland:{...PAINTOVER_WOODLAND,...baseForestOptions?.woodland}}:baseForestOptions;
 const oceanOptions=paintover?{...PAINTOVER_OCEAN,...baseOceanOptions}:baseOceanOptions;
 const materialOverrides=paintover?{...PAINTOVER_MATERIALS,...baseMaterialOverrides}:baseMaterialOverrides;
 const productionRef=useRef(productionEvents);productionRef.current=productionEvents;
 const developmentClickRef=useRef(onDevelopmentClick);developmentClickRef.current=onDevelopmentClick;
 const sheepFleeRef=useRef(onSheepFlee);sheepFleeRef.current=onSheepFlee;
 const knightTravelRef=useRef(onKnightTravel);knightTravelRef.current=onKnightTravel;
 const constructionPreviewRef=useRef<()=>void>(()=>{});
 const workerPreviewRef=useRef<()=>void>(()=>{});
 const cityUpgradePreviewRef=useRef<()=>void>(()=>{});
 const adaptiveRef=useRef(adaptiveResolution);adaptiveRef.current=adaptiveResolution;
 const qualityRef=useRef(graphicsQuality);qualityRef.current=graphicsQuality;
 const gpuTimingRef=useRef(diagnostics||measureGpu);gpuTimingRef.current=diagnostics||measureGpu;
 const movingShipRef=useRef(movingShipId);movingShipRef.current=movingShipId;
 const worldLightingRef=useRef(worldLighting);worldLightingRef.current=worldLighting;
 const clockPhaseRef=useRef<number|undefined>(undefined);
 const [cameraBearing,setCameraBearing]=useState(0),resetNorthRef=useRef<()=>void>(()=>{});
 const terrainInspectRef=useRef(onTerrainInspect);terrainInspectRef.current=onTerrainInspect;
 const environmentCallback=useRef(onEnvironmentSample);environmentCallback.current=onEnvironmentSample;
 const environmentRef=useRef({config:ENVIRONMENT_DEFAULTS,paused:false,time:undefined as number|undefined,enabled:true});
 const environmentConfig=normalizeEnvironment({...ENVIRONMENT_DEFAULTS,seed:state.seed??state.world.seed,...environmentOptions});
 environmentRef.current={config:environmentConfig,paused:environmentPaused,time:environmentTime,enabled:!!environmentOptions||(!forestOptions?.gallery&&forestOptions?.sunDirection===undefined&&forestOptions?.lightDirection===undefined)};
 const [allowCanvasInit,setAllowCanvasInit]=useState(false),[canvasReady,setCanvasReady]=useState(false),firstFrameRef=useRef(false);
 const [contextStatus,setContextStatus]=useState<'ok'|'lost'|'unavailable'>('ok'),[rendererGeneration,setRendererGeneration]=useState(0),contextLostRef=useRef(false);
 const [villageAssetReady,setVillageAssetReady]=useState(Boolean(cachedVillageModel));
 const [cityAssetReady,setCityAssetReady]=useState(Boolean(cachedCityModel));
 const [harborAssetReady,setHarborAssetReady]=useState(Boolean(cachedExpeditionHarbor));
 const fishingInspectRef=useRef(onFishingGroundInspect);fishingInspectRef.current=onFishingGroundInspect;
 const expeditionMissionsRef=useRef(expeditionMissions);expeditionMissionsRef.current=expeditionMissions;
 const syncExpeditionMissionsRef=useRef<()=>void>(()=>{});
 const expeditionShipPickRef=useRef(onExpeditionShipPick);expeditionShipPickRef.current=onExpeditionShipPick;
 const expeditionShipsRef=useRef(expeditionShips);expeditionShipsRef.current=expeditionShips;
 const syncExpeditionShipsRef=useRef<()=>void>(()=>{});
 const cameraFocusTileIdsRef=useRef(cameraFocusTileIds);cameraFocusTileIdsRef.current=cameraFocusTileIds;
 const expeditionHarborsRef=useRef(expeditionHarbors);expeditionHarborsRef.current=expeditionHarbors;
 const hasExpeditionHarbors=!!expeditionHarbors&&Object.keys(expeditionHarbors).length>0;
 const expeditionHarborKey=JSON.stringify(expeditionHarbors??{});
 useEffect(()=>{
  let active=true;
  if(hasExpeditionHarbors)loadExpeditionHarbor().then(()=>{if(active)setHarborAssetReady(true);}).catch(()=>{if(active)setAssetWarning(true);});
  return()=>{active=false;};
 },[hasExpeditionHarbors]);
 const [portShipAssetReady,setPortShipAssetReady]=useState(Boolean(cachedPortShipModel));
 const [portDockAssetReady,setPortDockAssetReady]=useState(Boolean(cachedPortDockModel));
 const [portShipAssetSettled,setPortShipAssetSettled]=useState(Boolean(cachedPortShipModel));
 const [assetWarning,setAssetWarning]=useState(false);
 useEffect(()=>{
  let secondFrame=0;
  const firstFrame=requestAnimationFrame(()=>{secondFrame=requestAnimationFrame(()=>setAllowCanvasInit(true));});
  return()=>{cancelAnimationFrame(firstFrame);cancelAnimationFrame(secondFrame);};
 },[]);
 useEffect(()=>{
  let active=true;
  const standalone=forestOptions?.gallery&&['windmill','brewery','furnace'].includes(cityModelPreview)?cityModelPreview as StandaloneCityComponent:null;
  if(standalone)setCityAssetReady(false);
  withAssetDeadline(loadVillageModel()).then(()=>{if(active)setVillageAssetReady(true);}).catch(()=>{
   if(!active)return;
   cachedVillageModel??=createFallbackArchitecture(false);setVillageAssetReady(true);setAssetWarning(true);
  });
  if(!forestOptions?.gallery||oceanLab){
   withAssetDeadline(loadPortShipModel()).then(()=>{if(active){setPortShipAssetReady(true);setPortShipAssetSettled(true);}}).catch(()=>{if(active){setPortShipAssetReady(false);setPortShipAssetSettled(true);setAssetWarning(true);}});
   loadPortDockModel().then(()=>{if(active)setPortDockAssetReady(true);}).catch(()=>{if(active){setPortDockAssetReady(false);setAssetWarning(true);}});
  }
  const cityLoads:Promise<unknown>[]=[loadCityModel()];if(standalone)cityLoads.push(loadCityComponent(standalone));
  withAssetDeadline(Promise.all(cityLoads)).then(()=>{if(active)setCityAssetReady(true);}).catch(()=>{
   if(!active)return;
   cachedCityModel??=createFallbackArchitecture(true);setCityAssetReady(true);setAssetWarning(true);
  });
  return()=>{active=false;};
 },[cityModelPreview,forestOptions?.gallery,oceanLab]);
 const useKayKitVillage=villageAssetReady&&cachedVillageModel!==null;
 const useKayKitCity=cityAssetReady&&cachedCityModel!==null;
 const portTradeRef=useRef<(portId:string)=>void>(()=>{});
 const previousFogRef=useRef<{seed:number;tiles:NonNullable<GameState["expansion"]>["fogTiles"]}|null>(null);
 const navigationMemory=useRef<{world:WorldGraph;pilots:NavigationPilot[]}|null>(null),host=useRef<HTMLDivElement>(null),popLayerRef=useRef<HTMLDivElement>(null),refreshPopPositionsRef=useRef<()=>void>(()=>{}),refreshPlacementTargetsRef=useRef<()=>void>(()=>{}),placementOptionsVisibleRef=useRef(showPlacementOptions),firstFrameCallbackRef=useRef(onFirstFrame),rendererRef=useRef<THREE.WebGLRenderer|null>(null),previousRobberRef=useRef<{world:WorldGraph;tileId:string}|null>(null),robberTransitionRef=useRef<{world:WorldGraph;fromX:number;fromY:number;fromZ:number;toX:number;toY:number;toZ:number;startedAt:number;duration:number}|null>(null),labelLayerRef=useRef<HTMLDivElement>(null),pickRef=useRef(onPick),hoverRef=useRef(onHover),portClickRef=useRef(onPortClick),portHoverRef=useRef(onPortHover),viewRef=useRef<View|null>(null),manualViewRef=useRef(false),pointerPositionRef=useRef<ScreenPoint|null>(null),canvasCallbackRef=useRef(onCanvas),captureCallbackRef=useRef(onCapture),animationPausedRef=useRef(animationPaused),stateSyncRef=useRef<(nextState:GameState,nextMode:Mode)=>void>(()=>{}),pendingPortShipAnimationsRef=useRef(new Set<string>()),syncPortIndicatorsRef=useRef<(visible:boolean)=>void>(()=>{});
 const placementTargetsRef=useRef(placementTargets);placementTargetsRef.current=placementTargets;
 const hintPulsesRef=useRef<readonly WorldHintPulse[]>(hintPulses??[]),syncHintPulsesRef=useRef<()=>void>(()=>{}),roadNetworkHighlightRef=useRef<{connectionIds:readonly string[];color:string;kind?:'road'|'ship'}|null>(roadNetworkHighlight??null),syncRoadNetworkHighlightRef=useRef<(value:{connectionIds:readonly string[];color:string;kind?:'road'|'ship'}|null)=>void>(()=>{});
 useEffect(()=>{hintPulsesRef.current=showIndicators?hintPulses??[]:[];syncHintPulsesRef.current();},[hintPulses,showIndicators]);
 useEffect(()=>{roadNetworkHighlightRef.current=showIndicators?shipNetworkHighlight??roadNetworkHighlight??null:null;syncRoadNetworkHighlightRef.current(roadNetworkHighlightRef.current);},[roadNetworkHighlight,shipNetworkHighlight,showIndicators]);
 const [liveStats,setLiveStats]=useState<ForestRenderStats|null>(null);
 const oceanOptionsRef=useRef(oceanOptions),updateOceanSettingsRef=useRef<(options:NonNullable<typeof oceanOptions>)=>void>(()=>{});oceanOptionsRef.current=oceanOptions;
 useEffect(()=>{updateOceanSettingsRef.current(oceanOptions??{});},[JSON.stringify(oceanOptions??{})]);
 const wildlifeDensityRef=useRef(wildlifeDensity);wildlifeDensityRef.current=wildlifeDensity;
 const atmosphereSampleRef=useRef(onAtmosphereSample);atmosphereSampleRef.current=onAtmosphereSample;
 const viewSampleRef=useRef(onViewSample);viewSampleRef.current=onViewSample;
 const cameraControlsRef=useRef(onCameraControls);cameraControlsRef.current=onCameraControls;
 const ambientOrbitRef=useRef(ambientOrbit);ambientOrbitRef.current=ambientOrbit;
 const cinematicPathRef=useRef(cinematicPath),cinematicPositionRef=useRef(onCinematicPosition);cinematicPathRef.current=cinematicPath;cinematicPositionRef.current=onCinematicPosition;
 const tileHoverCallbackRef=useRef(onTileHover);tileHoverCallbackRef.current=onTileHover;
 const tileInteractionRef=useRef(onTileInteraction);tileInteractionRef.current=onTileInteraction;
 const statsRef=useRef(onRenderStats),worldViewRef=useRef<WorldGraph|null>(null);pickRef.current=onPick;hoverRef.current=onHover;portClickRef.current=onPortClick;portHoverRef.current=onPortHover;firstFrameCallbackRef.current=onFirstFrame;placementOptionsVisibleRef.current=showPlacementOptions;statsRef.current=onRenderStats?(value=>onRenderStats(value)):(diagnostics?setLiveStats:undefined);canvasCallbackRef.current=onCanvas;captureCallbackRef.current=onCapture;animationPausedRef.current=animationPaused;
 const terrainTransitionsKey=JSON.stringify(terrainTransitions);
 const woodlandKey=JSON.stringify(forestOptions?.woodland??{}),woodlandDiagnostics=forestOptions?.diagnostics??false,diagnosticMode=forestOptions?.diagnosticMode,treeFocus=forestOptions?.treeFocus,treeFocusAge=forestOptions?.treeFocusAge,treeFocusSpecies=forestOptions?.treeFocusSpecies;
 const density=forestOptions?.density??1,detailDensity=forestOptions?.detailDensity??1,variant=forestOptions?.variant??'auto',forestSpecies=forestOptions?.species??'mixed',treeModelStyle=forestOptions?.treeModelStyle??'procedural',treeModelPreview=forestOptions?.treeModelPreview??'mix',variantMapKey=JSON.stringify(forestOptions?.variantByTile??{}),showProductivity=forestOptions?.showProductivity??true,showBoundaries=forestOptions?.showBoundaries??true,showInfrastructure=forestOptions?.showInfrastructure??true,wireframe=forestOptions?.wireframe??false,sunDirection=forestOptions?.sunDirection??forestOptions?.lightDirection??WORLD_MOTION_DIRECTIONS.sun,lightIntensity=forestOptions?.lightIntensity??ART_LIGHTING_PRESETS.daylight.intensity,ambientIntensity=forestOptions?.ambientIntensity??ART_LIGHTING_PRESETS.daylight.ambient,lightColor=forestOptions?.lightColor??ART_LIGHTING_PRESETS.daylight.light,hemisphereSkyColor=forestOptions?.hemisphereSkyColor??ART_LIGHTING_PRESETS.daylight.sky,hemisphereGroundColor=forestOptions?.hemisphereGroundColor??ART_LIGHTING_PRESETS.daylight.ground,shadowIntensity=forestOptions?.shadowIntensity??ART_LIGHTING_PRESETS.daylight.shadowIntensity,shadows=forestOptions?.shadows??true,backgroundColor=forestOptions?.backgroundColor??ART_LIGHTING_PRESETS.daylight.background,cameraTilt=forestOptions?.cameraTilt??0,cameraRotation=forestOptions?.cameraRotation??0,cameraZoom=forestOptions?.zoom??(state.world.radius===2?1.4:state.world.radius===3?1.15:.85),gallery=forestOptions?.gallery??false;
 const showBoundariesRef=useRef(showBoundaries),syncBoundariesRef=useRef<()=>void>(()=>{}),terrainTransitionWidthRef=useRef(terrainTransitionWidth),syncTerrainTransitionRef=useRef<()=>void>(()=>{});showBoundariesRef.current=showBoundaries;terrainTransitionWidthRef.current=terrainTransitionWidth;useEffect(()=>{syncBoundariesRef.current();},[showBoundaries]);useEffect(()=>{syncTerrainTransitionRef.current();},[terrainTransitionWidth]);
 const viewConfigRef=useRef({cameraTilt,cameraRotation,cameraZoom,gallery}),updateViewConfigRef=useRef<()=>void>(()=>{}),lightingConfigRef=useRef({sunDirection,lightIntensity,ambientIntensity,lightColor,hemisphereSkyColor,hemisphereGroundColor,shadowIntensity,shadows,backgroundColor}),updateLightingRef=useRef<()=>void>(()=>{});viewConfigRef.current={cameraTilt,cameraRotation,cameraZoom,gallery};lightingConfigRef.current={sunDirection,lightIntensity,ambientIntensity,lightColor,hemisphereSkyColor,hemisphereGroundColor,shadowIntensity,shadows,backgroundColor};
 const currentRoads=new Map(Object.values(state.roads).map(road=>[road.connectionId,road.ownerId])),currentStructures=new Map(Object.values(state.structures).map(structure=>[structure.nodeId,`${structure.ownerId}:${structure.level}`])),previousRoadsRef=useRef<Map<string,string>|null>(null),previousStructuresRef=useRef<Map<string,string>|null>(null),newRoadIds=new Set(previousRoadsRef.current?[...currentRoads].filter(([id,owner])=>previousRoadsRef.current?.get(id)!==owner).map(([id])=>id):[]),newStructureIds=new Set(previousStructuresRef.current?[...currentStructures].filter(([id,signature])=>previousStructuresRef.current?.get(id)!==signature).map(([id])=>id):[]);
 const roadKey=JSON.stringify(Object.values(state.roads).map(road=>[road.connectionId,road.ownerId])),structureKey=JSON.stringify(Object.values(state.structures).map(structure=>[structure.nodeId,structure.ownerId,structure.level,!!structure.cityRuins])),playerColorKey=state.players.map(player=>`${player.id}:${player.color}`).join('|'),materialOverridesKey=JSON.stringify(materialOverrides??{}),legalityKey=`${state.phase}:${state.turnStep}:${state.activePlayerIndex}:${state.setupIndex}:${state.robberTileId}:${state.pendingSetupSettlementNodeId??''}`;
 useEffect(()=>{
  let runtimeState=state,runtimeMode=mode;
  let concealedProductionTiles=new Set(Object.keys(runtimeState.expansion?.fogTiles??{}));
  if(!allowCanvasInit||(!gallery&&(!useKayKitVillage||!useKayKitCity||!portShipAssetSettled)))return;
  setCanvasReady(false);firstFrameRef.current=false;
  const root=host.current,labelLayer=labelLayerRef.current;if(!root||!labelLayer)return;const initializationStarted=performance.now(),performanceMonitor=new PerformanceMonitor();rendererInitializationCount++;labelLayer.replaceChildren();
  const scene=new THREE.Scene();
  const gustNodes=Object.values(runtimeState.world.nodes);
  const windGustLayer=showWindGusts&&gustNodes.length?createWindGusts({minX:Math.min(...gustNodes.map(n=>n.x)),maxX:Math.max(...gustNodes.map(n=>n.x)),minY:Math.min(...gustNodes.map(n=>n.y)),maxY:Math.max(...gustNodes.map(n=>n.y))}):null;
  if(windGustLayer)scene.add(windGustLayer.group);
const showWeather=!gallery||oceanLab;let weatherField=showWeather?tryWeatherPresentation('field initialization',()=>createWeatherField(runtimeState.world)):null;
  let driftingClouds=showWeather?tryWeatherPresentation('cloud initialization',()=>createDriftingClouds(scene,runtimeState.world)):null;
  let rainPresentation=showWeather&&weatherField&&driftingClouds?tryWeatherPresentation('rain initialization',()=>createRain(scene,runtimeState.world,weatherField!,driftingClouds!.rainClouds)):null;const citiesPresentation=createCitiesPresentation(scene,(state,id)=>buildingBaseHeight(state.world,id,state.structures,placementOptions,2),(state,id,x,y)=>terrainSurfaceHeight(state.world,x,y,state.world.nodes[id]?.adjacentTileIds??[],state.structures,placementOptions));let backgroundTexture=artBackdropTexture(backgroundColor),currentBackgroundColor=backgroundColor;scene.background=backgroundTexture;
  const camera=new THREE.OrthographicCamera(-11,11,8,-8,.1,100),sameWorld=worldViewRef.current===runtimeState.world,savedView=sameWorld&&manualViewRef.current?viewRef.current:null,fit=fittedWorldView(runtimeState.world,root.clientWidth,root.clientHeight,viewConfigRef.current.cameraTilt,viewConfigRef.current.cameraRotation,Object.keys(runtimeState.expansion?.fogTiles??{}),cameraFocusTileIdsRef.current),distance=30;let rotation=THREE.MathUtils.degToRad(viewConfigRef.current.cameraRotation),tilt=THREE.MathUtils.degToRad(viewConfigRef.current.cameraTilt);worldViewRef.current=runtimeState.world;if(!sameWorld){viewRef.current=null;manualViewRef.current=false;}let userAdjusted=Boolean(savedView),targetX=viewConfigRef.current.gallery?0:savedView?.x??fit.x,targetY=viewConfigRef.current.gallery?0:savedView?.y??fit.y;
  const orientCamera=()=>{
   if(tilt<Math.PI/360){
    camera.up.set(-Math.sin(rotation),Math.cos(rotation),0);camera.position.set(targetX,targetY,distance);
   }else{
    camera.up.set(0,0,1);camera.position.set(targetX+Math.sin(rotation)*Math.sin(tilt)*distance,targetY-Math.cos(rotation)*Math.sin(tilt)*distance,Math.cos(tilt)*distance);
   }
   camera.lookAt(targetX,targetY,0);setCameraBearing(normalizeBearing(Math.round(-rotation*180/Math.PI)));
  };
  resetNorthRef.current=()=>{rotation=0;viewConfigRef.current={...viewConfigRef.current,cameraRotation:0};orientCamera();rememberView();refreshHover();};
  orientCamera();camera.zoom=viewConfigRef.current.gallery?viewConfigRef.current.cameraZoom:savedView?.zoom??fit.zoom;camera.updateProjectionMatrix();
  const touchDevice=navigator.maxTouchPoints>0&&window.matchMedia('(pointer: coarse)').matches;
  let renderer:THREE.WebGLRenderer;
  try{renderer=rendererRef.current??new THREE.WebGLRenderer({antialias:!touchDevice,alpha:false,powerPreference:touchDevice?'low-power':'default'});}
  catch{weatherField?.dispose();driftingClouds?.dispose();rainPresentation?.dispose();citiesPresentation.dispose();backgroundTexture.dispose();setContextStatus('unavailable');return;}
  const previousShaderError=renderer.debug.onShaderError;
  renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{
   if(gl.getShaderSource(vertex)?.includes('uCloudData')){
    console.error('HexLand rain shader failed',{
     program:gl.getProgramInfoLog(program),vertex:gl.getShaderInfoLog(vertex),fragment:gl.getShaderInfoLog(fragment)
    });
    rainPresentation?.disable();return;
   }
   if(previousShaderError)previousShaderError(gl,program,vertex,fragment);
   else console.error('HexLand shader failed',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment));
  };
  const contextLost=(event:Event)=>{event.preventDefault();contextLostRef.current=true;setContextStatus('lost');setCanvasReady(false);};
  const contextRestored=()=>{contextLostRef.current=false;setContextStatus('ok');setRendererGeneration(value=>value+1);};
  renderer.domElement.addEventListener('webglcontextlost',contextLost);
  renderer.domElement.addEventListener('webglcontextrestored',contextRestored);if(!rendererRef.current){rendererRef.current=renderer;renderer.setPixelRatio(touchDevice?Math.min(devicePixelRatio,1.5):Math.min(devicePixelRatio*(gallery||window.innerWidth<700?1:1.25),gallery||window.innerWidth<700?2:2.5));renderer.setSize(root.clientWidth,root.clientHeight);}let gpuTimer:ReturnType<typeof createGpuFrameTimer>|undefined;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=shadows;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=shadows&&!firstFrameRef.current;if(renderer.domElement.parentElement!==root)root.appendChild(renderer.domElement);canvasCallbackRef.current?.(renderer.domElement);captureCallbackRef.current?.(()=>{renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');});
  const hemisphere=new THREE.HemisphereLight(hemisphereSkyColor,hemisphereGroundColor,ambientIntensity);hemisphere.position.set(0,0,1);scene.add(hemisphere);
  // Sun direction is expressed on the board's X/Y plane. Three.js projects
  // cast shadows away from this light vector, independently of ocean wind.
  const sunAngle=THREE.MathUtils.degToRad(sunDirection),sun=new THREE.DirectionalLight(lightColor,lightIntensity);sun.position.set(Math.cos(sunAngle)*9,Math.sin(sunAngle)*9,15);sun.castShadow=shadows;sun.shadow.intensity=shadowIntensity;sun.shadow.mapSize.set(3072,3072);sun.shadow.camera.left=-13;sun.shadow.camera.right=13;sun.shadow.camera.top=13;sun.shadow.camera.bottom=-13;sun.shadow.camera.near=.5;sun.shadow.camera.far=44;sun.shadow.bias=-.0005;sun.shadow.normalBias=.025;sun.shadow.radius=3;scene.add(sun,sun.target);const moon=new THREE.DirectionalLight('#a9caff',0);scene.add(moon,moon.target);updateLightingRef.current=()=>{const config=lightingConfigRef.current,angle=THREE.MathUtils.degToRad(config.sunDirection);hemisphere.color.set(config.hemisphereSkyColor);hemisphere.groundColor.set(config.hemisphereGroundColor);hemisphere.intensity=config.ambientIntensity;sun.color.set(config.lightColor);sun.intensity=config.lightIntensity;sun.position.set(Math.cos(angle)*9,Math.sin(angle)*9,15);sun.castShadow=config.shadows;sun.shadow.intensity=config.shadowIntensity;renderer.shadowMap.enabled=config.shadows;renderer.shadowMap.needsUpdate=true;if(config.backgroundColor!==currentBackgroundColor){const next=artBackdropTexture(config.backgroundColor);scene.background=next;backgroundTexture.dispose();backgroundTexture=next;currentBackgroundColor=config.backgroundColor;} };
  const targetObjects=new Map<string,THREE.Object3D>(),roadHintFlows:{connectionId:string;from:THREE.Vector2;to:THREE.Vector2;dots:{outline:THREE.Mesh;core:THREE.Mesh}[];phase:number}[]=[],roadNetworkFlows:{connectionId:string;from:THREE.Vector2;to:THREE.Vector2;dots:{outline:THREE.Mesh;core:THREE.Mesh}[];phase:number;kind?:'road'|'ship'}[]=[],materials:THREE.Material[]=[],geometries:THREE.BufferGeometry[]=[],textures:THREE.Texture[]=[],windmillPlayers:WindmillPlayer[]=[],smokeEmitters:{parent:THREE.Object3D;nodeId:string;localPosition:THREE.Vector3;phase:number}[]=[],landingAnimations:{object:THREE.Object3D;targetZ:number;startedAt:number;duration:number;startHeight:number;fadeMaterials:{material:THREE.Material;opacity:number;transparent:boolean;depthWrite:boolean}[]}[]=[],robberAnimations:{object:THREE.Group;fromX:number;fromY:number;fromZ:number;toX:number;toY:number;toZ:number;viaX?:number;viaY?:number;viaZ?:number;startedAt:number;duration:number}[]=[],shorelinePulseMeshes:{mesh:THREE.Mesh;phase:number;baseWidth:number}[]=[],motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)'),materialRuntime=createMaterialRuntime(materialOverrides,materialAliasesForPreview(materialPreviewId));
  const addLandingAnimation=(object:THREE.Object3D,targetZ:number,fadeIn=false)=>{if(motionPreference.matches||animationPausedRef.current){object.position.z=targetZ;return;}const fadeMaterials:{material:THREE.Material;opacity:number;transparent:boolean;depthWrite:boolean}[]=[];if(fadeIn)object.traverse(child=>{if(child instanceof THREE.Mesh)for(const material of Array.isArray(child.material)?child.material:[child.material]){fadeMaterials.push({material,opacity:material.opacity,transparent:material.transparent,depthWrite:material.depthWrite});material.transparent=true;material.depthWrite=false;material.opacity=0;}});const startHeight=fadeIn?-.68:.8;object.position.z=targetZ+startHeight;landingAnimations.push({object,targetZ,startedAt:performance.now(),duration:fadeIn?760:180,startHeight,fadeMaterials});};
  const addSmokeEmitters=(parent:THREE.Object3D,nodeId:string,positions:readonly (readonly [number,number,number])[])=>{const phase=buildingVisualSeed(runtimeState.world.seed,`${nodeId}:chimney`)/0xffffffff*SMOKE_CYCLE_SECONDS;positions.forEach((position,index)=>{for(let puff=0;puff<4;puff++)smokeEmitters.push({parent,nodeId,localPosition:new THREE.Vector3(...position),phase:(phase+index*.73+puff*SMOKE_CYCLE_SECONDS/4)%SMOKE_CYCLE_SECONDS});});};
  const economicActors=createEconomicActors(scene),tradeCaravans=createTradeCaravans(scene);
  const fogTiles=runtimeState.expansion?.fogTiles;
  const oldFog=previousFogRef.current;
  const revealedFog=oldFog?.seed===runtimeState.world.seed
   ?Object.fromEntries(Object.entries(oldFog.tiles??{}).filter(([id])=>!fogTiles?.[id])):{};
  previousFogRef.current={seed:runtimeState.world.seed,tiles:fogTiles?{...fogTiles}:undefined};
  const animateReveal=Object.keys(revealedFog).length>0&&!motionPreference.matches&&!animationPausedRef.current;
  const revealStarted=performance.now();
  const presentationWorld=fogPresentationWorld(runtimeState.world,fogTiles);
  const departingFog=animateReveal?createFogIslandsCover(presentationWorld,revealedFog,cloudTexture(13)):undefined;
  if(departingFog)scene.add(departingFog.group);
  const fogCover=runtimeState.expansion?.fogTiles?createFogIslandsCover(presentationWorld,runtimeState.expansion.fogTiles,cloudTexture(13)):undefined;
  if(fogCover)scene.add(fogCover.group);
  const worldLayer=staticWorldLayer(presentationWorld,materialOverrides,materialPreviewId,terrainTransitionWidthRef.current,JSON.parse(woodlandKey),forestOptions,terrainTransitions,new Set([...Object.keys(fogTiles??{}),...Object.keys(revealedFog)]));scene.add(worldLayer.group);if(terrainDiagnostic){const diagnostic=createTerrainDiagnostic(runtimeState.world,terrainDiagnostic,terrainContourInterval,terrainTransitions);scene.add(diagnostic.group);geometries.push(...diagnostic.geometries);materials.push(...diagnostic.materials);}if(oceanLabOpen)worldLayer.group.visible=false;const tileMeshes=worldLayer.tileMeshes;let syncOceanOutlines=()=>{};const syncBoundaries=()=>{for(const boundary of worldLayer.boundaries)boundary.visible=showBoundariesRef.current;syncOceanOutlines();};syncBoundariesRef.current=syncBoundaries;syncBoundaries();const syncTerrainTransition=()=>worldLayer.setTerrainTransitionWidth(terrainTransitionWidthRef.current);syncTerrainTransitionRef.current=syncTerrainTransition;syncTerrainTransition();
  const placementOptions={mountainPeakScale:mountainOptions?.peakScale,clayReliefScale:clayOptions?.reliefScale};
  const productionFeedback=createProductionFeedback(scene,runtimeState.world,(x,y,id)=>terrainSurfaceHeight(runtimeState.world,x,y,[id],runtimeState.structures,placementOptions));
  const merchantTrains=runtimeState.merchantTrains?createMerchantTrainPresentation(scene,(state,x,y)=>terrainSurfaceHeight(state.world,x,y,[],state.structures,placementOptions)):null;
  merchantTrains?.sync(runtimeState);
  const tradePresentation=runtimeState.tradersTrade?createTradePresentation(scene,(state,x,y)=>terrainSurfaceHeight(state.world,x,y,[],state.structures,placementOptions)):null;
  tradePresentation?.sync(runtimeState);
  const attackPresentation=runtimeState.barbarianAttack?createAttackPresentation(scene,(state,x,y)=>terrainSurfaceHeight(state.world,x,y,[],state.structures,placementOptions)):null;
  attackPresentation?.sync(runtimeState);

  const river=runtimeState.rivers?createRiverPresentation(runtimeState.world,runtimeState.rivers.courses,(x,y,id)=>terrainSurfaceHeight(runtimeState.world,x,y,[id],runtimeState.structures,placementOptions),baseOceanOptions?.shallowColor,riverStylePreview?'natural':'classic'):null;
  if(river){
   scene.add(river.group);geometries.push(...river.geometries);materials.push(...river.materials);
  }

  const goldFields=createGoldFields(runtimeState.world);scene.add(goldFields.group);
  const pirateLair=createPirateLair(runtimeState,placementOptions);if(pirateLair)scene.add(pirateLair.group);
  const oceanSettings=normalizeOcean(oceanOptions);
  const galleryWater=gallery&&!oceanLab&&Object.values(presentationWorld.tiles).some(tile=>tile.terrainId==='lake');
  let oceanSurface=(!gallery||oceanLab||galleryWater)?createOceanSurface(presentationWorld,oceanSettings,fogTiles):null;
  if(galleryWater&&oceanSurface)clipOceanToLakeTiles(oceanSurface,presentationWorld);
  const pierWater=oceanSurface?createPierWater(scene,runtimeState.world):null;
  pierWater?.sync(runtimeState.ports,concealedProductionTiles);
  if(oceanSurface)scene.add(oceanSurface.mesh,oceanSurface.seabed);
  let configuredWaveAmplitude=oceanSettings.waves.amplitude,configuredWaveCount=oceanSettings.waves.count,configuredWaveSpeed=oceanSettings.waves.speed,configuredWaveLength=oceanSettings.waves.wavelength;
  const paintoverKey=new THREE.Color('#ffe0a7'),paintoverSky=new THREE.Color('#c4e3f4'),paintoverGround=new THREE.Color('#616759');
  let weatherVisual:{cover:number;darkness:number;rain:number;wind:number}|undefined;
  updateOceanSettingsRef.current=options=>{
   const next=normalizeOcean(options),rebuild=next.quality!==oceanSettings.quality||next.reflection!==oceanSettings.reflection;
   configuredWaveAmplitude=next.waves.amplitude;configuredWaveCount=next.waves.count;configuredWaveSpeed=next.waves.speed;configuredWaveLength=next.waves.wavelength;Object.assign(oceanSettings.waves,next.waves);next.waves=oceanSettings.waves;Object.assign(oceanSettings,next);
   if(rebuild&&oceanSurface){
    scene.remove(oceanSurface.mesh,oceanSurface.seabed);oceanSurface.dispose();
    oceanSurface=createOceanSurface(presentationWorld,oceanSettings,fogTiles);if(galleryWater)clipOceanToLakeTiles(oceanSurface,presentationWorld);scene.add(oceanSurface.mesh,oceanSurface.seabed);
   }else oceanSurface?.applySettings(next);
  };
  const updateOcean=()=>{};
  const roamingBoats:{group:THREE.Group;water:THREE.Group;pilot:NavigationPilot;wakePoints:WakePoint[];wake:ReturnType<typeof createWakeRenderer>;sails:THREE.Object3D[];phase:number;pose?:import('./nautical/buoyancy').BuoyancyPose}[]=[],navigableWater={...buildNavigableWater(runtimeState.world)};
  navigableWater.docks=aquaticDockIndex(runtimeState.world,runtimeState.ports,concealedProductionTiles);
  const duckWater=fogTiles?{...buildNavigableWater(presentationWorld),docks:navigableWater.docks}:navigableWater;
  const shoreDucks=createShoreDucks(presentationWorld,duckWater,fogTiles,runtimeState.rivers?.courses,
   (x,y,id)=>terrainSurfaceHeight(runtimeState.world,x,y,[id],runtimeState.structures,placementOptions));scene.add(shoreDucks.mesh);
  const oceanWildlife=!gallery&&(!cinematicCamera||ambientOceanFish)&&oceanSurface?createOceanWildlife(scene,presentationWorld,navigableWater):null;
  const aquaticShoals=createAquaticShoals(scene,runtimeState.world,navigableWater,runtimeState.fishing,showIndicators&&showProductivity,new URLSearchParams(window.location.search).get('aquaticDebug')==='1',labelLayer,ambientOceanFish);
  aquaticShoals.setFog(fogTiles);oceanWildlife?.setFog(fogTiles);
  const fishPointerWorld=new THREE.Vector3();
  const portLanterns=createPortLanterns(),portCargo=createPortCargo(),portLampGroups:THREE.Group[]=[];
  const portShips=new Map<string,THREE.Group>(),portShipAnimations:{group:THREE.Group;from:THREE.Vector3;control:THREE.Vector3;to:THREE.Vector3;targetRotation:number;startedAt:number;duration:number;fades:{material:THREE.Material;opacity:number;transparent:boolean;depthWrite:boolean}[]}[]=[];
  const walkwayResources=(!gallery||oceanLab)&&portDockAssetReady&&cachedPortDockModel?createWalkwayResources():null;
  if((!gallery||oceanLab)&&portDockAssetReady&&cachedPortDockModel){
   for(const port of runtimeState.ports){
    const edge=runtimeState.world.connections[port.connectionId],a=edge&&runtimeState.world.nodes[edge.fromNodeId],b=edge&&runtimeState.world.nodes[edge.toNodeId],tile=edge&&runtimeState.world.tiles[edge.adjacentTileIds[0]];
    if(!a||!b||!tile)continue;
    const berth=portBerth(a,b,{x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},0);
    const anchor=new THREE.Group(),model=cachedPortDockModel.clone(true);
    model.rotation.x=Math.PI/2;model.scale.set(PORT_DOCK.widthScale,PORT_DOCK.heightScale,PORT_DOCK.length);
    anchor.name=`PortDock:${port.id}`;anchor.rotation.z=berth.dockRotation;
    anchor.position.set(berth.dock.x,berth.dock.y,PORT_DOCK.waterline);anchor.add(model,portCargo.create());const lamps=portLanterns.create();anchor.add(lamps);portLampGroups.push(lamps);if(walkwayResources)anchor.add(createDockExtension(walkwayResources));scene.add(anchor);
   }
  }
  const portWalkways=new Map<string,THREE.Group>();
  const walkwayGroundRay=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,0,-1));
  const walkwayGroundAt=(x:number,y:number)=>{
   walkwayGroundRay.ray.origin.set(x,y,100);
   const surfaces=[...tileMeshes];
   for(const name of ['TerrainTransition:CoastalBeach','TerrainTransition:CoastalLandBlend']){
    const surface=worldLayer.group.getObjectByName(name);if(surface)surfaces.push(surface);
   }
   return walkwayGroundRay.intersectObjects(surfaces,false)[0]?.point.z??sampleTerrainHeight(runtimeState.world,x,y);
  };
  const syncPortWalkways=(next:GameState,animate:boolean)=>{
   if(!walkwayResources)return;
   worldLayer.group.updateMatrixWorld(true);
   const required=new Set<string>();
   for(const port of next.ports){
    const edge=next.world.connections[port.connectionId],a=edge&&next.world.nodes[edge.fromNodeId],b=edge&&next.world.nodes[edge.toNodeId],tile=edge&&next.world.tiles[edge.adjacentTileIds[0]];
    if(!edge||!a||!b||!tile)continue;
    const berth=portBerth(a,b,{x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},0);
    for(const node of [a,b]){
     if(!next.structures[node.id])continue;
     const key=port.id+':'+node.id;required.add(key);
     if(portWalkways.has(key))continue;
     const walkway=createPortWalkway(next.world,node,berth,walkwayResources,walkwayGroundAt);
     walkway.name='PortWalkway:'+key;scene.add(walkway);portWalkways.set(key,walkway);
     if(animate)addLandingAnimation(walkway,0);
    }
   }
   for(const [key,walkway] of portWalkways)if(!required.has(key)){scene.remove(walkway);walkwayResources.release(walkway);portWalkways.delete(key);}
  };
  syncPortWalkways(runtimeState,false);
  const tradeVoyages=new Map<string,{group:THREE.Group;home:THREE.Vector3;edge:THREE.Vector3;control:THREE.Vector3;rotation:number;startedAt:number}>();
  portTradeRef.current=portId=>{
   const group=portShips.get(portId);if(!group||tradeVoyages.has(portId)||motionPreference.matches)return;
   const route=group.userData.tradeRoute as {edge:THREE.Vector3;control:THREE.Vector3}|undefined;if(!route)return;
   for(let i=portShipAnimations.length-1;i>=0;i--)if(portShipAnimations[i]!.group===group)portShipAnimations.splice(i,1);
   tradeVoyages.set(portId,{group,home:group.position.clone(),edge:route.edge,control:route.control,rotation:group.rotation.z,startedAt:performance.now()});
  };
  const syncPortShips=(next:GameState,animate:boolean)=>{
   if(gallery&&!oceanLab)return;
   for(const port of next.ports){
    const connection=next.world.connections[port.connectionId],a=connection&&next.world.nodes[connection.fromNodeId],b=connection&&next.world.nodes[connection.toNodeId],coastTile=connection&&next.world.tiles[connection.adjacentTileIds[0]];
    if(!connection||!a||!b||!coastTile)continue;
    const portSettlement=[connection.fromNodeId,connection.toNodeId].some(nodeId=>next.structures[nodeId]?.level>=1);
    if(!portSettlement)continue;
    if(!portShipAssetReady||!cachedPortShipModel){if(animate)pendingPortShipAnimationsRef.current.add(port.id);continue;}
    if(portShips.has(port.id))continue;
    const pendingArrival=pendingPortShipAnimationsRef.current.delete(port.id),animateArrival=animate||pendingArrival;
    const group=new THREE.Group(),ship=clonePortShipModel(),hull=ship.userData.hull as {length:number;width:number}|undefined;
    const center={x:1.5*coastTile.q,y:Math.sqrt(3)*(coastTile.r+coastTile.q/2)},width=hull?.width??CLASSIC_SAILBOAT.hullWidth;
    const reference=portBerth(a,b,center,width),sides=ship.userData.waterlineSides as {positive:number;negative:number}|undefined;
    const facing=-(Math.cos(reference.shipRotation)*reference.outward.x+Math.sin(reference.shipRotation)*reference.outward.y);
    const berth=portBerth(a,b,center,width,sides?(facing>=0?sides.positive:sides.negative):undefined);
    const tangentX=Math.cos(berth.shipRotation-Math.PI/2),tangentY=Math.sin(berth.shipRotation-Math.PI/2);
    const edgeX=berth.ship.x+berth.outward.x*.55-tangentX*.7,edgeY=berth.ship.y+berth.outward.y*.55-tangentY*.7,targetX=berth.ship.x,targetY=berth.ship.y;
    const fades:{material:THREE.Material;opacity:number;transparent:boolean;depthWrite:boolean}[]=[];
    group.userData.tradeRoute={edge:new THREE.Vector3(center.x+berth.outward.x*Math.sqrt(3)*1.5,center.y+berth.outward.y*Math.sqrt(3)*1.5,-.18),control:new THREE.Vector3(berth.ship.x+berth.outward.x*.45+tangentX*.25,berth.ship.y+berth.outward.y*.45+tangentY*.25,-.18)};
    group.name=`PortShip:${port.id}`;group.rotation.z=berth.shipRotation;group.add(ship);group.userData.hull=ship.userData.hull;
    group.traverse(object=>{if(!(object instanceof THREE.Mesh))return;object.renderOrder=4;const source=Array.isArray(object.material)?object.material:[object.material],clones=source.map(material=>{const clone=material.clone();fades.push({material:clone,opacity:material.opacity,transparent:material.transparent,depthWrite:material.depthWrite});clone.transparent=true;clone.depthWrite=false;clone.opacity=animateArrival?0:material.opacity;materials.push(clone);return clone;});object.material=Array.isArray(object.material)?clones:clones[0]!;});
    const cargo=portCargo.create(true);cargo.visible=!animateArrival;group.add(cargo);group.userData.cargo=cargo;
    const from=new THREE.Vector3(edgeX,edgeY,-.18),to=new THREE.Vector3(targetX,targetY,-.18);group.userData.tradeMaterials=fades;group.position.copy(animateArrival?from:to);scene.add(group);portShips.set(port.id,group);
    if(animateArrival&&!motionPreference.matches&&!animationPausedRef.current){for(const fade of fades)fade.material.opacity=0;const control=to.clone().add(new THREE.Vector3(-tangentX*.4,-tangentY*.4,0));portShipAnimations.push({group,from,control,to,targetRotation:berth.shipRotation,startedAt:performance.now(),duration:1650,fades});}
    else for(const fade of fades){fade.material.opacity=fade.opacity;fade.material.transparent=fade.transparent;fade.material.depthWrite=fade.depthWrite;}
   }
  };
  syncPortShips(runtimeState,false);

  if((!gallery||oceanLab)&&portShipAssetReady&&cachedPortShipModel){
   const random=seededRandom((runtimeState.world.seed^0x5a17b04d)>>>0);for(let boatIndex=0;boatIndex<(oceanLab?Math.max(0,Math.min(50,Math.round(oceanLabVessels))):2);boatIndex++){
    const direction=(boatIndex%2===0?1:-1) as 1|-1,route=createIslandCircuit(navigableWater,direction,boatIndex*2.39996),ports:NavigationObstacle[]=[...portShips.entries()].map(([id,ship])=>({x:ship.position.x,y:ship.position.y,radius:.5,id:`port:${id}`}));
    if(oceanLab&&oceanLabRoute!=='circuit'){
     const radius=route.radius+2+Math.floor(boatIndex/8)*.7;
     route.waypoints=Array.from({length:32},(_,i)=>{const a=direction*Math.PI*2*i/32+boatIndex*2.39996;return oceanLabRoute==='s-curve'?{x:Math.cos(a)*radius*1.5,y:Math.sin(a)*radius+Math.sin(a*3)*radius*.18}:{x:Math.cos(a)*radius*1.8,y:Math.sin(a)*radius*.55+Math.sin(a)*radius*.65};});
    }
    if(oceanLab&&boatIndex>=6){
     const scale=(route.radius+Math.floor(boatIndex/6)*1.15)/route.radius;
     for(const point of route.waypoints){point.x*=scale;point.y*=scale;}route.radius*=scale;
    }
    for(const other of roamingBoats)ports.push({x:other.pilot.motion.x,y:other.pilot.motion.y,radius:CLASSIC_SAILBOAT.collisionClearance*.5,id:other.group.name});
    const saved=navigationMemory.current?.world===runtimeState.world?navigationMemory.current.pilots[boatIndex]:undefined,pilot=saved??createNavigationPilot(navigableWater,route,0,.035,ports,CLASSIC_SAILBOAT);if(!pilot)continue;
    const group=new THREE.Group(),water=new THREE.Group(),shipModel=clonePortShipModel(),sails:THREE.Object3D[]=[];shipModel.traverse(object=>{if(/sail/i.test(object.name)&&!object.name.startsWith('HexLand_'))sails.push(object);});
    const wake=createWakeRenderer(CLASSIC_SAILBOAT,oceanSettings.waves);geometries.push(wake.geometry);materials.push(wake.material);
    group.name=`RoamingBoat:${boatIndex+1}`;group.position.set(pilot.motion.x,pilot.motion.y,-.08);group.rotation.z=pilot.motion.heading+Math.PI/2;water.add(shipModel);group.userData.hull=shipModel.userData.hull;group.add(water);group.traverse(object=>{if(object instanceof THREE.Mesh)object.renderOrder=4;});wake.mesh.layers.set(1);camera.layers.enable(1);scene.add(group,wake.mesh);roamingBoats.push({group,water,pilot,wakePoints:[],wake,sails,phase:random()*Math.PI*2});
   }
  }
  const navigationDebug=!gallery&&new URLSearchParams(window.location.search).get('nauticalDebug')==='1'?createNavigationDebug(navigableWater,roamingBoats.map(boat=>boat.pilot),CLASSIC_SAILBOAT):null;if(navigationDebug)scene.add(navigationDebug.group);
  const farmers:{group:THREE.Group;agent:ForwardMotionAgent;tileId:string;route:{x:number;y:number}[]|null;segment:number;progress:number;speed:number;hiddenUntil:number;random:()=>number;pauseRandom:()=>number;pauseUntil:number;nextPauseAt:number;sprintUntil:number;phase:number;slot:number;activity:number}[]=[],farmTiles=Object.values(runtimeState.world.tiles).filter(tile=>tile.terrainId==='farmland');
  const farmerBatch=createTownspersonInstances(scene,['#bd4e40','#4779b4','#d39b3e'],farmTiles.reduce((n,tile)=>n+resourcePipsForTile(tile),0));
  const farmerRandom=seededRandom((runtimeState.world.seed^0x2c1b3c6d)>>>0);let farmerIndex=0;
  for(const tile of farmTiles){
   const centerX=1.5*tile.q,centerY=Math.sqrt(3)*(tile.r+tile.q/2);
   for(let personIndex=0;personIndex<resourcePipsForTile(tile);personIndex++){
    const index=farmerIndex++,angle=farmerRandom()*Math.PI*2,radius=.25+farmerRandom()*.35,x=centerX+Math.cos(angle)*radius,y=centerY+Math.sin(angle)*radius,agentSeed=((runtimeState.world.seed^0x7f4a7c15)^Math.imul(index+1,0x9e3779b1))>>>0,speed=.09+farmerRandom()*.025,pauseRandom=seededRandom(agentSeed^0x68bc21eb),agent=createForwardMotionAgent(x,y,farmerRandom()*Math.PI*2,speed,agentSeed,{turnRate:.14375,turnInterval:[5,9],initialTurnDelay:1.8+farmerRandom()*3,wanderRadius:.24}),group=farmerBatch.create(personIndex%3);
    group.name=`WanderingFarmer:${tile.id}:${personIndex+1}`;group.position.set(x,y,sampleTerrainHeight(runtimeState.world,x,y)+.015);farmers.push({group,agent,tileId:tile.id,route:null,segment:0,progress:0,speed:.18,hiddenUntil:0,random:seededRandom((runtimeState.world.seed^Math.imul(index+1,0x85ebca6b))>>>0),pauseRandom,pauseUntil:0,nextPauseAt:1.5+pauseRandom()*2,sprintUntil:0,phase:farmerRandom()*Math.PI*2,slot:personIndex,activity:1});
   }
  }
  const syncFarmerRoutes=(next:GameState)=>{const route=findVillageRoadPath(next);for(const [index,farmer] of farmers.entries()){const nextRoute=route&&index<2?(index===0?route:route.slice().reverse()).map(point=>({...point})):null,signature=(points:{x:number;y:number}[]|null)=>JSON.stringify(points);if(signature(nextRoute)===signature(farmer.route))continue;farmer.route=nextRoute;farmer.segment=0;farmer.progress=0;farmer.hiddenUntil=0;if(nextRoute?.length){const start=index===0?nextRoute[0]!:nextRoute[nextRoute.length-1]!;farmer.group.position.set(start.x,start.y,sampleTerrainHeight(runtimeState.world,start.x,start.y)+.035);farmer.group.visible=true;}}};syncFarmerRoutes(runtimeState);
  const banditActor=showRobber?createBanditActor('robber','sack-full'):null, campAnchor=new THREE.Group();
  let robberReactionUntil=0;
  const banditCargo=showRobber?createBanditCargo(scene):null,knightArrival=showRobber?createKnightArrival(scene):null;
  let knightTravelUntil=0,knightTravelPlaying=false,knightTravelCount=0;
  let hideout:ReturnType<typeof createHideoutPresenter>|null=null,robberGroup:THREE.Group|null=null,robberTile=runtimeState.world.tiles[runtimeState.robberTileId];
  const townTile=banditTownTile(runtimeState.world);
  if(showRobber&&townTile){
   const townCenter={x:1.5*townTile.q,y:Math.sqrt(3)*(townTile.r+townTile.q/2)};
   campAnchor.position.set(townCenter.x,townCenter.y,terrainSurfaceHeight(runtimeState.world,townCenter.x,townCenter.y,[townTile.id],runtimeState.structures,placementOptions)+.04);
   campAnchor.name='PermanentBanditTown';
   hideout=createHideoutPresenter();campAnchor.add(hideout.group);hideout.set(hideoutForTile(townTile));scene.add(campAnchor);
  }
  if(showRobber&&banditActor){
   robberGroup=banditActor.group;robberGroup.visible=!!robberTile;scene.add(robberGroup);
  }
  if(showRobber&&robberTile&&banditActor){
   robberGroup=banditActor.group;
   const site=chooseBanditBossSite(runtimeState.world,robberTile,Object.values(runtimeState.structures),Object.values(runtimeState.roads));
   const toX=site.x,toY=site.y,toZ=terrainSurfaceHeight(runtimeState.world,toX,toY,[robberTile.id],runtimeState.structures,placementOptions)+.04;
   const previous=previousRobberRef.current,now=performance.now();
   if(previous?.world===runtimeState.world&&previous.tileId!==robberTile.id){
    const fromTile=runtimeState.world.tiles[previous.tileId],fromX=fromTile?1.5*fromTile.q:toX,fromY=fromTile?Math.sqrt(3)*(fromTile.r+fromTile.q/2):toY;
    const fromZ=fromTile?terrainSurfaceHeight(runtimeState.world,fromX,fromY,[fromTile.id],runtimeState.structures,placementOptions)+.04:toZ;
    robberTransitionRef.current={world:runtimeState.world,fromX,fromY,fromZ,toX,toY,toZ,startedAt:now,duration:820};
   }
   const transition=robberTransitionRef.current,stillMoving=!!transition&&transition.world===runtimeState.world&&transition.toX===toX&&transition.toY===toY;
   const elapsed=stillMoving?now-transition.startedAt:0,progress=stillMoving?Math.min(1,elapsed/transition.duration):1,eased=1-Math.pow(1-progress,3);
   robberGroup.position.set(stillMoving?transition.fromX+(toX-transition.fromX)*eased:toX,stillMoving?transition.fromY+(toY-transition.fromY)*eased:toY,stillMoving?transition.fromZ+(toZ-transition.fromZ)*eased:toZ);
   robberGroup.name='MovableBanditBoss';scene.add(robberGroup);
   if(stillMoving&&!motionPreference.matches&&!animationPausedRef.current&&progress<1)
    robberAnimations.push({object:robberGroup,fromX:transition.fromX,fromY:transition.fromY,fromZ:transition.fromZ,toX,toY,toZ,startedAt:now,duration:Math.max(16,transition.duration-elapsed)});
   else{robberGroup.position.set(toX,toY,toZ);if(stillMoving)robberTransitionRef.current=null;}
   previousRobberRef.current={world:runtimeState.world,tileId:robberTile.id};
  }
  const worldHintLayer=new WorldHintPulseLayer(scene);
  const hintDirectionHost=document.createElement('div');
  hintDirectionHost.className='world-hint-direction-layer';
  hintDirectionHost.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:3';
  root.appendChild(hintDirectionHost);
  const hintDirections=new WorldHintDirectionLayer(hintDirectionHost);
  const resolveWorldHintAnchor=(anchor:WorldHintAnchor):THREE.Vector3|null=>{
   if(anchor.type==='position')return new THREE.Vector3(anchor.x,anchor.y,(anchor.z??0)+.04);
   if(anchor.type==='robber')return robberGroup?robberGroup.position.clone().add(new THREE.Vector3(0,0,.045)):null;
   if(anchor.type==='port'){const ship=portShips.get(anchor.portId);return ship?ship.position.clone().add(new THREE.Vector3(0,0,.012)):null;}
   if(anchor.type==='tile'){const tile=runtimeState.world.tiles[anchor.tileId];if(!tile)return null;const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2);return new THREE.Vector3(x,y,terrainSurfaceHeight(runtimeState.world,x,y,[tile.id],runtimeState.structures,placementOptions)+.04);}
   if(anchor.type==='node'||anchor.type==='structure'){const node=runtimeState.world.nodes[anchor.nodeId],structure=runtimeState.structures[anchor.nodeId];if(!node||anchor.type==='structure'&&!structure)return null;return new THREE.Vector3(node.x,node.y,buildingBaseHeight(runtimeState.world,node.id,runtimeState.structures,placementOptions,structure?.level??1)+.04);}
   if(anchor.type==='connection'){const connection=runtimeState.world.connections[anchor.connectionId];if(!connection)return null;const from=runtimeState.world.nodes[connection.fromNodeId],to=runtimeState.world.nodes[connection.toNodeId];return new THREE.Vector3((from.x+to.x)/2,(from.y+to.y)/2,roadSurfaceHeight(runtimeState.world,connection.id,.5,runtimeState.structures,placementOptions)+.04);}return null;
  };
  const syncWorldHintPulses=()=>worldHintLayer.sync(showIndicators?hintPulsesRef.current:[],resolveWorldHintAnchor);syncHintPulsesRef.current=syncWorldHintPulses;syncWorldHintPulses();
  const visibleRoads=showInfrastructure?runtimeState.roads:{},visibleStructures=showInfrastructure?runtimeState.structures:{};
  const terrainKey=(terrain:string,options:unknown)=>JSON.stringify({options,materialOverridesKey,materialPreviewId,wireframe,roads:Object.values(visibleRoads).filter(road=>{const edge=runtimeState.world.connections[road.connectionId];return edge&&[edge.fromNodeId,edge.toNodeId].some(nodeId=>runtimeState.world.nodes[nodeId]?.adjacentTileIds.some(tileId=>runtimeState.world.tiles[tileId]?.terrainId===terrain));}).map(road=>road.connectionId),structures:Object.values(visibleStructures).filter(structure=>runtimeState.world.nodes[structure.nodeId]?.adjacentTileIds.some(tileId=>runtimeState.world.tiles[tileId]?.terrainId===terrain)).map(structure=>[structure.nodeId,structure.level])});
  const forestRenderOptions={terrainTransitions,paintover,detailFocus:forestOptions?.detailFocus,treeCraft:forestOptions?.treeCraft,plainMaterials:forestOptions?.plainMaterials,diagnosticMode,treeFocus,treeFocusAge,treeFocusSpecies,woodland:JSON.parse(woodlandKey),diagnostics:woodlandDiagnostics,density,detailDensity,variant,species:forestSpecies,treeModelStyle,treeModelPreview,variantByTile:forestOptions?.variantByTile,showProductivity,showBoundaries,showInfrastructure,sunDirection,cameraTilt,cameraRotation,zoom:cameraZoom,gallery};
  const desertDust=createDesertDust(presentationWorld,new Set(Object.keys(runtimeState.expansion?.fogTiles??{})));scene.add(desertDust.mesh);
  const fireflies=createFireflies(runtimeState.world,new Set(Object.keys(runtimeState.expansion?.fogTiles??{})));scene.add(fireflies.points);
  const butterflies=createButterflies(runtimeState.world,new Set(Object.keys(runtimeState.expansion?.fogTiles??{})));scene.add(butterflies.mesh);
  const meadowWildlife=createMeadowWildlife(runtimeState.world,new Set(Object.keys(runtimeState.expansion?.fogTiles??{})));scene.add(meadowWildlife.mesh);
  const woodlandBirds=createWoodlandBirds(runtimeState.world,new Set(Object.keys(runtimeState.expansion?.fogTiles??{})));scene.add(woodlandBirds.mesh);
  const settlementWildlife=createSettlementWildlife(runtimeState.world,new Set(Object.keys(runtimeState.expansion?.fogTiles??{})),visibleStructures,visibleRoads);scene.add(settlementWildlife.group);
  const landscapeDetails=createLandscapeDetails(runtimeState.world,new Set(Object.keys(runtimeState.expansion?.fogTiles??{})),visibleStructures,visibleRoads);scene.add(landscapeDetails.group);
  const terrainInteraction=new TerrainInteraction();
  const groundDisturbance=createGroundDisturbance(scene,runtimeState.world,(x,y,id)=>terrainSurfaceHeight(runtimeState.world,x,y,[id],runtimeState.structures,placementOptions));
  const forestLayer=terrainLayer('forest',runtimeState.world,JSON.stringify({options:forestRenderOptions,materialOverridesKey,materialPreviewId,wireframe}),materialOverrides,materialPreviewId,runtime=>createForestLayer(runtimeState.world,visibleRoads,visibleStructures,forestRenderOptions,runtime));scene.add(forestLayer.group);
  const mountainRenderOptions={...mountainOptions,paintover,showInfrastructure};
  const mountainLayer=terrainLayer('mountain',runtimeState.world,terrainKey('mountain',{...mountainRenderOptions,transitions:terrainTransitions}),materialOverrides,materialPreviewId,runtime=>createMountainLayer(runtimeState.world,visibleRoads,visibleStructures,mountainRenderOptions,runtime),terrainTransitions);scene.add(mountainLayer.group);
  const farmlandRenderOptions={...farmlandOptions,paintover,transitions:terrainTransitions,showInfrastructure,structures:visibleStructures};
  const farmlandLayer=terrainLayer('farmland',runtimeState.world,terrainKey('farmland',{...farmlandOptions,transitions:terrainTransitions,showInfrastructure}),materialOverrides,materialPreviewId,runtime=>createFarmlandLayer(runtimeState.world,visibleRoads,farmlandRenderOptions,runtime));scene.add(farmlandLayer.group);
  const clayRenderOptions={...clayOptions,paintover,showInfrastructure,structures:visibleStructures};
  const clayLayer=terrainLayer('clay',runtimeState.world,terrainKey('clay',{...clayOptions,transitions:terrainTransitions,showInfrastructure}),materialOverrides,materialPreviewId,runtime=>createClayLayer(runtimeState.world,visibleRoads,clayRenderOptions,runtime),terrainTransitions);scene.add(clayLayer.group);
  const pastureRenderOptions={...pastureOptions,showInfrastructure};
  const pastureLayer=terrainLayer('pasture',runtimeState.world,terrainKey('pasture',pastureRenderOptions),materialOverrides,materialPreviewId,runtime=>createPastureLayer(runtimeState.world,visibleRoads,visibleStructures,pastureRenderOptions,runtime));scene.add(pastureLayer.group);
  const roadMaterial=showInfrastructure?materialRuntime.standard('infrastructure.worn-dirt',{tint:'#ffffff',textureInfluence:.18},{color:'#ffffff',vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}):null;
  if(roadMaterial)materials.push(roadMaterial);
  const pirateModel=new THREE.Group();pirateModel.name='SeafarersPirate';scene.add(pirateModel);
  const syncPirate=(next:GameState)=>{
   const tile=next.expansion&&next.world.tiles[next.expansion.pirateTileId];
   pirateModel.visible=!!tile&&showInfrastructure;
   if(!tile)return;
   if(!pirateModel.children.length){const model=clonePortShipModel();model.scale.multiplyScalar(.75);pirateModel.add(model);
    void loadSeafarersAsset('pirate').then(asset=>{if(!pirateModel.children.includes(model))return;pirateModel.remove(model);asset.scale.multiplyScalar(.75);pirateModel.add(asset);}).catch(()=>{});
   }
   pirateModel.position.set(1.5*tile.q,Math.sqrt(3)*(tile.r+tile.q/2),-.12);
  };
  const routeShips=new Map<string,THREE.Group>();
  const wreckage=createWreckageLibrary(),waterDisturbances=createWaterDisturbances();
  const combustion=createCombustionEffects(),encounters=createEncounterPresentations();
  const sinkingShips=new Map<THREE.Group,{position:THREE.Vector3;rotation:THREE.Euler;side:number;debris:THREE.Group;pieces:THREE.Object3D[];encounterId:string;water:ReturnType<typeof waterDisturbances.spawn>;effect:ReturnType<typeof combustion.spawn>;wear:ReturnType<typeof createSailWear>}>();
  const regroupingShips=new Map<THREE.Group,{startedAt:number;position:THREE.Vector3;rotation:number;axis:THREE.Vector2}>();
  let routeEventSequence=Math.max(0,...runtimeState.events.map(event=>event.sequence));
  const shipTransfers=new Map<THREE.Group,{path:THREE.CatmullRomCurve3;startedAt:number;duration:number;startRotation:number;endRotation:number}>();
  const syncRouteShips=(next:GameState,previous:GameState=next)=>{
   const ships=showInfrastructure?next.expansion?.ships??{}:{};
   const attack=next.events.find(event=>event.sequence>routeEventSequence&&event.type==='FortressAttacked');
   const encounterRoute=new Set(attack?.playerId?navalRoute(previous,attack.playerId)??[]:[]);
   routeEventSequence=Math.max(routeEventSequence,...next.events.map(event=>event.sequence));
   const lastEvent=[...next.events].reverse().find(event=>event.type==='ShipMoved'&&event.targetId&&!routeShips.has(event.targetId)&&event.sourceConnectionId&&routeShips.has(event.sourceConnectionId)&&!ships[event.sourceConnectionId]),sourceId=lastEvent?.sourceConnectionId;
   const source=sourceId?routeShips.get(sourceId):undefined,sourceRotation=source?.rotation.z;
   const encounterId=attack?`fortress:${attack.sequence}`:undefined;
   if(attack&&encounterId)encounters.begin({id:encounterId,participantIds:[...encounterRoute],locationId:attack.targetId??'',startedAt:performance.now(),seed:attack.sequence});
   if(attack&&!motionPreference.matches&&!animationPausedRef.current){
    for(const [id,group] of routeShips){
     const edge=next.world.connections[id],a=edge&&next.world.nodes[edge.fromNodeId],b=edge&&next.world.nodes[edge.toNodeId];
     if(!ships[id]||!encounterRoute.has(id)||!a||!b||shipTransfers.has(group))continue;
     const axis=new THREE.Vector2(b.x-a.x,b.y-a.y).normalize();
     regroupingShips.set(group,{startedAt:performance.now(),position:group.position.clone(),rotation:group.rotation.z,axis});
    }
   }
   for(const [id,group] of routeShips)if(!ships[id]){
    regroupingShips.delete(group);
    shipTransfers.delete(group);routeShips.delete(id);
    if(encounterRoute.has(id)&&!motionPreference.matches&&!animationPausedRef.current&&id!==sourceId){
     const debris=new THREE.Group(),pieces=wreckage.createPieces(attack?.sequence??0);debris.add(...pieces);
     const effect=combustion.spawn(),water=waterDisturbances.spawn();scene.add(debris,effect.group,water.group);effect.group.position.copy(group.position);
     sinkingShips.set(group,{position:group.position.clone(),rotation:group.rotation.clone(),side:id.length%2?1:-1,debris,pieces,effect,water,encounterId:encounterId!,wear:createSailWear(group)});
    }else scene.remove(group);
   }
   for(const [id,ship] of Object.entries(ships)){
    const existing=routeShips.get(id);
    if(existing&&existing.userData.warship===!!ship.warship)continue;
    if(existing){scene.remove(existing);routeShips.delete(id);shipTransfers.delete(existing);regroupingShips.delete(existing);}
    const edge=next.world.connections[id],a=edge&&next.world.nodes[edge.fromNodeId],b=edge&&next.world.nodes[edge.toNodeId];if(!a||!b)continue;
    const group=new THREE.Group(),model=clonePortShipModel();model.scale.multiplyScalar(.72);group.add(model);
    group.userData.warship=!!ship.warship;group.name='ShipRoute:'+id;group.position.set((a.x+b.x)/2,(a.y+b.y)/2,-.16);group.rotation.z=Math.atan2(b.y-a.y,b.x-a.x)-Math.PI/2;
    scene.add(group);routeShips.set(id,group);
    void loadSeafarersAsset(ship.warship?'warship':'merchant').then(asset=>{
     if(routeShips.get(id)!==group||!group.children.includes(model))return;
     group.remove(model);asset.scale.multiplyScalar(.72);group.add(asset);
    }).catch(()=>{});
    if(sourceId&&source&&lastEvent?.targetId===id&&!motionPreference.matches){
     const path=shipTransferPath(next.world,sourceId,id);
     if(path){const endRotation=group.rotation.z;group.position.copy(path.getPointAt(0));group.rotation.z=sourceRotation??endRotation;
      shipTransfers.set(group,{path,startedAt:performance.now(),duration:Math.min(3500,Math.max(650,path.getLength()*420)),startRotation:sourceRotation??endRotation,endRotation});}
    }
   }
  };
  constructionPreviewRef.current=()=>economicActors.previewConstruction(runtimeState,performance.now()/1000);
  workerPreviewRef.current=()=>economicActors.previewWorkers(runtimeState,performance.now()/1000);
  const roadRegistry=new EntityRegistry<THREE.Object3D>(object=>scene.add(object),object=>scene.remove(object),object=>{object.traverse(child=>{if(!(child instanceof THREE.Mesh))return;child.geometry.dispose();const index=geometries.indexOf(child.geometry);if(index>=0)geometries.splice(index,1);if(object.name.startsWith('Bridge:'))for(const material of Array.isArray(child.material)?child.material:[child.material]){material.dispose();const mi=materials.indexOf(material);if(mi>=0)materials.splice(mi,1);}});});
  const roadNetworkHighlightGroup=new THREE.Group();roadNetworkHighlightGroup.name='SelectedRoadNetworkHighlight';scene.add(roadNetworkHighlightGroup);
  const syncRoadNetworkHighlight=(highlight:{connectionIds:readonly string[];color:string;kind?:'road'|'ship'}|null)=>{
   roadNetworkFlows.length=0;
   for(const child of [...roadNetworkHighlightGroup.children]){
    roadNetworkHighlightGroup.remove(child);
    if(!(child instanceof THREE.Mesh))continue;
    child.geometry.dispose();const geometryIndex=geometries.indexOf(child.geometry);if(geometryIndex>=0)geometries.splice(geometryIndex,1);
    const material=child.material as THREE.Material;material.dispose();const materialIndex=materials.indexOf(material);if(materialIndex>=0)materials.splice(materialIndex,1);
   }
   if(!highlight||!showInfrastructure)return;
   const ids=highlight.connectionIds.filter(id=>(highlight.kind==='ship'?runtimeState.expansion?.ships[id]:runtimeState.roads[id])&&runtimeState.world.connections[id]),rootConnection=runtimeState.world.connections[ids[0]!];
   if(!rootConnection)return;
   const degree=new Map<string,number>();for(const id of ids){const edge=runtimeState.world.connections[id]!;degree.set(edge.fromNodeId,(degree.get(edge.fromNodeId)??0)+1);degree.set(edge.toNodeId,(degree.get(edge.toNodeId)??0)+1);}
   const startNode=[...degree.entries()].filter(([,count])=>count===1).map(([nodeId])=>nodeId).sort()[0]??rootConnection.fromNodeId;
   const ordered:{connectionId:string;fromNodeId:string;toNodeId:string}[]=[],visited=new Set<string>(),queue=[startNode];
   while(queue.length){const fromNodeId=queue.shift()!;for(const connectionId of ids){if(visited.has(connectionId))continue;const edge=runtimeState.world.connections[connectionId];if(edge.fromNodeId!==fromNodeId&&edge.toNodeId!==fromNodeId)continue;const toNodeId=edge.fromNodeId===fromNodeId?edge.toNodeId:edge.fromNodeId;visited.add(connectionId);ordered.push({connectionId,fromNodeId,toNodeId});queue.push(toNodeId);}}
   for(const connectionId of ids)if(!visited.has(connectionId)){const edge=runtimeState.world.connections[connectionId]!;ordered.push({connectionId,fromNodeId:edge.fromNodeId,toNodeId:edge.toNodeId});}
   const coreColor=new THREE.Color(highlight.color),outlineColor=coreColor.clone().multiplyScalar(.28);
   for(const [roadIndex,road] of ordered.entries()){
    const from=runtimeState.world.nodes[road.fromNodeId],to=runtimeState.world.nodes[road.toNodeId];if(!from||!to)continue;
    const dots:{outline:THREE.Mesh;core:THREE.Mesh}[]=[];
    for(let index=0;index<5;index++){
     const outlineGeometry=new THREE.CircleGeometry(.057,12),coreGeometry=new THREE.CircleGeometry(.034,12),outlineMaterial=new THREE.MeshBasicMaterial({color:outlineColor,transparent:true,opacity:.34,depthTest:false,depthWrite:false,toneMapped:false}),coreMaterial=new THREE.MeshBasicMaterial({color:coreColor,transparent:true,opacity:.66,depthTest:false,depthWrite:false,toneMapped:false}),outline=new THREE.Mesh(outlineGeometry,outlineMaterial),core=new THREE.Mesh(coreGeometry,coreMaterial);
     outline.name=`RoadNetworkOutline:${road.connectionId}:${index}`;core.name=`RoadNetworkCore:${road.connectionId}:${index}`;outline.renderOrder=3;core.renderOrder=3;roadNetworkHighlightGroup.add(outline,core);geometries.push(outlineGeometry,coreGeometry);materials.push(outlineMaterial,coreMaterial);dots.push({outline,core});
    }
    roadNetworkFlows.push({connectionId:road.connectionId,from:new THREE.Vector2(from.x,from.y),to:new THREE.Vector2(to.x,to.y),dots,phase:roadIndex*.13%1,kind:highlight.kind});
   }
  };
  syncRoadNetworkHighlightRef.current=syncRoadNetworkHighlight;syncRoadNetworkHighlight(roadNetworkHighlightRef.current);
  const contactShadows=buildingContactStudy?createContactShadowResources('#30291e',.42,'foundation'):createContactShadowResources(),buildingFootprints=new Map<number,THREE.Box3>();geometries.push(contactShadows.geometry);materials.push(contactShadows.material);
  let reducedBuildings=reducedAssetDetail(camera.zoom,false);
  const buildingWindows=createBuildingWindows(),windowMeshes=new Set<THREE.Mesh>();
  const cityTransitions=createCityUpgradeTransitions();
  const settlementActivity=createSettlementActivity(scene);
  const settlementDetails=createSettlementDetails(scene);
  if(showInfrastructure)settlementDetails.sync(runtimeState);
  const cityPreviewModels=new WeakMap<THREE.Group,{model:THREE.Group;materials:THREE.Material[];color:string}>();
  const roofRunoff=createRoofRunoff(scene),roofSurface=createRoofSurface(),joinery=createBuildingJoinery();
  const joineryMeshes=new Set<THREE.Mesh>();let showJoinery=camera.zoom>2.1;
  const buildingRegistry=new EntityRegistry<THREE.Group>(object=>scene.add(object),object=>scene.remove(object),object=>{
   const owned=new Set<THREE.Material>();
   object.traverse(child=>{
    if(!(child instanceof THREE.Mesh))return;
    if(child.userData.sharedBuildingWindows){windowMeshes.delete(child);return;}
    if(child.userData.sharedBuildingJoinery){joineryMeshes.delete(child);return;}
    if(child.userData.sharedContactShadow)return;
    if(child.userData.ownedFoundation){child.geometry.dispose();const index=geometries.indexOf(child.geometry);if(index>=0)geometries.splice(index,1);}
    for(const item of Array.isArray(child.material)?child.material:[child.material])owned.add(item);
   });
   for(const item of owned){item.dispose();const index=materials.indexOf(item);if(index>=0)materials.splice(index,1);}
  });
  let animateEntityCreation=false;const createRoadObject=(road:GameState['roads'][string])=>{
   if(road.bridge){
    const bridge=createBridgePresentation(runtimeState.world,road.connectionId,t=>roadSurfaceHeight(runtimeState.world,road.connectionId,t,runtimeState.structures,placementOptions),runtimeState.players.find(p=>p.id===road.ownerId)?.color??'#a79678',portDockAssetReady?cachedPortDockModel:null);
    geometries.push(...bridge.geometries);materials.push(...bridge.materials);bridge.group.name='Bridge:'+road.connectionId;return bridge.group;
   }
   const geometry=createRoadGeometry(runtimeState.world,{[road.connectionId]:road},runtimeState.players,ROAD_ART.width,runtimeState.structures,placementOptions,runtimeState.roads,showRoadPlayerColors,roadProfile,showRoadOutlines,roadJunctionPreview,riverStylePreview?'natural':'classic',riverStylePreview?runtimeState.rivers?.courses:undefined);if(!geometry) return new THREE.Mesh(new THREE.BufferGeometry(),roadMaterial!);geometries.push(geometry);const object=new THREE.Mesh(geometry,roadMaterial!);object.castShadow=false;object.receiveShadow=false;object.renderOrder=2;object.name=`Road:${road.connectionId}`;if(animateEntityCreation)addLandingAnimation(object,0);return object;};

  const createBuildingObject=(structure:GameState['structures'][string])=>{const node=runtimeState.world.nodes[structure.nodeId],placement=new THREE.Group();if(!node)return placement;const color=runtimeState.players.find(player=>player.id===structure.ownerId)?.color??'#376db6',owned:THREE.Material[]=[],standalone=gallery&&(['windmill','brewery','furnace'] as const).find(component=>component===cityModelPreview),harborRotation=expeditionHarborsRef.current?.[node.id],isHarbor=harborRotation!==undefined&&!!cachedExpeditionHarbor,model=isHarbor?cloneExpeditionHarbor(color,owned):structure.cityRuins&&cachedCityModel?layPillagedCityOnSide(cloneCityModel(color,1,owned)):structure.level===1?cloneVillageModel(color,1,owned):standalone&&cachedCityComponents[standalone]?cloneStandaloneCityComponent(standalone,color,1,owned):cloneCityModel(color,1,owned,standalone&&cityModelPreview!=='windmill'?'city':cityModelPreview),baseZ=buildingBaseHeight(runtimeState.world,node.id,runtimeState.structures,placementOptions,structure.level);placement.name=`${structure.cityRuins?'PillagedCity':structure.level===1?'KayKitVillage':'HexLandCity'}:${structure.nodeId}`;placement.position.set(node.x,node.y,baseZ);placement.rotation.z=isHarbor?harborRotation!:buildingVisualRotation(runtimeState.world.seed,node.id);placement.scale.setScalar(.75);placement.userData.buildingNodeId=structure.nodeId;let footprint=isHarbor||structure.cityRuins?undefined:buildingFootprints.get(structure.level);if(!footprint){model.updateMatrixWorld(true);footprint=new THREE.Box3().setFromObject(model);if(!isHarbor&&!structure.cityRuins)buildingFootprints.set(structure.level,footprint);}const foundation=createBuildingFoundation(runtimeState.world,node.id,structure.level,baseZ,placement.rotation.z,placementOptions);if(foundation){geometries.push(foundation.geometry);placement.add(foundation);}placement.add(buildingContactShadow(contactShadows,footprint,buildingContactStudy));placement.add(model);roofSurface.apply(model);setAssetDetail(model,reducedBuildings);
   if(!isHarbor&&!structure.cityRuins&&(structure.level===1||!standalone)){const windows=buildingWindows.create(structure.level);placement.add(windows);windowMeshes.add(windows);const trim=joinery.create(structure.level,showJoinery);placement.add(trim);joineryMeshes.add(trim);}
   materials.push(...owned);
   if(structure.level===2&&!isHarbor)cityPreviewModels.set(placement,{model,materials:owned,color});
   const previousName=buildingRegistry.get(node.id)?.name??'';
   const upgrading=animateEntityCreation&&structure.level===2&&(previousName.startsWith('KayKitVillage:')||previousName.startsWith('PillagedCity:'))&&!motionPreference.matches&&!animationPausedRef.current&&!!cachedVillageModel;
   if(upgrading){
    const previous=new THREE.Group(),previousMaterials:THREE.Material[]=[];
    previous.add(previousName.startsWith('PillagedCity:')?layPillagedCityOnSide(cloneCityModel(color,1,previousMaterials)):cloneVillageModel(color,1,previousMaterials));
    cityTransitions.begin(placement,previous,model,previousMaterials,owned,performance.now());
   }else if(animateEntityCreation)addLandingAnimation(placement,baseZ,true);
   if(structure.level===1&&!structure.cityRuins)addSmokeEmitters(model,node.id,VILLAGE_CHIMNEY_POSITIONS);else if(!structure.cityRuins&&cityModelPreview==='city'&&!isHarbor)addSmokeEmitters(model,node.id,CITY_CHIMNEY_POSITIONS);if(!isHarbor&&structure.level===2&&(cityModelPreview==='city'||cityModelPreview==='windmill')){const player=createWindmillPlayer(model,cityModelPreview==='windmill');if(player)windmillPlayers.push(player);}return placement;};
  const reconcileInfrastructure=(next:GameState)=>{
   const roads=showInfrastructure?Object.values(next.roads):[],structures=showInfrastructure?Object.values(next.structures).filter(structure=>structure.level===1?useKayKitVillage&&!!cachedVillageModel:useKayKitCity&&!!cachedCityModel):[];
   const topologySignature=(road:GameState['roads'][string])=>{const edge=next.world.connections[road.connectionId];if(!edge)return road.ownerId;const at=(nodeId:string)=>Object.values(next.roads).filter(candidate=>{if(candidate.ownerId!==road.ownerId)return false;const connection=next.world.connections[candidate.connectionId];return connection?.fromNodeId===nodeId||connection?.toNodeId===nodeId;}).map(candidate=>candidate.connectionId).sort().join(',');return`${road.ownerId}:${at(edge.fromNodeId)}|${at(edge.toNodeId)}`;};
   roadRegistry.reconcile(roads,road=>road.connectionId,topologySignature,createRoadObject);
   buildingRegistry.reconcile(structures,structure=>structure.nodeId,structure=>`${structure.ownerId}:${structure.level}:${!!structure.cityRuins}:${cachedExpeditionHarbor?expeditionHarborsRef.current?.[structure.nodeId]??"":" "}`,createBuildingObject);
   roofRunoff.sync(structures.filter(s=>!s.cityRuins&&expeditionHarborsRef.current?.[s.nodeId]===undefined).flatMap(s=>{
    const object=buildingRegistry.get(s.nodeId);
    return object?[{object,level:s.level}]:[];
   }));
  };
  // Expedition vessels are independent entities. Their presentation interpolates
  // between authoritative route positions and never modifies game state.
  const expeditionVessels=new Map<string,{group:THREE.Group;target:THREE.Vector3;heading:number}>();
  const expeditionVesselLayer=new THREE.Group();scene.add(expeditionVesselLayer);
  let vesselParts:{geometry:THREE.BufferGeometry;material:THREE.Material|THREE.Material[];matrix:THREE.Matrix4}[]=[];
  let vesselInstances:THREE.InstancedMesh[]=[],vesselCapacity=0;
  const vesselMatrix=new THREE.Matrix4();
  const ensureVesselInstances=(count:number)=>{
   if(!cachedPortShipModel||count===0||count<=vesselCapacity)return;
   if(!vesselParts.length){
    const template=clonePortShipModel();template.updateMatrixWorld(true);
    template.traverseVisible(object=>{
     if(object instanceof THREE.Mesh)vesselParts.push({geometry:object.geometry,material:object.material,matrix:object.matrixWorld.clone()});
    });
   }
   for(const mesh of vesselInstances){removeVesselInstance(mesh);}
   vesselCapacity=Math.max(1,2**Math.ceil(Math.log2(count)));
   vesselInstances=vesselParts.map(part=>{
    const mesh=new THREE.InstancedMesh(part.geometry,part.material,vesselCapacity);
    mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    expeditionVesselLayer.add(mesh);return mesh;
   });
  };
  function removeVesselInstance(mesh:THREE.InstancedMesh){expeditionVesselLayer.remove(mesh);mesh.dispose();}
  syncExpeditionShipsRef.current=()=>{
   const ships=expeditionShipsRef.current??[],ids=new Set(ships.map(s=>s.id));
   for(const [id,item] of expeditionVessels)if(!ids.has(id)){expeditionVessels.delete(id);}
   if(!cachedPortShipModel)return;
   const occupancy=new Map<string,number>();
   for(const ship of ships){
    const route=runtimeState.world.connections[ship.routeId];if(!route)continue;
    const a=runtimeState.world.nodes[route.fromNodeId],b=runtimeState.world.nodes[route.toNodeId];if(!a||!b)continue;
    const count=occupancy.get(ship.routeId)??0;occupancy.set(ship.routeId,count+1);
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,offset=count*.23-.11;
    const target=new THREE.Vector3((a.x+b.x)/2-dy/len*offset,(a.y+b.y)/2+dx/len*offset,-.10);
    let item=expeditionVessels.get(ship.id);
    if(!item){
     const group=new THREE.Group();group.position.copy(target);
     const heading=Math.atan2(dy,dx)+Math.PI/2;group.rotation.z=heading;
     item={group,target,heading};expeditionVessels.set(ship.id,item);
    }else if(item.target.distanceToSquared(target)>.00001){
     const vx=target.x-item.group.position.x,vy=target.y-item.group.position.y;
     item.heading=Math.atan2(vy,vx)+Math.PI/2;item.target.copy(target);
    }
   }
   ensureVesselInstances(expeditionVessels.size);
   for(const mesh of vesselInstances)mesh.count=expeditionVessels.size;
  };
  syncExpeditionShipsRef.current();
  let missionSceneActive=true;
  const missionLayer=new THREE.Group();scene.add(missionLayer);
  const missionObjects=new Map<string,{group:THREE.Group;kind:ExpeditionMissionVisual['kind'];phase:number}>();
  const pendingMissionModels=new Set<ExpeditionMissionVisual['kind']>();
  syncExpeditionMissionsRef.current=()=>{
   const missions=expeditionMissionsRef.current??[],wanted=new Map(missions.map(m=>[m.tileId,m.kind]));
   aquaticShoals.syncMissions(missions.filter(m=>m.kind==='fish').map(m=>m.tileId));
   for(const [id,item] of missionObjects)if(wanted.get(id)!==item.kind){missionLayer.remove(item.group);missionObjects.delete(id);}
   for(const mission of missions){
    if(mission.kind==='fish')continue;
    if(missionObjects.has(mission.tileId))continue;
    const tile=runtimeState.world.tiles[mission.tileId];if(!tile)continue;
    if(pendingMissionModels.has(mission.kind))continue;
    pendingMissionModels.add(mission.kind);
    void loadExpeditionMission(mission.kind).then(model=>{
     if(!missionSceneActive)return;
     pendingMissionModels.delete(mission.kind);
     for(const current of expeditionMissionsRef.current??[]){
      if(current.kind!==mission.kind||missionObjects.has(current.tileId))continue;
      const t=runtimeState.world.tiles[current.tileId];if(!t)continue;
      const x=1.5*t.q,y=Math.sqrt(3)*(t.r+t.q/2),group=new THREE.Group();
      const z=current.kind==='fish'?-.07:terrainSurfaceHeight(runtimeState.world,x,y,[t.id],runtimeState.structures,placementOptions)+.015;
      group.position.set(x,y,z);group.add(model.clone(true));missionLayer.add(group);
      missionObjects.set(current.tileId,{group,kind:current.kind,phase:t.q*.9+t.r*.7});
     }
    }).catch(()=>{pendingMissionModels.delete(mission.kind);});
   }
  };
  syncExpeditionMissionsRef.current();
  const navalLandmarks=createNavalLandmarks();scene.add(navalLandmarks.group);
  const neutralVillages=createNeutralVillages();scene.add(neutralVillages.group);
  const wonderLandmarks=createWonderLandmarks();scene.add(wonderLandmarks.group);
  const syncWonders=(next:GameState)=>{
   const height=(id:string)=>buildingBaseHeight(next.world,id,next.structures,placementOptions,1);
   wonderLandmarks.sync(next,id=>buildingRegistry.get(id),height,showInfrastructure);
   neutralVillages.sync(next,height,showInfrastructure);navalLandmarks.sync(next,height,showInfrastructure);
  };
  reconcileInfrastructure(runtimeState);citiesPresentation.sync(runtimeState);syncWonders(runtimeState);syncRouteShips(runtimeState);syncPirate(runtimeState);animateEntityCreation=true;
  cityUpgradePreviewRef.current=()=>{
   const city=Object.values(runtimeState.structures).find(structure=>structure.level===2);
   const placement=city&&buildingRegistry.get(city.nodeId),data=placement&&cityPreviewModels.get(placement);
   if(!placement||!data)return;
   const previous=new THREE.Group(),previousMaterials:THREE.Material[]=[];
   previous.add(cloneVillageModel(data.color,1,previousMaterials));
   cityTransitions.begin(placement,previous,data.model,previousMaterials,data.materials,performance.now());
  };
  let smokeMesh:THREE.InstancedMesh|undefined;const smokePuffs:ChimneySmokePuff[]=[];
  let smokeResources:{geometry:THREE.PlaneGeometry;material:THREE.MeshBasicMaterial}|undefined;
  const syncSmoke=()=>{
   smokePuffs.length=0;
   if(smokeEmitters.length){
    scene.updateMatrixWorld(true);
    for(const emitter of smokeEmitters){
     const position=emitter.parent.localToWorld(emitter.localPosition.clone());
     for(let parent:THREE.Object3D|null=emitter.parent;parent;parent=parent.parent){
      const landing=landingAnimations.find(item=>item.object===parent);
      if(landing){position.z-=parent.position.z-landing.targetZ;break;}
     }
     smokePuffs.push({position,phase:emitter.phase});
    }
   }
   if(smokePuffs.length&&(!smokeMesh||smokeMesh.instanceMatrix.count<smokePuffs.length)){
    if(!smokeResources){
     const texture=createSmokeTexture(),geometry=new THREE.PlaneGeometry(1,1),material=new THREE.MeshBasicMaterial({color:'#dfe4df',map:texture,transparent:true,opacity:.46,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
     textures.push(texture);geometries.push(geometry);materials.push(material);smokeResources={geometry,material};
    }
    smokeMesh?.removeFromParent();smokeMesh?.dispose();
    smokeMesh=new THREE.InstancedMesh(smokeResources.geometry,smokeResources.material,Math.max(16,2**Math.ceil(Math.log2(smokePuffs.length))));
    smokeMesh.name='RendererOnly:ChimneySmoke';smokeMesh.frustumCulled=false;smokeMesh.renderOrder=4;scene.add(smokeMesh);
   }
   if(smokeMesh){smokeMesh.count=smokePuffs.length;updateChimneySmoke(smokeMesh,smokePuffs,camera,performance.now()/1000);}
  };
  syncSmoke();
  let activePlayerId=runtimeState.players[runtimeState.activePlayerIndex]?.id,legalConnections=new Set<string>(),legalSettlementNodes=new Set<string>(),legalUpgradeNodes=new Set<string>(),legalNodes=new Set<string>();const recomputeLegality=()=>{activePlayerId=runtimeState.players[runtimeState.activePlayerIndex]?.id;legalConnections=new Set(Object.values(runtimeState.world.connections).filter(connection=>activePlayerId&&(runtimeMode==='moveShip'&&movingShipRef.current?commandRejectionReason(runtimeState,{type:'moveShip',playerId:activePlayerId,fromConnectionId:movingShipRef.current,connectionId:connection.id}):(runtimeMode==='bridge'?commandRejectionReason(runtimeState,{type:'buildBridge',playerId:activePlayerId,connectionId:connection.id}):constructionSiteReason(runtimeState,{type:runtimeMode==='ship'?'buildShip':'buildRoad',playerId:activePlayerId,connectionId:connection.id})))===undefined).map(connection=>connection.id));legalSettlementNodes=new Set(Object.values(runtimeState.world.nodes).filter(node=>activePlayerId&&constructionSiteReason(runtimeState,{type:'buildSettlement',playerId:activePlayerId,nodeId:node.id})===undefined).map(node=>node.id));legalUpgradeNodes=new Set(Object.values(runtimeState.structures).filter(structure=>activePlayerId&&constructionSiteReason(runtimeState,{type:'upgrade',playerId:activePlayerId,nodeId:structure.nodeId})===undefined).map(structure=>structure.nodeId));legalNodes=runtimeMode==='upgrade'?legalUpgradeNodes:legalSettlementNodes;
   const override=placementTargetsRef.current;
   if(override){
    legalConnections=new Set(override.kind==='connection'?override.ids:[]);
    legalSettlementNodes=new Set(override.kind==='node'?override.ids:[]);
    legalNodes=runtimeMode==='upgrade'?legalUpgradeNodes:legalSettlementNodes;
   }
  };recomputeLegality();
  const previewMaterial=(color:string,dashed=false)=>{const material=dashed?new THREE.LineDashedMaterial({color,dashSize:.12,gapSize:.08,transparent:true,opacity:.9}):new THREE.MeshBasicMaterial({color,transparent:true,opacity:.65});materials.push(material);return material;};
  const clearPlacementTargets=()=>{roadHintFlows.length=0;for(const [key,object] of targetObjects){if(!key.startsWith('connection:')&&!key.startsWith('node:'))continue;scene.remove(object);object.traverse(child=>{if(!(child instanceof THREE.Mesh)&&!(child instanceof THREE.Line))return;child.geometry.dispose();const geometryIndex=geometries.indexOf(child.geometry);if(geometryIndex>=0)geometries.splice(geometryIndex,1);for(const material of Array.isArray(child.material)?child.material:[child.material]){material.dispose();const materialIndex=materials.indexOf(material);if(materialIndex>=0)materials.splice(materialIndex,1);}});targetObjects.delete(key);}};const rebuildPlacementTargets=()=>{clearPlacementTargets();if(!showIndicators||!placementOptionsVisibleRef.current)return;if((runtimeMode==='road'||runtimeMode==='bridge'||runtimeMode==='ship'||runtimeMode==='moveShip')){for(const [connectionIndex,connection] of Object.values(runtimeState.world.connections).filter(item=>legalConnections.has(item.id)).entries()){const a=runtimeState.world.nodes[connection.fromNodeId],b=runtimeState.world.nodes[connection.toNodeId];if(!a||!b)continue;const networkAt=(nodeId:string)=>{const structure=runtimeState.structures[nodeId];if(structure&&structure.ownerId!==activePlayerId&&RULESET.mechanics.opponentSettlementBlocksRoad)return false;if(structure?.ownerId===activePlayerId)return true;return Object.values(runtimeState.world.connections).some(adjacent=>adjacent.id!==connection.id&&(adjacent.fromNodeId===nodeId||adjacent.toNodeId===nodeId)&&runtimeState.roads[adjacent.id]?.ownerId===activePlayerId);},origin=networkAt(a.id)?a:networkAt(b.id)?b:a,destination=origin===a?b:a,target=new THREE.Group(),userData={kind:'connection',id:connection.id},outlineGeometry=new THREE.CircleGeometry(.057,12),coreGeometry=new THREE.CircleGeometry(.034,12),outlineMaterial=new THREE.MeshBasicMaterial({color:'#233a25',transparent:true,opacity:.34,depthTest:false,depthWrite:false}),coreMaterial=new THREE.MeshBasicMaterial({color:'#79f66e',transparent:true,opacity:.66,depthTest:false,depthWrite:false}),dots:{outline:THREE.Mesh;core:THREE.Mesh}[]=[];for(let index=0;index<5;index++){const outline=new THREE.Mesh(outlineGeometry,outlineMaterial),core=new THREE.Mesh(coreGeometry,coreMaterial);outline.name=`legalRoadOutline${index}`;core.name=`legalRoadCore${index}`;outline.renderOrder=3;core.renderOrder=3;outline.userData=userData;core.userData=userData;target.add(outline,core);dots.push({outline,core});}geometries.push(outlineGeometry,coreGeometry);materials.push(outlineMaterial,coreMaterial);scene.add(target);targetObjects.set(`connection:${connection.id}`,target);const flow={connectionId:connection.id,from:new THREE.Vector2(origin.x,origin.y),to:new THREE.Vector2(destination.x,destination.y),dots,phase:connectionIndex*.13%1};roadHintFlows.push(flow);for(const [index,dot] of dots.entries()){const t=.025+((index*.18+flow.phase)%1)*.95,x=THREE.MathUtils.lerp(flow.from.x,flow.to.x,t),y=THREE.MathUtils.lerp(flow.from.y,flow.to.y,t),z=roadSurfaceHeight(runtimeState.world,flow.connectionId,t,runtimeState.structures,placementOptions)+ROAD_ART.surfaceLift+.025;dot.outline.position.set(x,y,z);dot.core.position.set(x,y,z+.002);}}}else if(runtimeMode==='settlement'||runtimeMode==='upgrade'){for(const id of legalNodes){const node=runtimeState.world.nodes[id];if(!node)continue;const geometry=new THREE.CircleGeometry(.105,18),material=previewMaterial('#66dc78') as THREE.MeshBasicMaterial,marker=new THREE.Mesh(geometry,material);marker.position.set(node.x,node.y,buildingBaseHeight(runtimeState.world,id,runtimeState.structures,placementOptions,runtimeMode==='upgrade'?2:1)+.035);marker.renderOrder=5;marker.userData={kind:'node',id};scene.add(marker);targetObjects.set(`node:${id}`,marker);geometries.push(geometry);}}};refreshPlacementTargetsRef.current=rebuildPlacementTargets;rebuildPlacementTargets();
  // Node placement targets are intentionally indicated by the snapped hover ghost, not static dots.
  const ghost=new THREE.Group();ghost.visible=false;scene.add(ghost);
  const roadGhostMat=new THREE.MeshBasicMaterial({color:'#ffffff',side:THREE.DoubleSide,transparent:true,opacity:.78,depthTest:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});materials.push(roadGhostMat);
  const roadGhostGeometry=new THREE.BufferGeometry(),roadGhost=new THREE.Mesh(roadGhostGeometry,roadGhostMat);geometries.push(roadGhostGeometry);roadGhost.renderOrder=30;roadGhost.visible=false;ghost.add(roadGhost);
   const villageGhost=new THREE.Group(),cityGhost=new THREE.Group();
   if(useKayKitVillage&&cachedVillageModel){villageGhost.add(cloneVillageModel('#fff1ad',.68,materials));}
   if(useKayKitCity&&cachedCityModel){const city=cloneCityModel('#fff1ad',.68,materials,cityModelPreview);cityGhost.add(city);}
   villageGhost.scale.setScalar(.75);cityGhost.scale.setScalar(.75);ghost.add(villageGhost,cityGhost);
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let hoveredKey:string|null=null,ghostPieceKey='';
  const screen=(x:number,y:number,z=0):ScreenPoint=>{camera.updateMatrixWorld();const projected=new THREE.Vector3(x,y,z).project(camera),rect=renderer.domElement.getBoundingClientRect();return{x:(projected.x+1)*rect.width/2,y:(1-projected.y)*rect.height/2};};
  refreshPopPositionsRef.current=()=>{const layer=popLayerRef.current;if(!layer)return;const place=(element:HTMLElement,point:ScreenPoint)=>{element.style.left=`${point.x}px`;element.style.top=`${point.y}px`;};for(const element of Array.from(layer.querySelectorAll<HTMLElement>('[data-tile-id]:not([data-flight-target]),[data-node-id]:not([data-flight-target]),[data-road-connection-id]'))){let point:ScreenPoint|undefined;const roadConnection=runtimeState.world.connections[element.dataset.roadConnectionId??''],tile=runtimeState.world.tiles[element.dataset.tileId??''];if(roadConnection){const a=runtimeState.world.nodes[roadConnection.fromNodeId],b=runtimeState.world.nodes[roadConnection.toNodeId];if(a&&b)point=screen((a.x+b.x)/2,(a.y+b.y)/2,roadSurfaceHeight(runtimeState.world,roadConnection.id,.5,runtimeState.structures,placementOptions)+ROAD_ART.surfaceLift+.12);}else if(tile){const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2);point=screen(x,y,tile.terrainId==='mountain'?1.6:.35);}else{const node=runtimeState.world.nodes[element.dataset.nodeId??''];if(node){const structure=runtimeState.structures[node.id],hoverLift=element.dataset.buildingHover!==undefined?(structure?.level===2?1.18:.78):.12;point=screen(node.x,node.y,buildingBaseHeight(runtimeState.world,node.id,runtimeState.structures,placementOptions,structure?.level??1)+hoverLift);}}if(point)place(element,point);}for(const element of Array.from(layer.querySelectorAll<HTMLElement>('[data-flight-target]'))){let point:ScreenPoint|undefined;const node=runtimeState.world.nodes[element.dataset.nodeId??''];if(node)point=screen(node.x,node.y,buildingBaseHeight(runtimeState.world,node.id,runtimeState.structures,placementOptions,runtimeState.structures[node.id]?.level??1)+.12);else{const tile=runtimeState.world.tiles[element.dataset.tileId??''];if(tile)point=screen(1.5*tile.q,Math.sqrt(3)*(tile.r+tile.q/2),tile.terrainId==='mountain'?1.6:.35);else{const connection=runtimeState.world.connections[element.dataset.connectionId??''];if(connection){const a=runtimeState.world.nodes[connection.fromNodeId],b=runtimeState.world.nodes[connection.toNodeId];if(a&&b)point=screen((a.x+b.x)/2,(a.y+b.y)/2,roadSurfaceHeight(runtimeState.world,connection.id,.5,runtimeState.structures,placementOptions)+ROAD_ART.surfaceLift);}}}if(point)place(element,point);}};
  const fogLandIds=(tiles:typeof fogTiles)=>Object.values(tiles??{}).filter(tile=>tile.terrainId!=='lake').map(tile=>tile.id);
  const fogColor=createFogColor(worldLayer.tileMeshes,new Set(fogLandIds(fogTiles)),new Set(animateReveal?fogLandIds(revealedFog):[]));
  const resourceRise=animateReveal?createResourceRise([forestLayer.group,mountainLayer.group,farmlandLayer.group,clayLayer.group,pastureLayer.group],revealedFog):undefined;
  const risingGold=animateReveal?goldFields.group.children.filter(child=>{
   const pos=child.position;
   return Object.values(revealedFog).some(tile=>Math.hypot(pos.x-1.5*tile.q,pos.y-Math.sqrt(3)*(tile.r+tile.q/2))<.5);
  }).map(object=>({object,z:object.position.z})):[];
  resourceRise?.update(0);
  for(const item of risingGold)item.object.position.z=item.z-.72;
  const revealLabels:HTMLElement[]=[];
  const productivityLabels=showIndicators&&showProductivity?Object.values(runtimeState.world.tiles).filter(tile=>tile.numberToken!==undefined).map(tile=>{const label=document.createElement('span'),value=[tile.numberToken,...(tile.additionalNumbers??[])].join(' / ');label.className=`world-productivity-label${tile.terrainId==='forest'?' world-productivity-label--forest':''}${tile.numberToken===6||tile.numberToken===8?' world-productivity-label--hot':''}${showRobber&&tile.id===runtimeState.robberTileId?' world-productivity-label--blocked':''}`;label.textContent=value;label.setAttribute('role','img');label.setAttribute('aria-label',`Number token ${value}`);label.style.opacity=String(MAP_INDICATOR_OPACITY);if(animateReveal&&revealedFog[tile.id]){label.style.opacity="0";revealLabels.push(label);}labelLayer.appendChild(label);return{id:tile.id,element:label,x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)-(tile.id===runtimeState.robberTileId?.48:0)};}):[];
  const portLabels=(showIndicators?runtimeState.ports:[]).map(port=>{const connection=runtimeState.world.connections[port.connectionId],a=runtimeState.world.nodes[connection.fromNodeId],b=runtimeState.world.nodes[connection.toNodeId],label=document.createElement('span');label.className=`world-port-label${port.resourceId?' world-port-label--resource':''}`;const rateLabel=document.createElement('span');rateLabel.textContent=`${port.ratio}:1`;label.appendChild(rateLabel);if(port.resourceId){const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox',RESOURCE_ICON_VIEWBOX);icon.setAttribute('aria-hidden','true');icon.classList.add('world-port-resource-icon');icon.style.color=RESOURCE_INFO[port.resourceId].color;icon.innerHTML=RESOURCE_ICON_ARTWORK[port.resourceId];label.appendChild(icon);}label.setAttribute('role','img');label.setAttribute('aria-label',port.resourceId?`${port.ratio} for 1 ${RESOURCE_INFO[port.resourceId].label} port`:`${port.ratio} for 1 generic port`);label.style.opacity=String(MAP_INDICATOR_OPACITY);labelLayer.appendChild(label);const midpointX=(a.x+b.x)/2,midpointY=(a.y+b.y)/2,coastTile=runtimeState.world.tiles[connection.adjacentTileIds[0]],centerX=1.5*coastTile.q,centerY=Math.sqrt(3)*(coastTile.r+coastTile.q/2),directionX=midpointX-centerX,directionY=midpointY-centerY,length=Math.hypot(directionX,directionY)||1;return{portId:port.id,element:label,x:midpointX+directionX/length*.42,y:midpointY+directionY/length*.42,waterX:midpointX+directionX/length*Math.sqrt(3)/2,waterY:midpointY+directionY/length*Math.sqrt(3)/2};});syncPortIndicatorsRef.current=(visible:boolean)=>{for(const item of portLabels)item.element.style.visibility=visible?'visible':'hidden';};syncPortIndicatorsRef.current(showPortIndicators);
  const clothMarkers=runtimeState.expansion?.cloth?.official===true&&showIndicators?(runtimeState.expansion.cloth?.villages??[]).map(v=>{
   const element=document.createElement('span');element.className='cloth-village-marker';element.textContent=String(v.number);
   element.setAttribute('aria-label','Cloth village number '+v.number);labelLayer.appendChild(element);return {nodeId:v.nodeId,element};
  }):[];
  const forgottenMarkers=runtimeState.forgotten&&showIndicators?[
   ...runtimeState.forgotten.vpEdges.map(id=>({id,kind:'victory' as const})),
   ...Object.keys(runtimeState.forgotten.cardEdges).map(id=>({id,kind:'card' as const}))
  ].map(({id,kind})=>{
   const element=document.createElement('span');element.className='forgotten-marker';element.textContent=kind==='victory'?'★':'▤';
   element.setAttribute('aria-label',kind==='victory'?'Victory token':'Face-down development card');labelLayer.appendChild(element);
   return {id,kind,element};
  }):[];
  let screenNodes:ScreenNode[]=[],screenConnections:ScreenConnection[]=[];
  const refreshProjections=()=>{screenNodes=Object.values(runtimeState.world.nodes).map(node=>{const z=runtimeMode==='settlement'?buildingBaseHeight(runtimeState.world,node.id,runtimeState.structures,placementOptions,1):runtimeMode==='upgrade'?buildingBaseHeight(runtimeState.world,node.id,runtimeState.structures,placementOptions,2):roadNodeHeight(runtimeState.world,node.id,runtimeState.structures,placementOptions);return{id:node.id,point:screen(node.x,node.y,z)};});screenConnections=Object.values(runtimeState.world.connections).map(connection=>{const a=runtimeState.world.nodes[connection.fromNodeId],b=runtimeState.world.nodes[connection.toNodeId],path=Array.from({length:9},(_,index)=>{const t=index/8,z=roadSurfaceHeight(runtimeState.world,connection.id,t,runtimeState.structures,placementOptions)+ROAD_ART.surfaceLift;return screen(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,z);});return{id:connection.id,from:path[0],to:path[path.length-1],path};});aquaticShoals.projectLabels(screen,THREE.MathUtils.clamp(camera.zoom/1.4,.72,1.25));for(const item of productivityLabels){const point=screen(item.x,item.y,.04);item.element.style.left=`${point.x}px`;item.element.style.top=`${point.y}px`;item.element.style.setProperty('--label-scale',String(THREE.MathUtils.clamp(camera.zoom/1.4,.72,1.25)));}for(const item of portLabels){const ship=portShips.get(item.portId),point=ship?screen(ship.position.x,ship.position.y,.12):screen(item.x,item.y,.12);item.element.style.left=`${point.x}px`;item.element.style.top=`${point.y}px`;item.element.style.setProperty('--label-scale',String(THREE.MathUtils.clamp(camera.zoom/1.4,.72,1.1)));}for(const item of clothMarkers){
   const node=runtimeState.world.nodes[item.nodeId];if(!node)continue;
   const point=screen(node.x,node.y,.3);item.element.style.left=point.x+'px';item.element.style.top=point.y+'px';
  }for(const item of forgottenMarkers){
   const edge=runtimeState.world.connections[item.id],a=edge&&runtimeState.world.nodes[edge.fromNodeId],b=edge&&runtimeState.world.nodes[edge.toNodeId];
   const visible=item.kind==='victory'?runtimeState.forgotten?.vpEdges.includes(item.id):!!runtimeState.forgotten?.cardEdges[item.id];
   item.element.style.display=visible?'':'none';if(!a||!b)continue;
   const point=screen((a.x+b.x)/2,(a.y+b.y)/2,.22);item.element.style.left=point.x+'px';item.element.style.top=point.y+'px';
  }refreshPopPositionsRef.current();};
  refreshProjections();
  const targetAt=(point:ScreenPoint,touch=false):SpatialPick|null=>{
   if(runtimeMode==='robber'||runtimeMode==='selectTile')return null;
   if(runtimeMode==='selectRoute'){
    const id=pickConnectionAt(point,screenConnections.filter(c=>runtimeState.world.connections[c.id]?.kind==='perimeter'),CONNECTION_PICK_TOLERANCE_PX);
    return id?{kind:'connection',id}:null;
   }
   if(runtimeMode==='selectNode'){
    const id=pickNodeAt(point,screenNodes.filter(n=>runtimeState.world.nodes[n.id]?.type==='vertex'),NODE_PICK_TOLERANCE_PX);
    return id?{kind:'node',id}:null;
   }
   // Pick the physical connection first, then validate that exact connection.
   // Filtering illegal edges out before picking could make a click on an
   // occupied/disconnected edge silently snap to a neighboring legal road.
   if((runtimeMode==='road'||runtimeMode==='bridge'||runtimeMode==='ship'||runtimeMode==='moveShip')){const tolerance=touch?34:CONNECTION_PICK_TOLERANCE_PX;const id=pickConnectionAt(point,screenConnections,tolerance,touch?2:undefined)??(touch?pickConnectionAt(point,screenConnections.filter(c=>legalConnections.has(c.id)),tolerance,3):null);return id?{kind:'connection',id}:null;}
   if(runtimeMode==='settlement'||runtimeMode==='upgrade'){const id=pickNodeAt(point,screenNodes,NODE_PICK_TOLERANCE_PX);return id?{kind:'node',id}:null;}
   if(runtimeMode==='inspect'&&runtimeState.phase!=='setup'){
    let nearest:{id:string;distance:number}|null=null;
    for(const structure of Object.values(runtimeState.structures)){const node=runtimeState.world.nodes[structure.nodeId];if(!node)continue;const base=buildingBaseHeight(runtimeState.world,node.id,runtimeState.structures,placementOptions,structure.level),samples=[base,base+(structure.level===1?.62:.95)].map(z=>screen(node.x,node.y,z)),distance=Math.min(...samples.map(pointOnScreen=>Math.hypot(point.x-pointOnScreen.x,point.y-pointOnScreen.y)));if(distance<=30&&(!nearest||distance<nearest.distance))nearest={id:node.id,distance};}
    if(nearest)return{kind:'node',id:nearest.id};
   }
   const node=pickNodeAt(point,screenNodes,8);if(node)return{kind:'node',id:node};const connection=pickConnectionAt(point,screenConnections,6);return connection?{kind:'connection',id:connection}:null;
  };
  // Opt-in diagnostic for browser validation. Return only currently legal,
  // unambiguous targets, using the very same projection and picker as input.
  const boardProbe=(event:Event)=>{
   const detail=(event as CustomEvent<{targets?:unknown[];ships?:unknown[];tiles?:unknown[];structures?:unknown[];knightTravelActive?:boolean;knightTravelCount?:number}>).detail;
   if(!detail)return;
   const rect=renderer.domElement.getBoundingClientRect();
   const candidates=runtimeMode==='settlement'||runtimeMode==='upgrade'
    ?screenNodes.filter(n=>(runtimeMode==='settlement'?legalSettlementNodes:legalUpgradeNodes).has(n.id)).map(n=>({id:n.id,point:n.point}))
    :screenConnections.filter(c=>legalConnections.has(c.id)).map(c=>({id:c.id,point:c.path?.[4]??{x:(c.from.x+c.to.x)/2,y:(c.from.y+c.to.y)/2}}));
   detail.structures=Object.values(runtimeState.structures).flatMap(structure=>{
    const node=runtimeState.world.nodes[structure.nodeId];if(!node||runtimeMode!=='inspect')return [];
    const base=buildingBaseHeight(runtimeState.world,node.id,runtimeState.structures,placementOptions,structure.level);
    const point=screen(node.x,node.y,base);
    return targetAt(point)?.id===node.id?[{id:node.id,x:rect.left+point.x,y:rect.top+point.y}]:[];
   });
   detail.knightTravelActive=knightTravelPlaying;detail.knightTravelCount=knightTravelCount;
   if(runtimeMode==='robber')detail.tiles=Object.values(runtimeState.world.tiles).flatMap(tile=>{
    if(tile.id===runtimeState.robberTileId||tile.terrainId==='lake')return [];
    const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2),point=screen(x,y,sampleTerrainHeight(runtimeState.world,x,y)+.03);
    return tileAt(point)===tile.id?[{id:tile.id,x:rect.left+point.x,y:rect.top+point.y}]:[];
   });
   detail.ships=Array.from(expeditionVessels,([id,vessel])=>{
    const position=vessel.group.position,point=screen(position.x,position.y,position.z+.15);
    return {id,x:rect.left+point.x,y:rect.top+point.y};
   });
   detail.targets=candidates.filter(c=>targetAt(c.point)?.id===c.id)
    .map(c=>({id:c.id,x:rect.left+c.point.x,y:rect.top+c.point.y}));
  };
  const probeEnabled=(diagnostics||enableBoardProbe)&&new URLSearchParams(window.location.search).has('boardProbe');
  if(probeEnabled)renderer.domElement.addEventListener('hexland-board-probe',boardProbe);
  const tintPlacementTarget=(object:THREE.Object3D,color:string)=>{if(object instanceof THREE.Group){object.traverse(child=>{if(child instanceof THREE.Mesh&&child.name.startsWith('legalRoadCore'))(child.material as THREE.MeshBasicMaterial).color.set(color);});return;}const material=object instanceof THREE.Line?object.material as THREE.LineDashedMaterial:(object as THREE.Mesh).material as THREE.MeshBasicMaterial;material.color.set(color);};
  const updateHover=(target:SpatialPick|null)=>{
   if(hoveredKey){const previous=targetObjects.get(hoveredKey);if(previous){tintPlacementTarget(previous,previous instanceof THREE.Group?'#79f66e':'#66dc78');if(previous instanceof THREE.Mesh)previous.scale.setScalar(1);}}
   hoveredKey=null;
   let legal=false,reason:string|undefined;roadGhost.visible=false;villageGhost.visible=false;cityGhost.visible=false;
   if(target){const command=(runtimeMode==='road'||runtimeMode==='bridge'||runtimeMode==='ship'||runtimeMode==='moveShip')&&target.kind==='connection'?runtimeMode==='moveShip'&&movingShipRef.current?{type:'moveShip' as const,playerId:activePlayerId??'',fromConnectionId:movingShipRef.current,connectionId:target.id}:{type:'buildRoad' as const,playerId:activePlayerId??'',connectionId:target.id}:runtimeMode==='settlement'&&target.kind==='node'?{type:'buildSettlement' as const,playerId:activePlayerId??'',nodeId:target.id}:runtimeMode==='upgrade'&&target.kind==='node'?{type:'upgrade' as const,playerId:activePlayerId??'',nodeId:target.id}:null;reason=command?(runtimeMode==='bridge'?commandRejectionReason(runtimeState,{type:'buildBridge',playerId:activePlayerId??'',connectionId:target.id}):command.type==='moveShip'?commandRejectionReason(runtimeState,command):constructionSiteReason(runtimeState,command)):'This location does not match the selected piece.';if(placementTargetsRef.current){
    const override=placementTargetsRef.current;
    legal=target.kind===override.kind&&override.ids.includes(target.id);
    reason=legal?undefined:'Choose a highlighted location.';
   }else{legal=reason===undefined;if(legal&&command)reason=commandRejectionReason(runtimeState,command);}const key=`${target.kind}:${target.id}`,object=targetObjects.get(key);if(object){hoveredKey=key;tintPlacementTarget(object,'#ffe072');if(target.kind==='node'&&object instanceof THREE.Mesh)object.scale.setScalar(legal?1.65:1.35);}
   const roadTarget=(runtimeMode==='road'||runtimeMode==='bridge'||runtimeMode==='ship'||runtimeMode==='moveShip')&&target.kind==='connection';
   ghost.visible=(roadTarget&&legal)||(legal&&((runtimeMode==='settlement'&&target.kind==='node')||(runtimeMode==='upgrade'&&target.kind==='node')));
   if(ghost.visible&&target.kind==='connection'){const key=`road:${target.id}:${activePlayerId}`;if(key!==ghostPieceKey){const previous=roadGhost.geometry,previewRoad={id:`preview:${target.id}`,connectionId:target.id,ownerId:activePlayerId??''},next=createRoadGeometry(runtimeState.world,{[previewRoad.id]:previewRoad},runtimeState.players,ROAD_ART.width,runtimeState.structures,placementOptions,{...runtimeState.roads,[target.id]:previewRoad},showRoadPlayerColors,roadProfile,showRoadOutlines,roadJunctionPreview,riverStylePreview?'natural':'classic',riverStylePreview?runtimeState.rivers?.courses:undefined);if(next){const geometryIndex=geometries.indexOf(previous);roadGhost.geometry=next;if(geometryIndex>=0)geometries[geometryIndex]=next;else geometries.push(next);previous.dispose();ghostPieceKey=key;}}ghost.position.set(0,0,0);ghost.rotation.set(0,0,0);ghost.scale.set(1,1,1);roadGhostMat.color.set(legal?'#58dc79':'#f04f4f');roadGhost.position.set(0,0,.002);roadGhost.rotation.set(0,0,0);roadGhost.scale.set(1,1,1);roadGhost.visible=true;}

    else if(ghost.visible&&target.kind==='node'){const node=runtimeState.world.nodes[target.id],upgrading=runtimeMode==='upgrade',level=upgrading?2:1,baseZ=buildingBaseHeight(runtimeState.world,node.id,runtimeState.structures,placementOptions,level),seedRotation=buildingVisualRotation(runtimeState.world.seed,node.id);ghost.position.set(node.x,node.y,0);villageGhost.visible=!upgrading;cityGhost.visible=upgrading;villageGhost.position.set(0,0,useKayKitVillage&&!upgrading?baseZ:0);cityGhost.position.set(0,0,useKayKitCity&&upgrading?baseZ:0);villageGhost.rotation.z=useKayKitVillage&&!upgrading?seedRotation:0;cityGhost.rotation.z=useKayKitCity&&upgrading?seedRotation:0;}
   } else ghost.visible=false;
   hoverRef.current?.(target?{...target,legal,reason}:null);
  };
  const tileAt=(point:ScreenPoint)=>{const rect=renderer.domElement.getBoundingClientRect();pointer.set(point.x/rect.width*2-1,-point.y/rect.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(tileMeshes,false)[0]?.object.userData.id as string|undefined;};
  const portAt=(point:ScreenPoint)=>{
   const active=runtimeState.players.find(player=>player.id===activePlayerId);if(runtimeMode!=='inspect'||runtimeState.phase!=='playing'||runtimeState.turnStep!=='actions'||active?.controller!=='human')return null;
   let nearest:string|null=null,nearestDistance=36;
   for(const port of runtimeState.ports){const connection=runtimeState.world.connections[port.connectionId],ship=portShips.get(port.id);if(!connection||!ship||tradeVoyages.has(port.id)||portShipAnimations.some(animation=>animation.group===ship))continue;const controlled=[connection.fromNodeId,connection.toNodeId].some(nodeId=>runtimeState.structures[nodeId]?.ownerId===activePlayerId);if(!controlled)continue;const projected=screen(ship.position.x,ship.position.y,ship.position.z),distance=Math.hypot(point.x-projected.x,point.y-projected.y);if(distance<nearestDistance){nearest=port.id;nearestDistance=distance;}}
   return nearest;
  };
  let hoveredPortId:string|null=null;const setHoveredPort=(portId:string|null)=>{if(hoveredPortId===portId)return;hoveredPortId=portId;portHoverRef.current?.(portId);renderer.domElement.style.cursor=portId?'pointer':'';};
  let robberDragging=false,robberDestination:string|null=null;
  const boardPointAt=(point:ScreenPoint)=>{const rect=renderer.domElement.getBoundingClientRect();pointer.set(point.x/rect.width*2-1,-point.y/rect.height*2+1);raycaster.setFromCamera(pointer,camera);const terrainHit=raycaster.intersectObjects(worldLayer.tileMeshes,false)[0];if(terrainHit)return {x:terrainHit.point.x,y:terrainHit.point.y};const hit=raycaster.ray.intersectPlane(cursorPlane,new THREE.Vector3());return hit?{x:hit.x,y:hit.y}:null;};
  const closestAcceptableRobberTile=(x:number,y:number)=>Object.values(runtimeState.world.tiles).filter(tile=>tile.id!==runtimeState.robberTileId).map(tile=>({tile,x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2),distance:Math.hypot(x-1.5*tile.q,y-Math.sqrt(3)*(tile.r+tile.q/2))})).sort((a,b)=>a.distance-b.distance)[0];
  const restoreRobber=()=>{if(!robberTile||!robberGroup)return;const site=chooseBanditBossSite(runtimeState.world,robberTile,Object.values(runtimeState.structures),Object.values(runtimeState.roads));robberGroup.position.set(site.x,site.y,terrainSurfaceHeight(runtimeState.world,site.x,site.y,[robberTile.id],runtimeState.structures,placementOptions)+.04);};
  const previewRobberAt=(point:ScreenPoint)=>{const worldPoint=boardPointAt(point),tileId=tileAt(point);if(!worldPoint||!tileId||tileId===runtimeState.robberTileId){robberDestination=null;return null;}const tile=runtimeState.world.tiles[tileId];if(!tile||(runtimeState.expansion&&tile.terrainId==='lake')){robberDestination=null;return null;}robberDestination=tileId;const z=terrainSurfaceHeight(runtimeState.world,worldPoint.x,worldPoint.y,[tileId],runtimeState.structures,placementOptions)+.04;robberGroup?.position.set(worldPoint.x,worldPoint.y,z);return robberDestination;};
  let lastHoverTile:string|null=null;
  const reportTileHover=(id:string|null)=>{if(id!==lastHoverTile){lastHoverTile=id;tileHoverCallbackRef.current?.(id);}};
  const pointerWake=createWakeRenderer(CLASSIC_SAILBOAT,oceanSettings.waves,96);
  const pointerWakePoints:WakePoint[]=[];
  scene.add(pointerWake.mesh);
  geometries.push(pointerWake.geometry);materials.push(pointerWake.material);
  let pointerWakeTravel:{x:number;y:number;heading:number}|undefined;
  const interactionRay=new THREE.Raycaster(),interactionNdc=new THREE.Vector2(),interactionPlane=new THREE.Plane(new THREE.Vector3(0,0,1),0),interactionFrom=new THREE.Vector3(),interactionTo=new THREE.Vector3();
  let interactionPointer:{id:number;x:number;y:number}|null=null,interactionPress:{id:number;x:number;y:number;moved:boolean}|null=null,lastTileInteraction=-Infinity;
  const interactionDown=(event:PointerEvent)=>{if(event.isPrimary&&event.button===0){
   interactionPointer={id:event.pointerId,x:event.clientX,y:event.clientY};
   interactionPress={...interactionPointer,moved:false};
  }};
  const interactionMove=(event:PointerEvent)=>{
   if(!event.isPrimary)return;
   if(event.pointerType==='touch'&&!event.buttons)return;
   const previous=interactionPointer,rect=renderer.domElement.getBoundingClientRect();
   if(interactionPress?.id===event.pointerId&&Math.hypot(event.clientX-interactionPress.x,event.clientY-interactionPress.y)>6)interactionPress.moved=true;
   interactionPointer={id:event.pointerId,x:event.clientX,y:event.clientY};
   if(!previous||previous.id!==event.pointerId)return;
   const project=(x:number,y:number,out:THREE.Vector3)=>{
    interactionNdc.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);
    interactionRay.setFromCamera(interactionNdc,camera);
    return interactionRay.ray.intersectPlane(interactionPlane,out);
   };
   if(project(previous.x,previous.y,interactionFrom)&&project(event.clientX,event.clientY,interactionTo)){
    const dx=interactionTo.x-interactionFrom.x,dy=interactionTo.y-interactionFrom.y;
    if(!animationPausedRef.current&&!motionPreference.matches&&!environmentRef.current.config.reducedMotion){
     const time=performance.now()/1000;
     terrainInteraction.move(interactionTo.x,interactionTo.y,dx,dy,time);
     groundDisturbance.emit(interactionTo.x,interactionTo.y,dx,dy,time,concealedProductionTiles);
    }
    if(!animationPausedRef.current&&!motionPreference.matches&&!environmentRef.current.config.reducedMotion&&Math.hypot(dx,dy)>.0005&&isNavigablePoint(navigableWater,{x:interactionTo.x,y:interactionTo.y},.02)){
     const time=performance.now()/1000,heading=Math.atan2(dy,dx),last=pointerWakePoints[pointerWakePoints.length-1];
     if(!last||time-last.time>.35||Math.hypot(interactionFrom.x-last.x,interactionFrom.y-last.y)>.6){
      pointerWakePoints.length=0;
      appendWakePoint(pointerWakePoints,{x:interactionFrom.x,y:interactionFrom.y,time,speed:CLASSIC_SAILBOAT.maxSpeed,heading},96,oceanSettings.wakeLifetime,.008);
     }
     appendWakePoint(pointerWakePoints,{x:interactionTo.x,y:interactionTo.y,time,speed:CLASSIC_SAILBOAT.maxSpeed,heading},96,oceanSettings.wakeLifetime,.008);
     pointerWakeTravel={x:interactionTo.x,y:interactionTo.y,heading};
    }else if(!isNavigablePoint(navigableWater,{x:interactionTo.x,y:interactionTo.y},.02)){
     pointerWakePoints.length=0;pointerWakeTravel=undefined;
    }
    if(tileInteractionRef.current&&Math.hypot(dx,dy)>.002&&performance.now()-lastTileInteraction>150){
     lastTileInteraction=performance.now();
     const id=tileAt({x:event.clientX-rect.left,y:event.clientY-rect.top});
     if(id)tileInteractionRef.current(id);
    }
   }
  };
  const interactionEnd=(event:PointerEvent)=>{
   if(interactionPress?.id===event.pointerId){
    if(event.type==='pointerup'&&!interactionPress.moved&&!animationPausedRef.current&&!motionPreference.matches&&!environmentRef.current.config.reducedMotion){
     const rect=renderer.domElement.getBoundingClientRect();
     interactionNdc.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
     interactionRay.setFromCamera(interactionNdc,camera);
     if(interactionRay.ray.intersectPlane(interactionPlane,interactionTo)){
      const time=performance.now()/1000;terrainInteraction.tap(interactionTo.x,interactionTo.y,time);
      groundDisturbance.emit(interactionTo.x,interactionTo.y,.01,.01,time,concealedProductionTiles);
     }
    }
    interactionPress=null;
   }
   if(event.pointerType==='touch'||event.type==='pointerleave'||event.type==='pointercancel')interactionPointer=null;
  };
  renderer.domElement.addEventListener('pointerdown',interactionDown,true);
  renderer.domElement.addEventListener('pointermove',interactionMove,true);
  for(const type of ['pointerup','pointerleave','pointercancel'] as const)renderer.domElement.addEventListener(type,interactionEnd,true);
  const move=(event:PointerEvent)=>{if(drag){reportTileHover(null);return;}const rect=renderer.domElement.getBoundingClientRect(),point={x:event.clientX-rect.left,y:event.clientY-rect.top};pointerPositionRef.current=point;
   if(runtimeMode==='inspect'&&fishingInspectRef.current){
    const at=boardPointAt(point),id=at?aquaticShoals.groundAt(at):undefined;
    aquaticShoals.highlight(id);renderer.domElement.title=id?aquaticShoals.describe(id):'';
   }
   if(tileHoverCallbackRef.current)reportTileHover(event.pointerType==='mouse'?tileAt(point)??null:null);if(robberDragging){previewRobberAt(point);return;}const portId=portAt(point);setHoveredPort(portId);if(portId){updateHover(null);return;}updateHover(targetAt(point));};
  const leave=()=>{aquaticShoals.highlight();renderer.domElement.title='';reportTileHover(null);pointerPositionRef.current=null;setHoveredPort(null);updateHover(null);};
  const click=(event:PointerEvent)=>{
   if(event.button!==0||drag||(event.pointerType==='touch'&&touchPoints.size>1))return;const rect=renderer.domElement.getBoundingClientRect(),point={x:event.clientX-rect.left,y:event.clientY-rect.top};if(terrainInspectRef.current){terrainInspectRef.current(boardPointAt(point));return;}const portId=portAt(point);if(portId){setHoveredPort(portId);portClickRef.current?.(portId);return;}if(runtimeMode==='robber'&&robberTile){const projected=screen(robberGroup?.position.x??1.5*robberTile.q,robberGroup?.position.y??Math.sqrt(3)*(robberTile.r+robberTile.q/2),(robberGroup?.position.z??0)+.17),grabRadius=38;if(Math.hypot(point.x-projected.x,point.y-projected.y)<=grabRadius){robberDragging=true;robberDestination=runtimeState.robberTileId;renderer.domElement.setPointerCapture(event.pointerId);return;}const clickedTile=tileAt(point);if(clickedTile&&clickedTile!==runtimeState.robberTileId){pickRef.current('tile',clickedTile);return;}}if(runtimeMode==='inspect'&&developmentClickRef.current){
    pointer.set(point.x/rect.width*2-1,-point.y/rect.height*2+1);raycaster.setFromCamera(pointer,camera);
    const display=citiesPresentation.pickDevelopment(raycaster,rect.width,rect.height);
    if(display){developmentClickRef.current(display.ownerId,display.track);return;}
   }
   if(expeditionShipPickRef.current){
    let nearest:{id:string;distance:number}|null=null;
    for(const [id,vessel] of expeditionVessels){
     const position=vessel.group.position,projected=screen(position.x,position.y,position.z+.15);
     const distance=Math.hypot(point.x-projected.x,point.y-projected.y);
     if(distance<=28&&(!nearest||distance<nearest.distance))nearest={id,distance};
    }
    if(nearest){expeditionShipPickRef.current(nearest.id);return;}
   }
   if(runtimeMode==='inspect'&&fishingInspectRef.current){
    const at=boardPointAt(point),id=at&&aquaticShoals.groundAt(at);
    if(id){fishingInspectRef.current(id);return;}
   }
   const target=targetAt(point,event.pointerType==='touch');
   if(target){pickRef.current(target.kind,target.id);return;}
   const tileId=tileAt(point);if(tileId)pickRef.current('tile',tileId);
  };
  const releaseRobber=(event:PointerEvent)=>{if(!robberDragging)return;const rect=renderer.domElement.getBoundingClientRect(),point={x:event.clientX-rect.left,y:event.clientY-rect.top};previewRobberAt(point);robberDragging=false;const destination=robberDestination;robberDestination=null;restoreRobber();if(destination)pickRef.current('tile',destination);};
  const cancelRobberDrag=()=>{if(!robberDragging)return;robberDragging=false;robberDestination=null;restoreRobber();};
  renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerleave',leave);renderer.domElement.addEventListener('pointerup',releaseRobber);renderer.domElement.addEventListener('pointercancel',cancelRobberDrag);
  if(pointerPositionRef.current)updateHover(targetAt(pointerPositionRef.current));
  const mapBounds=playableMapBounds(runtimeState.world,Object.keys(runtimeState.expansion?.fogTiles??{}));
  let lastViewSample=0;
  const constrainView=()=>{
   if(viewConfigRef.current.gallery||cinematicCamera)return;
   const next=clampMapTarget({x:targetX,y:targetY},mapBounds,(camera.right-camera.left)/(2*camera.zoom),(camera.top-camera.bottom)/(2*camera.zoom),tilt,rotation);
   if(next.x!==targetX||next.y!==targetY){targetX=next.x;targetY=next.y;orientCamera();}
  };
  const rememberView=()=>{constrainView();viewRef.current={x:targetX,y:targetY,zoom:camera.zoom};updateOcean();refreshProjections();};
  const readCamera=():WorldCameraBookmark=>({x:targetX,y:targetY,zoom:camera.zoom,rotation,tilt});
  const validCamera=(view:WorldCameraBookmark)=>!!view&&[view.x,view.y,view.zoom,view.rotation,view.tilt].every(Number.isFinite);
  const applyCamera=(view:WorldCameraBookmark)=>{
   targetX=view.x;targetY=view.y;rotation=view.rotation;
   tilt=THREE.MathUtils.clamp(view.tilt,0,Math.PI/3);
   camera.zoom=THREE.MathUtils.clamp(view.zoom,minZoom(),maxZoom());
   camera.updateProjectionMatrix();userAdjusted=true;manualViewRef.current=true;
   orientCamera();
  };
  let cameraTravel:{from:WorldCameraBookmark;to:WorldCameraBookmark;start:number;duration:number;lastRefresh:number;complete?:()=>void}|null=null;
  let zoomTarget:number|null=null,lastZoomRefresh=-Infinity;
  const cancelCameraTravel=()=>{cameraTravel=null;zoomTarget=null;};
  const cancelOnWheel=()=>{cameraTravel=null;};
  renderer.domElement.addEventListener('pointerdown',cancelCameraTravel,true);
  renderer.domElement.addEventListener('wheel',cancelOnWheel,{capture:true,passive:true});
  const cancelOnCameraKey=(event:KeyboardEvent)=>{if(['+','=','-','Home'].includes(event.key))cancelCameraTravel();};
  window.addEventListener('keydown',cancelOnCameraKey,true);
  cameraControlsRef.current?.({
   capture:readCamera,
   cancelAnimation:cancelCameraTravel,
   animateTo:(bookmark,durationMs,complete)=>{
    cancelCameraTravel();
    if(!validCamera(bookmark))return;
    if(!Number.isFinite(durationMs)||durationMs<=0||motionPreference.matches||environmentRef.current.config.reducedMotion){
     applyCamera(bookmark);rememberView();refreshHover();complete?.();return;
    }
    cameraTravel={from:readCamera(),to:{...bookmark},start:performance.now(),duration:durationMs,lastRefresh:-Infinity,complete};
   },
   subjects:()=>[
    ...(robberGroup?.visible?[{id:'robber',label:'Bandit boss',x:robberGroup.position.x,y:robberGroup.position.y}]:[]),
    ...roamingBoats.map((boat,i)=>({id:'boat:'+i,label:'Sailing boat '+(i+1),x:boat.group.position.x,y:boat.group.position.y})),
    ...Array.from(expeditionVessels,([id,ship])=>({id:'expedition:'+id,label:'Expedition ship '+id,x:ship.group.position.x,y:ship.group.position.y})),
    ...settlementActivity.subjects(),
    ...(merchantTrains?.subjects()??[]),
    ...tradeCaravans.subjects()
   ],
   restore:bookmark=>{
    cancelCameraTravel();if(!validCamera(bookmark))return;
    applyCamera(bookmark);rememberView();refreshHover();
   }
  });
  const refreshHover=()=>{if(pointerPositionRef.current)updateHover(targetAt(pointerPositionRef.current));};
  // Zoom the orthographic camera only. The canvas and all HUD elements retain
  // their CSS dimensions and screen positions.
  const zoomCamera=(factor:number,smooth=false)=>{
   if(!Number.isFinite(factor)||factor<=0)return;
   userAdjusted=true;manualViewRef.current=true;
   const next=THREE.MathUtils.clamp((zoomTarget??camera.zoom)*factor,minZoom(),maxZoom());
   if(smooth&&!motionPreference.matches&&!environmentRef.current.config.reducedMotion){zoomTarget=next;return;}
   zoomTarget=null;camera.zoom=next;
   camera.updateProjectionMatrix();rememberView();refreshHover();
  };
  const wheelZoom=(event:WheelEvent)=>{
   if(viewConfigRef.current.gallery)return;
   event.preventDefault();
   const units=event.deltaMode===1?16:event.deltaMode===2?renderer.domElement.clientHeight:1;
   zoomCamera(Math.exp(-THREE.MathUtils.clamp(event.deltaY*units,-150,150)*.0025),true);
  };
  let primaryPan:{id:number;startX:number;startY:number;lastX:number;lastY:number;down:PointerEvent;moved:boolean}|null=null;
  const beginPrimaryPan=(event:PointerEvent)=>{
   if(event.button!==0)return;
   if(viewConfigRef.current.gallery){click(event);return;}
   if(event.pointerType==='touch'&&touchPoints.size>1){primaryPan=null;return;}
   // Robber dragging keeps its existing direct interaction.
   if(runtimeMode==='robber'){click(event);return;}
   primaryPan={id:event.pointerId,startX:event.clientX,startY:event.clientY,lastX:event.clientX,lastY:event.clientY,down:event,moved:false};
   renderer.domElement.setPointerCapture(event.pointerId);
  };
  const movePrimaryPan=(event:PointerEvent)=>{
   const pan=primaryPan;if(!pan||pan.id!==event.pointerId)return;
   if(!pan.moved&&Math.hypot(event.clientX-pan.startX,event.clientY-pan.startY)<(event.pointerType==='touch'?12:5))return;
   pan.moved=true;userAdjusted=true;manualViewRef.current=true;
   const dx=event.clientX-pan.lastX,dy=event.clientY-pan.lastY;
   const scale=17/(Math.max(1,renderer.domElement.clientHeight)*camera.zoom),cosTilt=Math.max(.25,Math.cos(tilt)),panRotation=rotation;
   targetX+=(-dx*Math.cos(panRotation)-dy*Math.sin(panRotation)/cosTilt)*scale;
   targetY+=(-dx*Math.sin(panRotation)+dy*Math.cos(panRotation)/cosTilt)*scale;
   pan.lastX=event.clientX;pan.lastY=event.clientY;
   orientCamera();rememberView();
  };
  const endPrimaryPan=(event:PointerEvent)=>{
   const pan=primaryPan;if(!pan||pan.id!==event.pointerId)return;
   primaryPan=null;
   if(!pan.moved&&event.type==='pointerup')click(event.pointerType==='touch'?event:pan.down);
  };
  renderer.domElement.addEventListener('pointerdown',beginPrimaryPan);
  renderer.domElement.addEventListener('pointermove',movePrimaryPan);
  renderer.domElement.addEventListener('pointerup',endPrimaryPan);
  renderer.domElement.addEventListener('pointercancel',endPrimaryPan);
  const touchPoints=new Map<number,{x:number;y:number}>();
  let pinchDistance=0;
  const distanceBetweenTouches=()=>{
   const [a,b]=[...touchPoints.values()];
   return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
  };
  const touchDown=(event:PointerEvent)=>{
   if(event.pointerType!=='touch'||viewConfigRef.current.gallery)return;
   touchPoints.set(event.pointerId,{x:event.clientX,y:event.clientY});
   if(touchPoints.size===2){primaryPan=null;pinchDistance=distanceBetweenTouches();cancelRobberDrag();}
  };
  const touchMove=(event:PointerEvent)=>{
   if(!touchPoints.has(event.pointerId))return;
   touchPoints.set(event.pointerId,{x:event.clientX,y:event.clientY});
   if(touchPoints.size!==2)return;
   const distance=distanceBetweenTouches();
   if(pinchDistance>0&&distance>0)zoomCamera(distance/pinchDistance);
   pinchDistance=distance;
  };
  const touchEnd=(event:PointerEvent)=>{
   touchPoints.delete(event.pointerId);pinchDistance=0;
  };
  renderer.domElement.addEventListener('wheel',wheelZoom,{passive:false});
  renderer.domElement.addEventListener('pointerdown',touchDown,true);
  renderer.domElement.addEventListener('pointermove',touchMove,true);
  renderer.domElement.addEventListener('pointerup',touchEnd,true);
  renderer.domElement.addEventListener('pointercancel',touchEnd,true);

  stateSyncRef.current=(nextState,nextMode)=>{
   const previousState=runtimeState,previousEventCount=runtimeState.events.length;
   merchantTrains?.sync(nextState);attackPresentation?.sync(nextState);tradePresentation?.sync(nextState);
   const oldRobberId=runtimeState.robberTileId,oldStructureSignature=JSON.stringify(Object.values(runtimeState.structures).map(item=>[item.nodeId,item.ownerId,item.level]));runtimeState=nextState;concealedProductionTiles=new Set(Object.keys(nextState.expansion?.fogTiles??{}));pierWater?.sync(nextState.ports,concealedProductionTiles);navigableWater.docks=aquaticDockIndex(nextState.world,nextState.ports,concealedProductionTiles);runtimeMode=nextMode;citiesPresentation.sync(nextState);
   if(showInfrastructure&&(previousState.roads!==nextState.roads||Object.keys(previousState.expansion?.fogTiles??{}).join('|')!==Object.keys(nextState.expansion?.fogTiles??{}).join('|')||oldStructureSignature!==JSON.stringify(Object.values(nextState.structures).map(item=>[item.nodeId,item.ownerId,item.level]))))settlementDetails.sync(nextState);
   if(!motionPreference.matches&&!environmentRef.current.config.reducedMotion&&!animationPausedRef.current){
    const events=nextState.events.slice(previousEventCount),time=performance.now()/1000;
    economicActors.enqueue(nextState,events,time);
    if(events.some(event=>event.type==='KnightChanged'&&event.action==='moveKnight')){
     knightTravelUntil=Math.max(knightTravelUntil,performance.now()+750);
    }
   const occupiedTile=nextState.world.tiles[nextState.robberTileId];
   if(!nextState.naval&&occupiedTile?.id===townTile?.id&&occupiedTile?.numberToken!==undefined&&events.some(event=>event.type==='DiceRolled'&&event.roll===occupiedTile.numberToken))hideout?.signalBlocked();
    for(const event of events)if(event.type==='PlayerTradeCompleted'&&event.playerId&&event.otherPlayerId)tradeCaravans.enqueue(nextState,event.playerId,event.otherPlayerId,time);
   }
   syncWorldHintPulses();syncRoadNetworkHighlight(roadNetworkHighlightRef.current);
   desertDust.setHidden(new Set(Object.keys(nextState.expansion?.fogTiles??{})));
   fireflies.setHidden(new Set(Object.keys(nextState.expansion?.fogTiles??{})));
   butterflies.setHidden(new Set(Object.keys(nextState.expansion?.fogTiles??{})));
   meadowWildlife.setHidden(new Set(Object.keys(nextState.expansion?.fogTiles??{})));
   woodlandBirds.setHidden(new Set(Object.keys(nextState.expansion?.fogTiles??{})));
   const hiddenDetails=new Set(Object.keys(nextState.expansion?.fogTiles??{}));
   aquaticShoals.setFog(nextState.expansion?.fogTiles);oceanWildlife?.setFog(nextState.expansion?.fogTiles);
   if(previousState.roads!==nextState.roads||oldStructureSignature!==JSON.stringify(Object.values(nextState.structures).map(item=>[item.nodeId,item.ownerId,item.level]))){landscapeDetails.rebuild(showInfrastructure?nextState.structures:{},showInfrastructure?nextState.roads:{});settlementWildlife.sync(showInfrastructure?nextState.structures:{},showInfrastructure?nextState.roads:{});}
   landscapeDetails.setHidden(hiddenDetails,showInfrastructure?nextState.structures:{},showInfrastructure?nextState.roads:{});
   settlementWildlife.setHidden(hiddenDetails,showInfrastructure?nextState.structures:{},showInfrastructure?nextState.roads:{});
   const started=performance.now();forestLayer.syncInfrastructure(showInfrastructure?nextState.roads:{},showInfrastructure?nextState.structures:{});animateEntityCreation=true;reconcileInfrastructure(nextState);syncWonders(nextState);syncRouteShips(nextState,previousState);syncPirate(nextState);pirateLair?.sync(nextState);syncPortWalkways(nextState,true);syncPortShips(nextState,true);syncFarmerRoutes(nextState);if(oldStructureSignature!==JSON.stringify(Object.values(nextState.structures).map(item=>[item.nodeId,item.ownerId,item.level])))renderer.shadowMap.needsUpdate=shadows;recomputeLegality();rebuildPlacementTargets();
   const attached=(object:THREE.Object3D)=>{for(let current:THREE.Object3D|null=object;current;current=current.parent)if(current===scene)return true;return false;};
   for(let index=windmillPlayers.length-1;index>=0;index--)if(!attached(windmillPlayers[index]!.root)){windmillPlayers[index]!.mixer?.stopAllAction();windmillPlayers.splice(index,1);}
   for(let index=smokeEmitters.length-1;index>=0;index--)if(!attached(smokeEmitters[index]!.parent))smokeEmitters.splice(index,1);
   syncSmoke();
   if(oldRobberId!==runtimeState.robberTileId&&robberGroup){if(!runtimeState.robberTileId)robberGroup.visible=false;const destination=runtimeState.world.tiles[runtimeState.robberTileId];if(destination){const wasVisible=robberGroup.visible;robberGroup.visible=true;const fromX=robberGroup.position.x,fromY=robberGroup.position.y,fromZ=robberGroup.position.z,site=chooseBanditBossSite(runtimeState.world,destination,Object.values(runtimeState.structures),Object.values(runtimeState.roads)),toX=site.x,toY=site.y,toZ=terrainSurfaceHeight(runtimeState.world,toX,toY,[destination.id],runtimeState.structures,placementOptions)+.04,lastRobberMove=[...nextState.events].reverse().find(event=>event.type==='RobberMoved'&&event.targetId===destination.id),theft=lastRobberMove?nextState.events.find(event=>event.type==='ResourceStolen'&&event.sequence>lastRobberMove.sequence&&event.playerId===lastRobberMove.playerId&&event.targetId===destination.id&&event.otherPlayerId):undefined,victimStructures=theft?Object.values(runtimeState.structures).filter(structure=>structure.ownerId===theft.otherPlayerId&&runtimeState.world.nodes[structure.nodeId]?.adjacentTileIds.includes(destination.id)):[],centerX=1.5*destination.q,centerY=Math.sqrt(3)*(destination.r+destination.q/2),village=victimStructures.sort((a,b)=>{const na=runtimeState.world.nodes[a.nodeId]!,nb=runtimeState.world.nodes[b.nodeId]!;return Math.hypot(na.x-centerX,na.y-centerY)-Math.hypot(nb.x-centerX,nb.y-centerY);})[0],node=village?runtimeState.world.nodes[village.nodeId]:undefined;if(!wasVisible||motionPreference.matches||animationPausedRef.current||environmentRef.current.config.reducedMotion){robberGroup.position.set(toX,toY,toZ);robberTile=destination;previousRobberRef.current={world:runtimeState.world,tileId:destination.id};}else{robberAnimations.splice(0,robberAnimations.length,...robberAnimations.filter(item=>item.object!==robberGroup));const priorMove=[...nextState.events].reverse().find(event=>event.type==='RobberMoved'&&event.sequence<(lastRobberMove?.sequence??0));
    const chaseEvent=lastRobberMove&&nextState.events.find(event=>event.type==='KnightChanged'&&event.action==='chaseRobber'&&event.sequence>(priorMove?.sequence??0)&&event.sequence<lastRobberMove.sequence);
    const chase=!!chaseEvent;
    if(chase){
     robberReactionUntil=performance.now()+240;
     const knight=Object.values(nextState.citiesKnights?.knights??{}).find(k=>k.ownerId===lastRobberMove?.playerId&&!k.active&&(chaseEvent?.targetId?k.nodeId===chaseEvent.targetId:nextState.world.nodes[k.nodeId]?.adjacentTileIds.includes(oldRobberId)));
     if(knight)citiesPresentation.evictKnight(knight.id,new THREE.Vector3(fromX,fromY,fromZ));
    }
    const knight=lastRobberMove&&nextState.events.some(event=>event.type==='DevelopmentCardPlayed'&&event.cardType==='knight'&&event.playerId===lastRobberMove.playerId&&event.sequence<lastRobberMove.sequence&&event.sequence>(priorMove?.sequence??0));
    const started=performance.now();let robberDelay=0;
    if(chase&&knight){robberDelay=864;knightTravelUntil=started+1800;}
    if(knight){
     const origin=Object.values(nextState.structures).filter(s=>s.ownerId===lastRobberMove?.playerId)
      .map(s=>({s,node:nextState.world.nodes[s.nodeId]!})).filter(item=>!!item.node)
      .sort((a,b)=>Math.hypot(a.node.x-fromX,a.node.y-fromY)-Math.hypot(b.node.x-fromX,b.node.y-fromY))[0];
     if(origin&&knightArrival){
      const base=new THREE.Vector3(origin.node.x,origin.node.y,buildingBaseHeight(nextState.world,origin.node.id,nextState.structures,placementOptions,origin.s.level)+.04);
      knightArrival.start(new THREE.Vector3(fromX,fromY,fromZ),started,base);
      robberDelay=1200;knightTravelUntil=started+2400;
     }
    }
    if(robberDelay){knightTravelCount++;robberReactionUntil=started+robberDelay+240;knightTravelPlaying=true;knightTravelRef.current?.(true);}
    if(node&&theft)banditCargo?.start(new THREE.Vector3(node.x,node.y,buildingBaseHeight(runtimeState.world,node.id,runtimeState.structures,placementOptions,village!.level)+.12),new THREE.Vector3(toX,toY,toZ+.12),performance.now());robberAnimations.push({object:robberGroup,fromX,fromY,fromZ,toX,toY,toZ,...(node?{viaX:node.x,viaY:node.y,viaZ:buildingBaseHeight(runtimeState.world,node.id,runtimeState.structures,placementOptions,village!.level)+.05}:{}),startedAt:started+robberDelay,duration:node?1150:820});robberTile=destination;robberGroup.name=`RendererOnly:Robber:${destination.id}`;previousRobberRef.current={world:runtimeState.world,tileId:destination.id};}}}
   for(const item of productivityLabels){const tile=runtimeState.world.tiles[item.id];if(!tile)continue;const hasRobber=showRobber&&tile.id===runtimeState.robberTileId;item.element.classList.toggle('world-productivity-label--blocked',hasRobber);item.y=Math.sqrt(3)*(tile.r+tile.q/2)-(hasRobber?.48:0);}
   refreshProjections();refreshPopPositionsRef.current();refreshHover();
   if(diagnostics){const elapsed=performance.now()-started;setLiveStats(previous=>previous?{...previous,reconciliationMs:elapsed}:previous);}
  };

  const minZoom=()=>gallery?.45:Math.max(.1,Math.min(fittedZoom,minimumMapZoom)*.97),maxZoom=()=>gallery?6.5:Math.max(2.5,fittedZoom*3);

  const keys=(event:KeyboardEvent)=>{if(event.key==='+'||event.key==='='){userAdjusted=true;manualViewRef.current=true;camera.zoom=THREE.MathUtils.clamp(camera.zoom*1.12,minZoom(),maxZoom());}if(event.key==='-'){userAdjusted=true;manualViewRef.current=true;camera.zoom=THREE.MathUtils.clamp(camera.zoom/1.12,minZoom(),maxZoom());}if(event.key==='Home'){userAdjusted=false;manualViewRef.current=false;const fit=fittedWorldView(runtimeState.world,root.clientWidth,root.clientHeight,viewConfigRef.current.cameraTilt,viewConfigRef.current.cameraRotation,Object.keys(runtimeState.expansion?.fogTiles??{}),cameraFocusTileIdsRef.current);targetX=viewConfigRef.current.gallery?0:fit.x;targetY=viewConfigRef.current.gallery?0:fit.y;camera.zoom=viewConfigRef.current.gallery?viewConfigRef.current.cameraZoom:fit.zoom;orientCamera();}camera.updateProjectionMatrix();rememberView();refreshHover();};window.addEventListener('keydown',keys);
  let drag=false,lastX=0,lastY=0;const startPan=(event:PointerEvent)=>{if(event.button===2){drag=true;lastX=event.clientX;lastY=event.clientY;}};const pan=(event:PointerEvent)=>{if(!drag)return;userAdjusted=true;manualViewRef.current=true;const rect=renderer.domElement.getBoundingClientRect(),dx=event.clientX-lastX,dy=event.clientY-lastY,scale=17/(renderer.domElement.clientHeight*camera.zoom),cosTilt=Math.max(.25,Math.cos(tilt)),panRotation=viewConfigRef.current.cameraTilt<.5?0:rotation;pointerPositionRef.current={x:event.clientX-rect.left,y:event.clientY-rect.top};targetX+=(-dx*Math.cos(panRotation)-dy*Math.sin(panRotation)/cosTilt)*scale;targetY+=(-dx*Math.sin(panRotation)+dy*Math.cos(panRotation)/cosTilt)*scale;orientCamera();lastX=event.clientX;lastY=event.clientY;rememberView();refreshHover();};const release=(event:PointerEvent)=>{if(!drag)return;drag=false;const rect=renderer.domElement.getBoundingClientRect();pointerPositionRef.current={x:event.clientX-rect.left,y:event.clientY-rect.top};refreshHover();};const cancel=()=>{drag=false;};const context=(event:MouseEvent)=>event.preventDefault();renderer.domElement.addEventListener('pointerdown',startPan);renderer.domElement.addEventListener('pointermove',pan);renderer.domElement.addEventListener('pointerup',release);renderer.domElement.addEventListener('pointercancel',cancel);renderer.domElement.addEventListener('contextmenu',context);
  scene.traverse(object=>{if(object instanceof THREE.Mesh){const list=Array.isArray(object.material)?object.material:[object.material];for(const material of list)if('wireframe' in material)(material as THREE.MeshBasicMaterial).wireframe=wireframe;}});
  let fittedZoom=camera.zoom,minimumMapZoom=fit.zoom,cinematicTime=0,cinematicWasPlaying=false,lastCinematicReport=-Infinity;
  const resize=()=>{const width=root.clientWidth,height=root.clientHeight;if(width<1||height<1)return;const aspect=width/height;const menuShift=cinematicCamera&&!cinematicPathRef.current?aspect*8.5*(aspect<1.25?.10:.18):0;setOrthographicViewport(camera,width,height,menuShift);minimumMapZoom=fittedWorldView(runtimeState.world,width,height,viewConfigRef.current.cameraTilt,viewConfigRef.current.cameraRotation,Object.keys(runtimeState.expansion?.fogTiles??{})).zoom;if(!viewConfigRef.current.gallery&&!userAdjusted){const fit=fittedWorldView(runtimeState.world,width,height,viewConfigRef.current.cameraTilt,viewConfigRef.current.cameraRotation,Object.keys(runtimeState.expansion?.fogTiles??{}),cameraFocusTileIdsRef.current);targetX=fit.x;targetY=fit.y;camera.zoom=fit.zoom*(cinematicCamera?1.08:1);fittedZoom=camera.zoom;orientCamera();}camera.updateProjectionMatrix();constrainView();if(renderer.getSize(new THREE.Vector2()).x!==width||renderer.getSize(new THREE.Vector2()).y!==height)renderer.setSize(width,height);updateOcean();refreshProjections();refreshHover();};const observer=new ResizeObserver(resize);observer.observe(root);window.visualViewport?.addEventListener('resize',resize);document.addEventListener('fullscreenchange',resize);document.addEventListener('visibilitychange',resize);resize();updateViewConfigRef.current=()=>{const config=viewConfigRef.current;rotation=THREE.MathUtils.degToRad(config.cameraRotation);tilt=THREE.MathUtils.degToRad(config.cameraTilt);minimumMapZoom=fittedWorldView(runtimeState.world,root.clientWidth,root.clientHeight,config.cameraTilt,config.cameraRotation,Object.keys(runtimeState.expansion?.fogTiles??{})).zoom;if(!userAdjusted){const fit=fittedWorldView(runtimeState.world,root.clientWidth,root.clientHeight,config.cameraTilt,config.cameraRotation,Object.keys(runtimeState.expansion?.fogTiles??{}),cameraFocusTileIdsRef.current);targetX=config.gallery?0:fit.x;targetY=config.gallery?0:fit.y;camera.zoom=config.gallery?config.cameraZoom:fit.zoom*(cinematicCamera?1.08:1);fittedZoom=camera.zoom;}orientCamera();camera.updateProjectionMatrix();rememberView();refreshHover();};const initializationMs=performance.now()-initializationStarted,estimatedTextureMemoryBytes=()=>materialRuntime.textureMemoryBytes()+worldLayer.materialRuntime.textureMemoryBytes()+((backgroundTexture.image as HTMLCanvasElement).width*(backgroundTexture.image as HTMLCanvasElement).height*4),projectionView=new THREE.Matrix4(),animationFrustum=new THREE.Frustum(),cursorPlane=new THREE.Plane(new THREE.Vector3(0,0,1),0),cursorWorldPoint=new THREE.Vector3(),boatProjectionPoint=new THREE.Vector3();const adaptiveController=new AdaptiveResolution();let adaptiveActive=false;const environmentClock=new EnvironmentClock();let shadowResolution=3072;let waveBearing=normalizeBearing(90-oceanSettings.waves.direction*180/Math.PI),lastShadowUpdate=-Infinity,lastSolarKey='',lastAtmosphereReport=-Infinity,lastEnvironmentReport=-Infinity,rotorSpeed=1;let windTravelDirection=oceanSettings.waves.direction,oceanTime=0,frame=0,statFrames=0,lastStatsTime=performance.now(),lastAnimationTime=performance.now(),vesselAccumulator=0,initialStatsReported=false,cpuRenderTimes:number[]=[],animationCpuTimes:number[]=[];const draw=()=>{frame=requestAnimationFrame(draw);if(contextLostRef.current)return;try{const now=performance.now(),frameElapsed=Math.max(0,(now-lastAnimationTime)/1000),delta=Math.min(.1,frameElapsed);lastAnimationTime=now;merchantTrains?.update(now,motionPreference.matches||animationPausedRef.current);tradePresentation?.update(now,motionPreference.matches||animationPausedRef.current);pirateLair?.update(delta,motionPreference.matches||animationPausedRef.current);citiesPresentation.update(delta,motionPreference.matches||animationPausedRef.current,oceanTime,oceanSurface?.sampleHeight,reducedBuildings,camera.zoom/Math.max(.001,fittedZoom));navalLandmarks.update(delta,motionPreference.matches||animationPausedRef.current,windTravelDirection);if(!animationPausedRef.current&&!motionPreference.matches)oceanTime+=delta*(environmentRef.current.config.reducedMotion?.15:1)*environmentRef.current.config.speed;if(zoomTarget!==null){
   camera.zoom=motionPreference.matches||environmentRef.current.config.reducedMotion?zoomTarget:smoothCameraZoom(camera.zoom,zoomTarget,frameElapsed);
   const settled=camera.zoom===zoomTarget;
   if(settled)zoomTarget=null;
   camera.updateProjectionMatrix();constrainView();
   if(now-lastZoomRefresh>=80||settled){rememberView();refreshHover();lastZoomRefresh=now;}
  }
  if(cameraTravel){
   const travel=cameraTravel,progress=motionPreference.matches||environmentRef.current.config.reducedMotion?1:Math.min(1,(now-travel.start)/travel.duration);
   applyCamera(interpolateCamera(travel.from,travel.to,progress));
   constrainView();
   if(now-travel.lastRefresh>=80||progress>=1){
    rememberView();refreshHover();travel.lastRefresh=now;
   }
   if(progress>=1){cameraTravel=null;travel.complete?.();}
  }
  if(cinematicCamera){
   const path=cinematicPathRef.current;
   let x:number,y:number,angle:number,lean:number;
   if(path?.keyframes.length){
    if(path.playing&&!cinematicWasPlaying)cinematicTime=path.position*Math.max(1,path.duration);
    cinematicWasPlaying=path.playing;
    if(path.playing&&!animationPausedRef.current&&!motionPreference.matches)cinematicTime+=delta;
    const progress=path.playing?((cinematicTime/Math.max(1,path.duration))%2):Math.max(0,Math.min(1,path.position));
    const t=progress>1?2-progress:progress;if(path.playing&&now-lastCinematicReport>100){cinematicPositionRef.current?.(t);lastCinematicReport=now;}
    const scaled=t*(path.keyframes.length-1),i=Math.min(path.keyframes.length-1,Math.floor(scaled)),a=path.keyframes[i]!,b=path.keyframes[Math.min(i+1,path.keyframes.length-1)]!,f=THREE.MathUtils.smoothstep(scaled-i,0,1),mix=THREE.MathUtils.lerp;
    x=targetX+mix(a.x,b.x,f);y=targetY+mix(a.y,b.y,f);angle=THREE.MathUtils.degToRad(mix(a.rotation,b.rotation,f));lean=THREE.MathUtils.degToRad(mix(a.tilt,b.tilt,f));
    const fit=fittedZoom*mix(a.zoom,b.zoom,f);if(Math.abs(camera.zoom-fit)>.0001){camera.zoom=fit;camera.updateProjectionMatrix();}
   }else{
    const t=oceanTime*.22;angle=rotation+Math.sin(t*.7)*.10;lean=tilt+Math.sin(t*.53)*.035;x=targetX+Math.sin(t)*.55;y=targetY+Math.sin(t*.67)*.38;
   }
   camera.up.set(0,0,1);
   camera.position.set(x+Math.sin(angle)*Math.sin(lean)*distance,y-Math.cos(angle)*Math.sin(lean)*distance,Math.cos(lean)*distance);
   camera.lookAt(x,y,0);
  }
  if(ambientOrbitRef.current&&!motionPreference.matches&&!animationPausedRef.current&&!environmentRef.current.config.reducedMotion){
   rotation+=Math.min(delta,.1)*.025;
   setCameraBearing(normalizeBearing(Math.round(-rotation*180/Math.PI)));
   camera.up.set(tilt<Math.PI/360?-Math.sin(rotation):0,tilt<Math.PI/360?Math.cos(rotation):0,tilt<Math.PI/360?0:1);
   camera.position.set(targetX+Math.sin(rotation)*Math.sin(tilt)*distance,targetY-Math.cos(rotation)*Math.sin(tilt)*distance,Math.cos(tilt)*distance);
   camera.lookAt(targetX,targetY,0);
  }
  const envControl=environmentRef.current,envConfig=envControl.config;
  if(envControl.time!==undefined)environmentClock.seek(envControl.time);else environmentClock.advance(delta,envConfig,envControl.paused||animationPausedRef.current||motionPreference.matches);
  const env=sampleEnvironment(environmentClock.time,envConfig);
  const lightingMode=envConfig.lightingScene==='live'?worldLightingRef.current:'dayNight';
  if(lightingMode&&(runtimeState.worldClock||envConfig.lightingScene!=='live')){
   const target=envConfig.lightingScene==='live'?worldClockReading(runtimeState.worldClock!).phase:LIGHTING_SCENE_PHASE[envConfig.lightingScene];
   if(clockPhaseRef.current===undefined)clockPhaseRef.current=target;
   const difference=((target-clockPhaseRef.current+1.5)%1)-.5;
   clockPhaseRef.current=(clockPhaseRef.current+difference*(1-Math.exp(-delta*3))+1)%1;
   Object.assign(env,worldSolarLighting(clockPhaseRef.current,lightingMode));
  }
  const reading=runtimeState.worldClock?worldClockReading(runtimeState.worldClock):{day:1,phase:0};
  const weatherTime=lightingMode?reading.day-1+reading.phase:environmentClock.time/90;
  const weatherSeed=gallery&&oceanLab?envConfig.seed:runtimeState.seed;
  const sampleWeather=(x:number,y:number)=>sampleAtmosphere(weatherSeed,{x,y},weatherTime,envConfig.weatherMode);
  const weather=sampleWeather(0,0);
  if(weatherField&&tryWeatherPresentation('field update',()=>{weatherField!.update(weatherTime,envConfig.weatherMode,weatherSeed);return true;})===null){
   rainPresentation?.dispose();rainPresentation=null;weatherField.dispose();weatherField=null;
  }
  const targetWeather={cover:weather.cloudCoverage,darkness:weather.cloudDarkness,rain:weather.precipitationIntensity,wind:weather.windSpeed};
  if(!weatherVisual)weatherVisual={...targetWeather};
  const weatherBlend=1-Math.exp(-Math.max(0,delta)/3);
  for(const key of ['cover','darkness','rain','wind'] as const)weatherVisual[key]=THREE.MathUtils.lerp(weatherVisual[key],targetWeather[key],weatherBlend);
  const weatherWind=Math.max(0,Math.min(1.6,weatherVisual.wind*(.75+.25*env.windIntensity/.72)));
  env.windIntensity=weatherWind;
  env.windVelocity.x*=weatherWind/Math.max(.001,env.baseWind+env.gust);
  env.windVelocity.y*=weatherWind/Math.max(.001,env.baseWind+env.gust);
  env.sunIntensity*=1-weatherVisual.darkness*.38;
  env.ambientIntensity*=1-weatherVisual.darkness*.12;
  const moonlight=lightingMode==='dayNight'&&runtimeState.worldClock?worldMoonLighting(clockPhaseRef.current??0):null;
  moon.intensity=moonlight?.intensity??0;
  if(moonlight)moon.position.set(moonlight.direction.x*22,moonlight.direction.y*22,moonlight.direction.z*22);
  const lanternStrength=lightingMode==='dayNight'?THREE.MathUtils.clamp((12-env.solarElevation)/25,0,1):0;
  const nextBuildingDetail=reducedAssetDetail(camera.zoom,reducedBuildings);if(nextBuildingDetail!==reducedBuildings){reducedBuildings=nextBuildingDetail;for(const structure of Object.values(runtimeState.structures)){const object=buildingRegistry.get(structure.nodeId);if(object)setAssetDetail(object,reducedBuildings);}}
  const nextJoinery=showJoinery?camera.zoom>1.9:camera.zoom>2.25;
  if(nextJoinery!==showJoinery){showJoinery=nextJoinery;for(const trim of joineryMeshes)trim.visible=showJoinery;}
  portLanterns.update(lanternStrength);for(const group of portLampGroups)group.visible=lanternStrength>.015;
  buildingWindows.update(lanternStrength);for(const windows of windowMeshes)windows.visible=lanternStrength>.015;
  if(viewSampleRef.current&&now-lastViewSample>500){viewSampleRef.current({x:targetX,y:targetY,zoom:camera.zoom,bearing:rotation});lastViewSample=now;}
  if(atmosphereSampleRef.current&&now-lastAtmosphereReport>500){
   const radius=Math.max(.6,2.2/Math.max(.4,camera.zoom)),samples=[sampleWeather(targetX,targetY),sampleWeather(targetX+radius,targetY),sampleWeather(targetX-radius,targetY),sampleWeather(targetX,targetY+radius),sampleWeather(targetX,targetY-radius)];
   const local={...samples[0]!};
   for(const key of ['precipitationIntensity','cloudCoverage','stormIntensity','visibility','temperature'] as const)local[key]=samples.reduce((sum,s)=>sum+s[key],0)/samples.length;
   local.precipitation=local.precipitationIntensity<.01?'none':local.temperature<0?'snow':'rain';
   const phase=envConfig.lightingScene!=='live'?LIGHTING_SCENE_PHASE[envConfig.lightingScene]:lightingMode==='dayNight'&&runtimeState.worldClock?clockPhaseRef.current??reading.phase:env.phase;
   atmosphereSampleRef.current(local,phase);lastAtmosphereReport=now;
  }
  if(environmentCallback.current&&now-lastEnvironmentReport>250){environmentCallback.current(env);lastEnvironmentReport=now;}
  const quality=qualityRef.current,baseProfile=quality?graphicsProfile(quality,oceanSettings.quality):touchDevice?graphicsProfile('custom',oceanSettings.quality):null;
  landscapeDetails.setQuality(quality);settlementWildlife.setQuality(quality,wildlifeDensityRef.current);
  const profile=baseProfile&&touchDevice?touchGraphicsProfile(baseProfile):baseProfile;
  if(profile){
   if(adaptiveRef.current!==adaptiveActive){adaptiveController.reset();adaptiveActive=adaptiveRef.current;}
   const adaptiveScale=adaptiveActive?adaptiveController.update(frameElapsed):1;
   const ratio=graphicsPixelRatio(devicePixelRatio,profile)*adaptiveScale;
   if(Math.abs(renderer.getPixelRatio()-ratio)>.001)renderer.setPixelRatio(ratio);
  }
  if(envControl.enabled){
   const artLight=paintover?THREE.MathUtils.smoothstep(env.solarElevation,8,42)*(1-weatherVisual.darkness*.72):0;
   windTravelDirection=boardAngleFromBearing(env.windTravel);
   waveBearing=respondBearing(waveBearing,env.windTravel,delta,45);
   const direction=boardAngleFromBearing(waveBearing);
   oceanSettings.waves.direction=direction;
   const waveAmplitude=configuredWaveAmplitude*(.35+.65*env.windIntensity/.72);oceanSettings.waves.amplitude=waveAmplitude;
   const waveCount=Math.max(1,Math.min(5,Math.round(configuredWaveCount+1.8*(env.windIntensity-.65))));
   oceanSettings.waves.count=waveCount;oceanSettings.waves.wavelength=THREE.MathUtils.clamp(configuredWaveLength*(1.22-.28*env.windIntensity),.4,3);oceanSettings.waves.speed=configuredWaveSpeed*(.55+.45*env.windIntensity/.72);
   if(oceanSurface){oceanSurface.settings.waves.direction=direction;oceanSurface.settings.waves.amplitude=waveAmplitude;oceanSurface.uniforms.uDirection.value=direction;oceanSurface.uniforms.uAmplitude.value=waveAmplitude;oceanSurface.uniforms.uWaveCount.value=waveCount;oceanSurface.uniforms.uLength.value=oceanSettings.waves.wavelength;oceanSurface.uniforms.uSpeed.value=oceanSettings.waves.speed;}
   sun.position.set(env.sunDirection.x*22,env.sunDirection.y*22,env.sunDirection.z*22);sun.color.set(env.sunColor).lerp(paintoverKey,artLight*.54);
   sun.intensity=env.sunIntensity*(1+artLight*.12);
   sun.shadow.intensity=THREE.MathUtils.lerp(envConfig.shadowStrength,Math.max(.44,envConfig.shadowStrength),artLight);
   const desiredShadow=profile?.shadowResolution??envConfig.shadowResolution;
   if(shadowResolution!==desiredShadow){shadowResolution=desiredShadow;sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(shadowResolution,shadowResolution);renderer.shadowMap.needsUpdate=true;}
   hemisphere.color.set(env.skyColor).lerp(paintoverSky,artLight*.45);
   hemisphere.groundColor.set(env.groundColor).lerp(paintoverGround,artLight*.55);
   hemisphere.intensity=env.ambientIntensity*(1-artLight*.08);
   const solarKey=env.solarBearing.toFixed(2)+'/'+env.solarElevation.toFixed(2);
   if(renderer.shadowMap.enabled&&solarKey!==lastSolarKey&&now-lastShadowUpdate>=1000/(profile?.shadowHz??envConfig.shadowHz)){renderer.shadowMap.needsUpdate=true;lastShadowUpdate=now;lastSolarKey=solarKey;}
   oceanSurface?.update(oceanTime,0,showBoundariesRef.current,moonlight&&moonlight.intensity>0?moonlight.direction:env.sunDirection,moonlight&&moonlight.intensity>0?moonlight.color:sun.color,moonlight&&moonlight.intensity>0?moonlight.intensity:env.sunIntensity/1.65,windTravelDirection,env.windIntensity/.72);
  }else{windTravelDirection=oceanSettings.waves.direction;oceanSurface?.update(oceanTime,THREE.MathUtils.degToRad(lightingConfigRef.current.sunDirection),showBoundariesRef.current);}
  const windIntensity=envControl.enabled?env.windIntensity:oceanSettings.windIntensity;
  const motionEnabled=!animationPausedRef.current&&!motionPreference.matches&&!environmentRef.current.config.reducedMotion;
  productionFeedback.update(productionRef.current, runtimeState.expansion?.fogTiles ? concealedProductionTiles : null,now,motionEnabled);
  worldLayer.wetness.update(weatherField,delta);
  roofSurface.update(weather.precipitation==='rain'?weather.precipitationIntensity:0,delta);
  roofRunoff.update(environmentClock.time,delta,windTravelDirection,(x,y)=>{
   const local=sampleWeather(x,y);
   return local.precipitation==='rain'?local.precipitationIntensity:0;
  },motionEnabled);
  terrainInteraction.update(now/1000,motionEnabled);
  groundDisturbance.update(now/1000,windTravelDirection,windIntensity,motionEnabled);
  pastureLayer.updateGrass(environmentClock.time,windTravelDirection,motionEnabled?windIntensity:0,terrainInteraction.vegetation.value);
  oceanSurface?.setPointerWakes([],terrainInteraction.ripples.value);
  const wakeTime=now/1000;
  pruneWakePoints(pointerWakePoints,wakeTime,oceanSettings.wakeLifetime);
  pointerWake.mesh.visible=motionEnabled&&pointerWakePoints.length>1;
  if(pointerWake.mesh.visible&&pointerWakeTravel){
   pointerWake.update(pointerWakePoints,wakeTime,oceanSettings.wakeLifetime,oceanSettings.wakeIntensity,(x,y)=>isNavigablePoint(navigableWater,{x,y},.01),pointerWakeTravel,(x,y)=>oceanSurface?.sampleHeight(x,y,oceanTime)??0);
  }
  desertDust.update(environmentClock.time,windTravelDirection,motionEnabled?windIntensity:0);
  river?.update(environmentClock.time,motionEnabled);
  fireflies.update(environmentClock.time,lightingMode==='dayNight'?THREE.MathUtils.clamp(1-env.sunIntensity/1.65,0,1):0,windTravelDirection,motionEnabled);
  pierWater?.update(oceanTime,windTravelDirection,(x,y,t)=>oceanSurface?.sampleHeight(x,y,t)??0);
  const wildlifeStimulus=terrainInteraction.wildlifeStimulus(now/1000);
  meadowWildlife.update(environmentClock.time,motionEnabled,wildlifeStimulus);
  woodlandBirds.update(environmentClock.time,lightingMode==='dayNight'?THREE.MathUtils.clamp(env.sunIntensity/1.65,0,1):1,motionEnabled,
   wildlifeDensityRef.current*(quality==='low'?.4:quality==='medium'?.7:1),wildlifeStimulus);
  shoreDucks.update(environmentClock.time,motionEnabled,(x,y)=>oceanSurface?.sampleHeight(x,y,oceanTime)??0,
   wildlifeDensityRef.current*(quality==='low'?.4:quality==='medium'?.7:1));
  settlementWildlife.update(environmentClock.time,motionEnabled,wildlifeStimulus);
  butterflies.update(environmentClock.time,lightingMode==='dayNight'?THREE.MathUtils.clamp(env.sunIntensity/1.65,0,1):1,motionEnabled);
  if(driftingClouds&&tryWeatherPresentation('cloud update',()=>{
   driftingClouds!.update(delta,windTravelDirection,windIntensity,camera,pointerPositionRef.current,root.clientWidth,root.clientHeight,animationPausedRef.current||motionPreference.matches||envConfig.reducedMotion,lightingMode==='dayNight'?THREE.MathUtils.clamp(1-env.sunIntensity/1.65,0,1):0,sun.position,weatherVisual!.cover,weatherVisual!.darkness,sampleWeather,envConfig.lightningIntensity??1);return true;
  })===null){rainPresentation?.dispose();rainPresentation=null;driftingClouds.dispose();driftingClouds=null;}
  if(rainPresentation&&tryWeatherPresentation('rain update',()=>{
   rainPresentation!.update(environmentClock.time,weatherField?.hasPrecipitation?1:0,windTravelDirection,weatherWind);return true;
  })===null){rainPresentation.dispose();rainPresentation=null;}
  banditCargo?.update(now,animationPausedRef.current||motionPreference.matches);
  const actorMotion=robberAnimations.find(item=>item.object===robberGroup),actorProgress=actorMotion?THREE.MathUtils.clamp((now-actorMotion.startedAt)/actorMotion.duration,0,1):0;
  const lift=actorMotion&&actorProgress<.23?actorProgress/.23:undefined;
  const place=actorMotion&&actorProgress>.82?(actorProgress-.82)/.18:undefined;
  const actorGesture=now<robberReactionUntil?'Surprise':lift!==undefined?'Lift':place!==undefined?'Place':undefined;
  const gesture=actorGesture==='Lift'?lift:actorGesture==='Place'?place:undefined;
  const handBlend=gesture===undefined?0:Math.sin(Math.PI*gesture);
  banditActor?.update(delta,!!actorMotion,animationPausedRef.current||motionPreference.matches,robberDragging,actorGesture,camera.zoom/Math.max(.001,fittedZoom),handBlend,gesture);
  const knightSoundActive=now<knightTravelUntil&&!animationPausedRef.current&&!motionPreference.matches;
  if(knightSoundActive!==knightTravelPlaying){knightTravelPlaying=knightSoundActive;knightTravelRef.current?.(knightSoundActive);}
  knightArrival?.update(now,delta,animationPausedRef.current||motionPreference.matches);
  if(hideout){
   hideout.update(now/1000,windIntensity/.72,animationPausedRef.current||motionPreference.matches,lightingMode==='dayNight'?THREE.MathUtils.clamp(1-env.sunIntensity/1.65,0,1):0);
  }
  if(showInfrastructure)wonderLandmarks.update(environmentClock.time,lightingMode==='dayNight'?THREE.MathUtils.clamp(1-env.sunIntensity/1.65,0,1):0,camera.zoom,animationPausedRef.current||motionPreference.matches,windIntensity/.72);
  const fishPaused=animationPausedRef.current||motionPreference.matches||environmentRef.current.config.reducedMotion;
  let fishPointer:{x:number;y:number}|null=null;
  if(pointerPositionRef.current&&!fishPaused){
   const p=pointerPositionRef.current,rect=renderer.domElement.getBoundingClientRect();
   pointer.set(p.x/rect.width*2-1,1-p.y/rect.height*2);raycaster.setFromCamera(pointer,camera);
   const hit=raycaster.ray.intersectPlane(cursorPlane,fishPointerWorld);if(hit)fishPointer={x:hit.x,y:hit.y};
  }
  aquaticShoals.update(delta,oceanTime,fishPaused,(x,y)=>oceanSurface?.sampleHeight(x,y,oceanTime)??0,fishPointer);
  oceanWildlife?.update(delta,camera,(x,y)=>oceanSurface?.sampleHeight(x,y,oceanTime)??0,fishPaused);
  rotorSpeed+=(Math.max(.03,windIntensity/.72)-rotorSpeed)*(1-Math.exp(-delta/3));const animationStarted=performance.now();if(animationPausedRef.current||motionPreference.matches)pastureLayer.update?.(now/1000,null,showRobber?runtimeState.robberTileId:undefined,undefined,true);farmlandLayer.update(environmentClock.time,windTravelDirection,motionEnabled?windIntensity:0,camera.zoom,terrainInteraction.vegetation);if(!animationPausedRef.current&&!motionPreference.matches){if(showInfrastructure)settlementActivity.update(runtimeState,now/1000,targetX,targetY,camera.zoom,qualityRef.current);economicActors.update(runtimeState,now/1000);tradeCaravans.update(runtimeState,now/1000);let pastureCursor:{x:number;y:number}|null=null;const pointerPosition=pointerPositionRef.current;if(pointerPosition){const rect=renderer.domElement.getBoundingClientRect();pointer.set(pointerPosition.x/rect.width*2-1,-pointerPosition.y/rect.height*2+1);raycaster.setFromCamera(pointer,camera);const hit=raycaster.ray.intersectPlane(cursorPlane,cursorWorldPoint);if(hit)pastureCursor={x:hit.x,y:hit.y};}pastureLayer.update?.(now/1000,pastureCursor,showRobber?runtimeState.robberTileId:undefined,()=>sheepFleeRef.current?.());for(const farmer of farmers){if(runtimeState.expansion?.fogTiles?.[farmer.tileId]||runtimeState.robberTileId===farmer.tileId&&!farmer.route)continue;if(farmer.route&&farmer.route.length>1){if(now<farmer.hiddenUntil)continue;farmer.group.visible=true;let budget=farmer.speed*delta;while(budget>0&&farmer.segment<farmer.route.length-1){const from=farmer.route[farmer.segment]!,to=farmer.route[farmer.segment+1]!,length=Math.hypot(to.x-from.x,to.y-from.y),remaining=length-farmer.progress,step=Math.min(budget,remaining);farmer.progress+=step;budget-=step;const t=length?farmer.progress/length:1;farmer.group.position.set(THREE.MathUtils.lerp(from.x,to.x,t),THREE.MathUtils.lerp(from.y,to.y,t),sampleTerrainHeight(runtimeState.world,THREE.MathUtils.lerp(from.x,to.x,t),THREE.MathUtils.lerp(from.y,to.y,t))+.035);farmer.group.rotation.z=Math.atan2(to.y-from.y,to.x-from.x);if(farmer.progress>=length){farmer.segment++;farmer.progress=0;}}if(farmer.segment>=farmer.route.length-1){farmer.route.reverse();farmer.segment=0;farmer.progress=0;farmer.group.visible=false;farmer.hiddenUntil=now+(5+farmer.random()*10)*1000;}}else{const tile=runtimeState.world.tiles[farmer.tileId],center=tile?{x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)}:null;if(center){const time=now/1000;if(time>=farmer.nextPauseAt){farmer.pauseUntil=time+2+farmer.pauseRandom()*1.5;farmer.nextPauseAt=farmer.pauseUntil+3+farmer.pauseRandom()*2;}const cursorDistance=pastureCursor?Math.hypot(farmer.agent.x-pastureCursor.x,farmer.agent.y-pastureCursor.y):Infinity,flee=cursorDistance<1.05,baseSpeed=farmer.agent.speed,localX=farmer.agent.x-center.x,localY=farmer.agent.y-center.y,edge=Math.sqrt(3)*Math.abs(localX)+Math.abs(localY);if(flee){const awayHeading=cursorDistance>.001?Math.atan2(farmer.agent.y-pastureCursor!.y,farmer.agent.x-pastureCursor!.x):farmer.agent.heading+Math.PI;farmer.agent.heading=awayHeading;farmer.agent.targetHeading=awayHeading;farmer.agent.nextTurnAt=time+.65;farmer.pauseUntil=time;farmer.sprintUntil=time+1.1;}else if(edge>Math.sqrt(3)*.66){farmer.agent.targetHeading=Math.atan2(-localY,-localX);farmer.agent.nextTurnAt=time+.5;}farmer.agent.speed=time<farmer.sprintUntil?Math.min(baseSpeed*2.2,.22):baseSpeed;if(time>=farmer.pauseUntil||flee)advanceForwardMotionAgent(farmer.agent,delta,time,(x,y)=>{const nextX=x-center.x,nextY=y-center.y;if(Math.sqrt(3)*Math.abs(nextX)+Math.abs(nextY)>Math.sqrt(3)*.79)return false;return !nearOtherTileCenter(runtimeState.world,farmer.tileId,x,y);});farmer.agent.speed=baseSpeed;}farmer.group.position.set(farmer.agent.x,farmer.agent.y,sampleTerrainHeight(runtimeState.world,farmer.agent.x,farmer.agent.y)+.015);farmer.group.rotation.z=farmer.agent.heading;farmer.group.visible=true;}}for(const [key,marker] of targetObjects){if(key.startsWith('node:')&&marker instanceof THREE.Mesh&&key!==hoveredKey)marker.scale.setScalar(animationPausedRef.current||motionPreference.matches?1:1+.08*Math.sin(now*.004));}for(const flow of roadHintFlows){for(const [index,dot] of flow.dots.entries()){const t=.025+((now/1000*.11+index*.18+flow.phase)%1)*.95,x=THREE.MathUtils.lerp(flow.from.x,flow.to.x,t),y=THREE.MathUtils.lerp(flow.from.y,flow.to.y,t),z=roadSurfaceHeight(runtimeState.world,flow.connectionId,t,runtimeState.structures,placementOptions)+ROAD_ART.surfaceLift+.025;dot.outline.position.set(x,y,z);dot.core.position.set(x,y,z+.002);const pulse=animationPausedRef.current||motionPreference.matches?1:1+.12*Math.sin(now*.004+index*.8);dot.core.scale.setScalar(pulse);}}for(const flow of roadNetworkFlows){for(const [index,dot] of flow.dots.entries()){const t=.025+((now/1000*.11+index*.18+flow.phase)%1)*.95,x=THREE.MathUtils.lerp(flow.from.x,flow.to.x,t),y=THREE.MathUtils.lerp(flow.from.y,flow.to.y,t),z=flow.kind==='ship'?-.10:roadSurfaceHeight(runtimeState.world,flow.connectionId,t,runtimeState.structures,placementOptions)+ROAD_ART.surfaceLift+.025;dot.outline.position.set(x,y,z);dot.core.position.set(x,y,z+.002);}}camera.updateMatrixWorld();
  vesselAccumulator=advanceNavigationTime(vesselAccumulator,frameElapsed,(dt,remaining)=>{
   const seconds=now/1000-remaining,ports:NavigationObstacle[]=[...portShips.entries()].map(([id,ship])=>({x:ship.position.x,y:ship.position.y,radius:.5,id:`port:${id}`}));
   stepNavigationFleet(navigableWater,roamingBoats.map(boat=>boat.pilot),ports,windTravelDirection,seconds,dt,CLASSIC_SAILBOAT,Math.max(.12,windIntensity));
  });
  windGustLayer?.update(environmentClock.time,windTravelDirection,windIntensity,!motionEnabled);
  forestLayer.updateWind(environmentClock.time,windTravelDirection,!motionEnabled,windIntensity,camera.zoom,terrainInteraction.vegetation);
  navigationDebug?.update(now/1000,windTravelDirection);
  for(const boat of roamingBoats){
   const seconds=now/1000;
   boat.group.position.set(boat.pilot.motion.x,boat.pilot.motion.y,-.08);boat.group.rotation.z=boat.pilot.motion.heading+Math.PI/2;
   const targetPose=sampleVesselBuoyancy(boat.pilot.motion.x,boat.pilot.motion.y,boat.pilot.motion.heading,oceanTime,oceanSettings.waves,visualHullConfig(boat.group),oceanSurface?.sampleHeight);
   const pose=smoothBuoyancy(boat.pose??{heave:0,pitch:0,roll:0},targetPose,delta,CLASSIC_SAILBOAT.buoyancyDamping);boat.pose=pose;
   boat.group.position.z=-.18;boat.water.position.z=pose.heave*oceanSettings.buoyancy;boat.water.rotation.x=-pose.pitch*oceanSettings.buoyancy;boat.water.rotation.y=-pose.roll*oceanSettings.buoyancy;
   const apparentX=Math.cos(windTravelDirection)*windIntensity-boat.pilot.motion.velocityX,apparentY=Math.sin(windTravelDirection)*windIntensity-boat.pilot.motion.velocityY,apparentHeading=Math.atan2(apparentY,apparentX),relativeApparent=((apparentHeading-boat.pilot.motion.heading+Math.PI*3)%(Math.PI*2))-Math.PI,sailTarget=THREE.MathUtils.clamp(relativeApparent*.46,-1.18,1.18);for(const [index,sail] of boat.sails.entries()){const target=(index%2?-1:1)*sailTarget*(.94-index*.08);sail.rotation.y+=(target-sail.rotation.y)*(1-Math.exp(-2.2*Math.max(0,delta)));}
   const motion=boat.pilot.motion,trail=wakeTravelOrigin(motion,.38),speed=trail.speed,travelHeading=trail.heading,wakeX=trail.x,wakeY=trail.y;
   pruneWakePoints(boat.wakePoints,oceanTime,oceanSettings.wakeLifetime);
   if(speed>.015)appendWakePoint(boat.wakePoints,{x:wakeX,y:wakeY,time:oceanTime,speed,heading:travelHeading},96,oceanSettings.wakeLifetime,Math.max(.012,oceanSettings.wakeLifetime*CLASSIC_SAILBOAT.maxSpeed/94));
   boat.wake.update(boat.wakePoints,oceanTime,oceanSettings.wakeLifetime,oceanSettings.wakeIntensity,(x,y)=>isNavigablePoint(navigableWater,{x,y},.04),{x:motion.x,y:motion.y,heading:travelHeading});

  }
  oceanSurface?.setVessels(roamingBoats.map(b=>({x:b.pilot.motion.x,y:b.pilot.motion.y,heading:b.pilot.motion.heading,travelHeading:Math.atan2(b.pilot.motion.velocityY,b.pilot.motion.velocityX),speed:Math.hypot(b.pilot.motion.velocityX,b.pilot.motion.velocityY),wake:b.wakePoints})),oceanTime);
  fogCover?.update(animationPausedRef.current||motionPreference.matches?0:environmentClock.time,windTravelDirection);
  if(departingFog){
   const elapsed=animationPausedRef.current?1700:now-revealStarted;
   const rise=Math.min(1,elapsed/850),fade=THREE.MathUtils.smoothstep(elapsed,850,1650);
   if(rise<1||departingFog.group.visible){
    resourceRise?.update(rise);
    fogColor.update(THREE.MathUtils.clamp((elapsed-250)/1150,0,1));
    for(const item of risingGold)item.object.position.z=item.z-.72*(1-rise)**3;
    for(const label of revealLabels)label.style.opacity=String(MAP_INDICATOR_OPACITY*THREE.MathUtils.smoothstep(elapsed,550,950));
    departingFog.setOpacity(1-fade);departingFog.update(environmentClock.time,windTravelDirection);
    departingFog.group.visible=fade<1;
    if(fade>=1)resourceRise?.restore();
   }
  }
  goldFields.update(now/1000);
  for(const [ship,regroup] of regroupingShips){
   const t=Math.min(1,(now-regroup.startedAt)/1800);
   if(t>=1||motionPreference.matches||animationPausedRef.current){
    ship.position.copy(regroup.position);ship.rotation.z=regroup.rotation;regroupingShips.delete(ship);continue;
   }
   const movement=Math.sin(t*Math.PI)**2;
   ship.position.copy(regroup.position);
   ship.position.x+=regroup.axis.x*movement*.12;
   ship.position.y+=regroup.axis.y*movement*.12;
   ship.rotation.z=regroup.rotation+Math.sin(t*Math.PI*2)*movement*.09;
  }
  for(const [ship,sinking] of sinkingShips){
   const presentation=encounters.sample(sinking.encounterId,now);
   const elapsed=presentation?.elapsed??8000,t=presentation?.sinkingProgress??1;
   if(elapsed>=8000||motionPreference.matches||animationPausedRef.current){scene.remove(ship,sinking.debris);combustion.release(sinking.effect);waterDisturbances.release(sinking.water);sinking.wear.dispose();sinkingShips.delete(ship);continue;}
   if(t>=1)scene.remove(ship);
   sinking.effect.group.visible=elapsed<3200;
   sinking.effect.group.position.copy(sinking.position);
   combustion.update(sinking.effect,elapsed/1000,windTravelDirection);
   sinking.water.group.position.set(sinking.position.x,sinking.position.y,-.12+(oceanSurface?.sampleHeight(sinking.position.x,sinking.position.y,oceanTime)??0));
   waterDisturbances.update(sinking.water,(elapsed-650)/1000);
   sinking.debris.scale.setScalar(1-THREE.MathUtils.smoothstep(elapsed,6000,8000));
   const flood=THREE.MathUtils.smoothstep(t,.12,1);
   sinking.wear.setDamage(flood);
   ship.position.copy(sinking.position);ship.position.z-=flood*flood*.9;
   ship.rotation.copy(sinking.rotation);
   ship.rotateY(sinking.side*flood*(.55+(Number(sinking.encounterId.split(':')[1])%3)*.12));
   const trim=Number(sinking.encounterId.split(':')[1])%2===0?1:-1;
   ship.rotateX(trim*flood*.58+Math.sin(t*12)*.035*(1-t));
   for(const [index,piece] of sinking.pieces.entries()){
    const spread=THREE.MathUtils.smoothstep(t,.12,.8),angle=index*2.399+sinking.side;
    piece.visible=t>.12;
    const drift=Math.max(0,elapsed-2600)/1000*.035;
    const x=sinking.position.x+Math.cos(angle)*spread*.45+Math.cos(windTravelDirection)*drift;
    const y=sinking.position.y+Math.sin(angle)*spread*.45+Math.sin(windTravelDirection)*drift;
    const waterHeight=(px:number,py:number)=>oceanSurface?.sampleHeight(px,py,oceanTime)??0;
    const height=waterHeight(x,y),slopeX=(waterHeight(x+.04,y)-height)/.04,slopeY=(waterHeight(x,y+.04)-height)/.04;
    piece.position.set(x,y,-.12+height);
    piece.rotation.set(slopeY+Math.sin(elapsed*.003+index)*.04,-slopeX,angle+t*.25);
   }
  }
  encounters.prune(now);
  for(const [ship,transfer] of shipTransfers){
   const progress=Math.min(1,(now-transfer.startedAt)/transfer.duration),pose=sampleShipTransfer(transfer.path,progress,transfer.startRotation,transfer.endRotation);
   ship.position.copy(pose.position);ship.rotation.z=pose.rotation;
   if(progress>=1)shipTransfers.delete(ship);
  }
  for(const ship of portShips.values()){
   if(portShipAnimations.some(animation=>animation.group===ship)||[...tradeVoyages.values()].some(voyage=>voyage.group===ship))continue;
   const heading=ship.rotation.z-Math.PI/2,pose=sampleVesselBuoyancy(ship.position.x,ship.position.y,heading,oceanTime,oceanSettings.waves,visualHullConfig(ship),oceanSurface?.sampleHeight);
   ship.position.z=-.18+pose.heave*oceanSettings.buoyancy;ship.rotation.x=-pose.pitch*oceanSettings.buoyancy;ship.rotation.y=-pose.roll*oceanSettings.buoyancy;
  }
  for(const [portId,voyage] of tradeVoyages){
   const pose=samplePortTradeVoyage(now-voyage.startedAt,voyage.home,voyage.edge,voyage.control,voyage.rotation);
   voyage.group.position.copy(pose.position);voyage.group.rotation.z=pose.rotation;const cargo=voyage.group.userData.cargo as THREE.Group|undefined;if(cargo)cargo.visible=(now-voyage.startedAt)>2600;
   const fades=voyage.group.userData.tradeMaterials as {material:THREE.Material;opacity:number;transparent:boolean;depthWrite:boolean}[];
   for(const fade of fades){fade.material.transparent=pose.done?fade.transparent:true;fade.material.depthWrite=pose.done?fade.depthWrite:false;fade.material.opacity=fade.opacity*pose.opacity;}
   if(pose.done){const cargo=voyage.group.userData.cargo as THREE.Group|undefined;if(cargo)cargo.visible=true;tradeVoyages.delete(portId);}
  }
  for(let index=portShipAnimations.length-1;index>=0;index--){const item=portShipAnimations[index]!,t=Math.min(1,(now-item.startedAt)/item.duration),u=1-t;item.group.position.set(u*u*item.from.x+2*u*t*item.control.x+t*t*item.to.x,u*u*item.from.y+2*u*t*item.control.y+t*t*item.to.y,item.from.z+Math.sin(t*Math.PI)*.12);const tangentX=2*u*(item.control.x-item.from.x)+2*t*(item.to.x-item.control.x),tangentY=2*u*(item.control.y-item.from.y)+2*t*(item.to.y-item.control.y);const travelRotation=Math.atan2(tangentY,tangentX)+Math.PI/2,turn=THREE.MathUtils.smoothstep(t,.6,1),angleDelta=Math.atan2(Math.sin(item.targetRotation-travelRotation),Math.cos(item.targetRotation-travelRotation));item.group.rotation.z=travelRotation+angleDelta*turn;const fade=THREE.MathUtils.smoothstep(t,0,1);for(const material of item.fades)material.material.opacity=material.opacity*fade;if(t>=1){item.group.position.copy(item.to);const cargo=item.group.userData.cargo as THREE.Group|undefined;if(cargo)cargo.visible=true;for(const material of item.fades){material.material.opacity=material.opacity;material.material.transparent=material.transparent;material.material.depthWrite=material.depthWrite;}portShipAnimations.splice(index,1);}}for(const shore of shorelinePulseMeshes){const pulse=.9+.38*(.5+.5*Math.sin(now/510+shore.phase));shore.mesh.scale.x=shore.baseWidth*pulse;shore.mesh.scale.z=shore.baseWidth*pulse;}cityTransitions.update(now);for(let index=landingAnimations.length-1;index>=0;index--){const item=landingAnimations[index],progress=Math.min(1,(now-item.startedAt)/item.duration),eased=1-Math.pow(1-progress,3);item.object.position.z=item.targetZ+item.startHeight*(1-eased);for(const fade of item.fadeMaterials)fade.material.opacity=fade.opacity*eased;if(progress>=1){item.object.position.z=item.targetZ;for(const fade of item.fadeMaterials){fade.material.opacity=fade.opacity;fade.material.transparent=fade.transparent;fade.material.depthWrite=fade.depthWrite;}landingAnimations.splice(index,1);}}for(let index=robberAnimations.length-1;index>=0;index--){const item=robberAnimations[index],progress=THREE.MathUtils.clamp((now-item.startedAt)/item.duration,0,1);if(item.viaX!==undefined&&item.viaY!==undefined&&item.viaZ!==undefined){const first=progress<.52,t=first?progress/.52:(progress-.52)/.48,eased=1-Math.pow(1-t,3),ax=first?item.fromX:item.viaX,ay=first?item.fromY:item.viaY,az=first?item.fromZ:item.viaZ,bx=first?item.viaX:item.toX,by=first?item.viaY:item.toY,bz=first?item.viaZ:item.toZ;item.object.position.set(THREE.MathUtils.lerp(ax,bx,eased),THREE.MathUtils.lerp(ay,by,eased),THREE.MathUtils.lerp(az,bz,eased)+Math.sin(progress*Math.PI)*.06);}else{const eased=1-Math.pow(1-progress,3);item.object.position.set(THREE.MathUtils.lerp(item.fromX,item.toX,eased),THREE.MathUtils.lerp(item.fromY,item.toY,eased),THREE.MathUtils.lerp(item.fromZ,item.toZ,eased)+Math.sin(progress*Math.PI)*.1);}if(item.viaX===undefined&&progress<1){const p=item.object.position;p.z=Math.max(p.z,sampleTerrainHeight(runtimeState.world,p.x,p.y)+.04);}
  if(progress>=1){item.object.position.set(item.toX,item.toY,item.toZ);robberAnimations.splice(index,1);}}}worldHintLayer.update(now,resolveWorldHintAnchor);
  hintDirections.update(camera,root.clientWidth,root.clientHeight,visit=>worldHintLayer.forEachIndicator(visit),animationPausedRef.current||motionPreference.matches||environmentRef.current.config.reducedMotion);if(smokeMesh&&!animationPausedRef.current&&!motionPreference.matches){camera.updateMatrixWorld();updateChimneySmoke(smokeMesh,smokePuffs,camera,environmentClock.time,windTravelDirection,windIntensity);}if(windmillPlayers.length&&!animationPausedRef.current&&!motionPreference.matches){camera.updateMatrixWorld();animationFrustum.setFromProjectionMatrix(projectionView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));for(const player of windmillPlayers){if(!animationFrustum.intersectsSphere(player.bounds))continue;if(player.mixer)player.mixer.update(delta*rotorSpeed);else if(player.rotor){player.elapsed=(player.elapsed+delta*rotorSpeed)%12;player.rotor.rotation.y=player.startRotation+player.elapsed*Math.PI*2/12;}}}animationCpuTimes.push(performance.now()-animationStarted);const renderStarted=performance.now();if(gpuTimingRef.current&&!gpuTimer){const gl=renderer.getContext();if('createQuery' in gl)gpuTimer=createGpuFrameTimer(gl as WebGL2RenderingContext);}if(!gpuTimingRef.current&&gpuTimer){gpuTimer.dispose();gpuTimer=undefined;}for(const farmer of farmers){
   const concealed=!!runtimeState.expansion?.fogTiles?.[farmer.tileId],blocked=runtimeState.robberTileId===farmer.tileId;
   const target=fieldActivityTarget(blocked,farmer.slot,!!farmer.route,concealed);
   farmer.activity=advanceFieldActivity(farmer.activity,target,delta,concealed||!motionEnabled);
   farmer.group.visible=!concealed&&now>=farmer.hiddenUntil&&farmer.activity>.015;
   farmer.group.scale.setScalar(1.44*farmer.activity);
   if(blocked&&!farmer.route&&!concealed){
    const tile=runtimeState.world.tiles[farmer.tileId];
    if(tile){
     const heading=Math.atan2(Math.sqrt(3)*(tile.r+tile.q/2)-farmer.agent.y,1.5*tile.q-farmer.agent.x);
     const turn=Math.atan2(Math.sin(heading-farmer.group.rotation.z),Math.cos(heading-farmer.group.rotation.z));
     farmer.group.rotation.z+=turn*(motionEnabled?1-Math.exp(-delta*4):1);
    }
   }
  }
  farmerBatch.update();gpuTimer?.begin();try{oceanSurface?.renderReflection(renderer,scene,camera);renderer.render(scene,camera);}finally{gpuTimer?.end();}if(renderer.getContext().isContextLost()){contextLostRef.current=true;setContextStatus('lost');setCanvasReady(false);cancelAnimationFrame(frame);return;}if(!firstFrameRef.current){firstFrameRef.current=true;setCanvasReady(true);firstFrameCallbackRef.current?.();}const elapsed=now-lastStatsTime,frameStats=statsRef.current?performanceMonitor.sample(now):null;cpuRenderTimes.push(performance.now()-renderStarted);statFrames++;if(statsRef.current&&(!initialStatsReported||elapsed>=750)){const ordered=[...cpuRenderTimes].sort((a,b)=>a-b),p95=ordered[Math.min(ordered.length-1,Math.floor(ordered.length*.95))]??0,animationOrdered=[...animationCpuTimes].sort((a,b)=>a-b),animationP95=animationOrdered[Math.min(animationOrdered.length-1,Math.floor(animationOrdered.length*.95))]??0;statsRef.current({forestTrees:forestLayer.treeCount,forestDetails:forestLayer.detailCount,forestSpecies:forestLayer.speciesCounts,fps:frameStats?.fps??(initialStatsReported?Math.round(statFrames*1000/elapsed):0),averageFps:frameStats?.averageFps,frameMs:frameStats?.frameMs,frameP95Ms:frameStats?.p95FrameMs,frameP99Ms:frameStats?.p99FrameMs,frameMaxMs:frameStats?.maxFrameMs,frameSpikes:frameStats?.frameSpikes,recentFrameTimes:frameStats?.recentFrameTimes,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,materials:(()=>{let count=0;scene.traverse(object=>{if(object instanceof THREE.Mesh)count+=Array.isArray(object.material)?object.material.length:1;});return count;})(),cpuRenderP95Ms:p95,gpuFrameMs:gpuTimer?.read(),gpuTimingSupported:gpuTimer?.supported,animationUpdateP95Ms:animationP95,initializationMs,initializationCount:rendererInitializationCount,terrainLayerBuildCount,terrainLayerCacheHits,reflectionMs:oceanSurface?.reflectionMs??0,reflectionBytes:oceanSurface?.reflectionBytes??0,wakeSamples:roamingBoats.reduce((n,b)=>n+b.wakePoints.length,0),vessels:roamingBoats.length,estimatedTextureMemoryBytes:estimatedTextureMemoryBytes()});statFrames=0;cpuRenderTimes=[];animationCpuTimes=[];lastStatsTime=now;initialStatsReported=true;}}catch(error){cancelAnimationFrame(frame);contextLostRef.current=true;setContextStatus('unavailable');setCanvasReady(false);console.error('HexLand map rendering failed',error);}};draw();
  return()=>{windGustLayer?.dispose();cancelCameraTravel();renderer.domElement.removeEventListener('pointerdown',cancelCameraTravel,true);renderer.domElement.removeEventListener('wheel',cancelOnWheel,true);window.removeEventListener('keydown',cancelOnCameraKey,true);pierWater?.dispose();groundDisturbance.dispose();productionFeedback.dispose();joinery.dispose();roofRunoff.dispose();cameraControlsRef.current?.(null);renderer.domElement.removeEventListener('pointerdown',interactionDown,true);renderer.domElement.removeEventListener('pointermove',interactionMove,true);for(const type of ['pointerup','pointerleave','pointercancel'] as const)renderer.domElement.removeEventListener(type,interactionEnd,true);river?.disposeInstances();desertDust.mesh.removeFromParent();desertDust.dispose();shoreDucks.dispose();fireflies.dispose();butterflies.dispose();woodlandBirds.dispose();meadowWildlife.dispose();settlementWildlife.dispose();landscapeDetails.dispose();smokeMesh?.dispose();terrainInteraction.clear();knightTravelRef.current?.(false);renderer.debug.onShaderError=previousShaderError;renderer.domElement.removeEventListener('webglcontextlost',contextLost);renderer.domElement.removeEventListener('webglcontextrestored',contextRestored);reportTileHover(null);driftingClouds?.dispose();rainPresentation?.dispose();weatherField?.dispose();merchantTrains?.dispose();tradePresentation?.dispose();attackPresentation?.dispose();aquaticShoals.dispose();oceanWildlife?.dispose();citiesPresentation.dispose();banditActor?.dispose();campAnchor.removeFromParent();knightArrival?.dispose();banditCargo?.dispose();hideout?.dispose();for(const sinking of sinkingShips.values())sinking.wear.dispose();combustion.dispose();wreckage.dispose();waterDisturbances.dispose();encounters.clear();if(probeEnabled)renderer.domElement.removeEventListener('hexland-board-probe',boardProbe);navalLandmarks.dispose();neutralVillages.dispose();wonderLandmarks.dispose();fogColor.dispose();resourceRise?.restore();departingFog?.dispose();goldFields.dispose();pirateLair?.dispose();fogCover?.dispose();constructionPreviewRef.current=()=>{};workerPreviewRef.current=()=>{};cityUpgradePreviewRef.current=()=>{};gpuTimer?.dispose();sun.shadow.dispose();renderer.renderLists.dispose();portCargo.dispose();portLanterns.dispose();buildingWindows.dispose();cityTransitions.dispose();settlementActivity.dispose();settlementDetails.dispose();farmerBatch.dispose();economicActors.dispose();tradeCaravans.dispose();portTradeRef.current=()=>{};walkwayResources?.dispose();updateOceanSettingsRef.current=()=>{};oceanSurface?.dispose();navigationDebug?.dispose();navigationMemory.current={world:runtimeState.world,pilots:roamingBoats.map(boat=>boat.pilot)};stateSyncRef.current=()=>{};syncExpeditionShipsRef.current=()=>{};syncExpeditionMissionsRef.current=()=>{};missionSceneActive=false;missionLayer.removeFromParent();missionObjects.clear();for(const mesh of vesselInstances)removeVesselInstance(mesh);expeditionVesselLayer.removeFromParent();expeditionVessels.clear();syncHintPulsesRef.current=()=>{};syncPortIndicatorsRef.current=()=>{};syncRoadNetworkHighlightRef.current=()=>{};syncBoundariesRef.current=()=>{};syncTerrainTransitionRef.current=()=>{};refreshPlacementTargetsRef.current=()=>{};hintDirections.dispose();hintDirectionHost.remove();worldHintLayer.dispose();updateViewConfigRef.current=()=>{};updateLightingRef.current=()=>{};rememberView();hoverRef.current?.(null);canvasCallbackRef.current?.(null);captureCallbackRef.current?.(null);cancelAnimationFrame(frame);observer.disconnect();window.visualViewport?.removeEventListener('resize',resize);document.removeEventListener('fullscreenchange',resize);document.removeEventListener('visibilitychange',resize);
   renderer.domElement.removeEventListener('pointerdown',beginPrimaryPan);
   renderer.domElement.removeEventListener('pointermove',movePrimaryPan);
   renderer.domElement.removeEventListener('pointerup',endPrimaryPan);
   renderer.domElement.removeEventListener('pointercancel',endPrimaryPan);
   renderer.domElement.removeEventListener('wheel',wheelZoom);
   renderer.domElement.removeEventListener('pointerdown',touchDown,true);
   renderer.domElement.removeEventListener('pointermove',touchMove,true);
   renderer.domElement.removeEventListener('pointerup',touchEnd,true);
   renderer.domElement.removeEventListener('pointercancel',touchEnd,true);
   window.removeEventListener('keydown',keys);renderer.domElement.removeEventListener('pointermove',move);renderer.domElement.removeEventListener('pointermove',pan);renderer.domElement.removeEventListener('pointerleave',leave);renderer.domElement.removeEventListener('pointerup',releaseRobber);renderer.domElement.removeEventListener('pointercancel',cancelRobberDrag);renderer.domElement.removeEventListener('pointerdown',startPan);renderer.domElement.removeEventListener('pointerup',release);renderer.domElement.removeEventListener('pointercancel',cancel);renderer.domElement.removeEventListener('contextmenu',context);for(const geometry of geometries)geometry.dispose();for(const material of materials)material.dispose();for(const texture of textures)texture.dispose();backgroundTexture.dispose();materialRuntime.dispose();labelLayer.replaceChildren();};
 },[rendererGeneration,buildingContactStudy,showWindGusts,paintover,ambientOceanFish,roadJunctionPreview,riverStylePreview,showRoadPlayerColors,showRoadOutlines,roadProfile,showRobber,showIndicators,allowCanvasInit,cinematicCamera,terrainDiagnostic,terrainContourInterval,terrainTransitionsKey,state.world,forestOptions?.detailFocus,forestOptions?.treeCraft,forestOptions?.plainMaterials,woodlandKey,woodlandDiagnostics,diagnosticMode,treeFocus,treeFocusAge,treeFocusSpecies,materialOverridesKey,materialPreviewId,useKayKitVillage,useKayKitCity,portShipAssetReady,portDockAssetReady,cityModelPreview,portShipAssetSettled,density,detailDensity,variant,forestSpecies,treeModelStyle,treeModelPreview,variantMapKey,showProductivity,showInfrastructure,wireframe,gallery,oceanLab,oceanLabOpen,oceanLabVessels,oceanLabRoute,mountainOptions?.peakScale,mountainOptions?.snowCoverage,mountainOptions?.detailDensity,lakeOptions?.waveIntensity,lakeOptions?.waveDensity,farmlandOptions?.cropDensity,farmlandOptions?.strategicLodPreview,clayOptions?.reliefScale,clayOptions?.rubbleDensity,pastureOptions?.sheepDensity,pastureOptions?.grassDensity]);

 useEffect(()=>{syncExpeditionMissionsRef.current();},[expeditionMissions]);
 useEffect(()=>{syncExpeditionShipsRef.current();},[expeditionShips,portShipAssetReady]);
 useEffect(()=>{updateViewConfigRef.current();},[cameraTilt,cameraRotation,cameraZoom]);
 useEffect(()=>{updateLightingRef.current();},[sunDirection,lightIntensity,ambientIntensity,lightColor,hemisphereSkyColor,hemisphereGroundColor,shadowIntensity,shadows,backgroundColor]);
 useEffect(()=>{stateSyncRef.current(state,mode);previousRoadsRef.current=currentRoads;previousStructuresRef.current=currentStructures;},[state,mode,roadKey,structureKey,expeditionHarborKey,harborAssetReady,placementTargets]);
 useEffect(()=>{if(constructionPreview)constructionPreviewRef.current();},[constructionPreview]);
 useEffect(()=>{if(workerPreview)workerPreviewRef.current();},[workerPreview]);
 useEffect(()=>{if(cityUpgradePreview)cityUpgradePreviewRef.current();},[cityUpgradePreview]);
 useEffect(()=>{if(portTrade)portTradeRef.current(portTrade.portId);},[portTrade]);
 useEffect(()=>{refreshPlacementTargetsRef.current();},[showPlacementOptions]);
 useEffect(()=>{syncPortIndicatorsRef.current(showPortIndicators);},[showPortIndicators]);
 useEffect(()=>{refreshPopPositionsRef.current();},[overlays]);
 useEffect(()=>()=>{rendererRef.current?.dispose();rendererRef.current?.domElement.remove();rendererRef.current=null;},[]);
 return <div className={`world-view${canvasReady?'':' world-view--loading'}`} ref={host} aria-label="Interactive hex world">{contextStatus!=='ok'&&<aside className="world-context-recovery" role="status"><b>Map rendering was interrupted</b><span>Your game is still saved on this device.</span><button onClick={()=>{rendererRef.current?.dispose();rendererRef.current?.domElement.remove();rendererRef.current=null;contextLostRef.current=false;setContextStatus('ok');setRendererGeneration(value=>value+1);}}>Restore map</button></aside>}{assetWarning&&!gallery&&<aside className="world-asset-warning" role="status">Some models could not load. Parts of the board may be simplified. <button onClick={()=>window.location.reload()}>Reload</button></aside>}{(showCompass??!gallery)&&<WorldCompass bearing={cameraBearing} onReset={()=>resetNorthRef.current()}/>}<div className="world-label-layer" ref={labelLayerRef}/><div className="world-resource-pop-layer" ref={popLayerRef}>{overlays}</div>{diagnostics&&liveStats&&<aside className="renderer-diagnostics" aria-live="polite"><header><b>RENDERER</b><button type="button" onClick={()=>{const report={capturedAt:new Date().toISOString(),userAgent:navigator.userAgent,viewport:{width:innerWidth,height:innerHeight,pixelRatio:devicePixelRatio},stats:{...liveStats,dispatchMs:diagnosticTimings?.dispatchMs,persistenceMs:diagnosticTimings?.persistenceMs},gpuFrameTimeMs:liveStats.gpuFrameMs??null};const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download=`hexland-renderer-${Date.now()}.json`;link.click();URL.revokeObjectURL(url);}}>Export</button></header><span>{liveStats.fps} fps · avg {liveStats.averageFps??0} · p95 {liveStats.frameP95Ms?.toFixed(1)??0} ms · p99 {liveStats.frameP99Ms?.toFixed(1)??0} ms</span><span>Frame max {liveStats.frameMaxMs?.toFixed(1)??0} ms · &gt;50 ms {liveStats.frameSpikes??0} · CPU render p95 {liveStats.cpuRenderP95Ms?.toFixed(2)??0} ms · GPU {liveStats.gpuFrameMs!==undefined?liveStats.gpuFrameMs.toFixed(2)+' ms':'n/a'}</span><div className="renderer-frame-graph" role="img" aria-label="Recent frame time graph">{(liveStats.recentFrameTimes??[]).map((ms,index)=><i key={index} title={`${ms.toFixed(1)} ms`} style={{height:`${Math.min(100,Math.max(3,ms/50*100))}%`,background:ms>50?'#e46b54':ms>25?'#e7bd63':'#8dc777'}}/>)}</div><span>{liveStats.drawCalls} calls · {liveStats.triangles.toLocaleString()} tris · {liveStats.materials??0} materials</span><span>{liveStats.geometries} geometries · {liveStats.textures} textures · {(liveStats.estimatedTextureMemoryBytes??0)>0?`${((liveStats.estimatedTextureMemoryBytes??0)/1048576).toFixed(1)} MB texture est.`:''}</span><span>{liveStats.initializationMs?.toFixed(1)} ms init · {liveStats.initializationCount} scene init · {liveStats.terrainLayerBuildCount} terrain builds · {liveStats.terrainLayerCacheHits} cache hits</span><span>Reconcile {liveStats.reconciliationMs?.toFixed(2)??0} ms · dispatch {diagnosticTimings?.dispatchMs.toFixed(2)??0} ms · save {diagnosticTimings?.persistenceMs.toFixed(2)??0} ms</span></aside>}</div>;
}

export type {TerrainDiagnostic} from './terrain/terrainSurface';

export {createWarshipModel} from './nautical/warshipModel';
export {loadSeafarersAsset} from './architecture/seafarersAssets';



export {MONUMENTS,loadMonument,disposeMonument,animateMonument,monumentAssetUrl,type MonumentId,type MonumentLod} from './architecture/monumentAssets';

export {HIDEOUTS,hideoutForTile,hideoutUrl,loadHideout,relocationPhase,createBanditCargo,createKnightArrival,type HideoutId} from './bandits/hideout';

export {createCombustionEffects} from './nautical/combustionEffects';
export {createWreckageLibrary} from './nautical/wreckage';
export {createSailWear} from './nautical/sailWear';
export {sampleOceanWave} from './nautical/oceanWaves';

export {createWaterDisturbances} from './nautical/waterDisturbance';

export {createBanditActor,BANDIT_ASSETS,SACK_ASSETS,BANDIT_CLIPS,SACK_SOCKETS,type BanditAsset,type SackAsset,type BanditClip} from './bandits/actor';
export {createCharacterPreview,type PreviewMotion} from './characters/preview';
export {attachDraftHorse} from './animation/vehicleVisual';
