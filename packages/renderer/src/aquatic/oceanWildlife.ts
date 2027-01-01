import * as THREE from 'three';
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import {seededRandom,type WorldGraph,type HexTile} from '@hexlands/world';
import {concealmentMask} from '../terrain/concealedDetails';
import {isNavigablePoint,type NavigableWater} from '../nautical/navigation';
import {PORT_DOCK} from '../nautical/portDock';
import {advancePatrol,largeSwimmerDistance,patrolClearsWater,patrolPose,type OceanFormationMember,type OceanPatrol} from './oceanPatrol';
import {createDolphinSwimmer,dolphinLane,stepDolphinPod,DOLPHIN_LANE_LIMIT,DOLPHIN_POD_SPEED,type DolphinSwimmer} from './dolphinPod';
import {timeWithoutWildlife,WILDLIFE_REFIT_DELAY} from './wildlifeVisibility';
import {createSmallWaterRipples} from '../nautical/waterDisturbance';

type Species='whale'|'shark'|'dolphin';
type Point={x:number;y:number};
type Animal={
 root:THREE.Group; body:THREE.Group; rig:THREE.Object3D; mixer:THREE.AnimationMixer;
 materials:THREE.MeshStandardMaterial[]; surface:{value:number};
 swimDepth:number; leapingAboveWater:boolean; phase:number;
};
type Sighting={patrol:OceanPatrol;phase:number;age:number;animals:Animal[];species:Species;swimmers?:DolphinSwimmer[];offscreenFor:number};
const dimensions:Record<Species,number>={whale:1.45,shark:1.18,dolphin:.54};
// The ocean's mirror camera renders layer zero only. Keep the swimming
// bodies out of that pass so they cannot appear twice on the waves.
const OCEAN_WILDLIFE_LAYER=2;
const media=new Map<Species,Promise<GLTF>>();
const axes=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]] as const;

function load(species:Species){
 let request=media.get(species);
 if(!request){
  request=new GLTFLoader().loadAsync('/assets/aquatic/wildlife/'+species+'.glb').catch(error=>{
   media.delete(species);
   throw error;
  });
  media.set(species,request);
 }
 return request;
}

function enclosedWater(world:WorldGraph){
 const lakes=Object.values(world.tiles).filter(tile=>tile.terrainId==='lake');
 const open=new Set<string>();
 const queue=lakes.filter(tile=>axes.some(([q,r])=>!world.tiles[`${tile.q+q},${tile.r+r}`]));
 for(const tile of queue)open.add(tile.id);
 for(let i=0;i<queue.length;i++){
  const tile=queue[i]!;
  for(const [q,r] of axes){
   const neighbor=world.tiles[`${tile.q+q},${tile.r+r}`];
   if(neighbor?.terrainId!=='lake'||open.has(neighbor.id))continue;
   open.add(neighbor.id);
   queue.push(neighbor);
  }
 }
 return lakes.filter(tile=>!open.has(tile.id)).map(tile=>({x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)}));
}

function animalModel(asset:GLTF,species:Species,phase:number):Animal{
 const rig=cloneRig(asset.scene),body=new THREE.Group(),root=new THREE.Group();
 // Refresh attached skins' inverse bind matrices before measuring the clone.
 rig.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(rig,true);
 const scale=dimensions[species]/(bounds.max.z-bounds.min.z);
 const orientation=new THREE.Group();
 orientation.scale.setScalar(scale);
 const center=bounds.getCenter(new THREE.Vector3());
 rig.position.sub(new THREE.Vector3(center.x,center.y,center.z));
 // The imported creatures face +Z in glTF, and the board is Z-up.
 orientation.rotation.set(Math.PI/2,0,Math.PI/2,'ZYX');
 orientation.add(rig);body.add(orientation);root.add(body);
 const mixer=new THREE.AnimationMixer(rig);
 const clip=asset.animations[0];
 if(clip){
  const action=mixer.clipAction(clip).play();
  action.time=phase*clip.duration;
  action.timeScale=species==='dolphin'?1.35:species==='whale'?.29:.38;
 }
 const surface={value:PORT_DOCK.waterline};
 const swimDepth=(bounds.max.y-bounds.min.y)*scale*.76+.11;
 const materials:THREE.MeshStandardMaterial[]=[];
 rig.traverse(object=>{
  object.raycast=()=>{};
  object.layers.set(OCEAN_WILDLIFE_LAYER);
  if(!(object instanceof THREE.Mesh))return;
  object.frustumCulled=false;
  const updateMaterial=(source:THREE.Material)=>{
   const material=(source as THREE.MeshStandardMaterial).clone();
   const spotted=species==='shark'&&source.name==='Top';
   material.metalness=0;material.roughness=.71;
   // Keep the after-ocean render order, but use normal depth and a solid
   // silhouette. Water depth changes the color rather than the opacity.
   material.transparent=true;material.blending=THREE.NoBlending;
   material.depthWrite=true;material.opacity=1;
   if(species==='whale')material.color.set(source.name==='Top'?'#345c71':'#a9cbd1');
   if(species==='dolphin')material.color.set(source.name==='Top'?'#547f96':'#c7e3e4');
   if(spotted)material.color.set('#3f7983');
   material.onBeforeCompile=shader=>{
    shader.uniforms.wildlifeSurface=surface;
    shader.vertexShader=shader.vertexShader
     .replace('#include <common>','#include <common>\nvarying float wildlifeZ;\nvarying vec3 wildlifePattern;')
     .replace('#include <begin_vertex>',`#include <begin_vertex>
      wildlifePattern=position;
      ${species==='shark'?`
       float head=smoothstep(.020,.049,-position.y);
       transformed.x*=1.0+head*.85;
       transformed.z*=1.0-head*.19;
       transformed.y+=head*head*.005;
      `:''}`)
     .replace('#include <project_vertex>','#include <project_vertex>\nwildlifeZ=(modelMatrix * vec4(transformed,1.0)).z;');
    shader.fragmentShader=shader.fragmentShader
     .replace('#include <common>','#include <common>\nvarying float wildlifeZ;\nvarying vec3 wildlifePattern;\nuniform float wildlifeSurface;')
     .replace('#include <map_fragment>',`#include <map_fragment>
      ${spotted?`
       vec2 spotUV=vec2(wildlifePattern.y+wildlifePattern.z*.52,wildlifePattern.x)*188.0;
       spotUV.y+=floor(spotUV.x)*.38;
       float spot=1.0-smoothstep(.13,.24,length(fract(spotUV)-.5));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.76,.69),spot*.9);
      `:''}
      float depth=wildlifeSurface-wildlifeZ;
      float submerged=smoothstep(-.065,.10,depth);
      float haze=1.0-exp(-max(0.0,depth)*1.22);
      vec3 waterTint=vec3(.38,.71,.79);
      vec3 underwater=mix(diffuseColor.rgb*waterTint,vec3(.025,.10,.13),haze*.68);
      diffuseColor.rgb=mix(diffuseColor.rgb,underwater,submerged);
     `);
   };
   material.customProgramCacheKey=()=>`hexland-ocean-wildlife-solid-${species}-${spotted}`;
   materials.push(material);
   return material;
  };
  object.material=Array.isArray(object.material)?object.material.map(updateMaterial):updateMaterial(object.material);
  object.renderOrder=1;
 });
 return {root,body,rig,mixer,materials,surface,swimDepth,leapingAboveWater:false,phase};
}

export function createOceanWildlife(scene:THREE.Scene,world:WorldGraph,water:NavigableWater){
 const group=new THREE.Group();group.name='Ocean wildlife';scene.add(group);
 const random=seededRandom(world.seed^0x89af2011),lakes=enclosedWater(world);
 const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,0,1),-PORT_DOCK.waterline);
 const ndc=new THREE.Vector2(),hit=new THREE.Vector3(),projected=new THREE.Vector3();
 const assets:Partial<Record<Species,GLTF>>={};
 const sightings=new Map<Species,Sighting>();
 let isConcealed=concealmentMask(undefined);
 let retryAt=0;
 const ripples=createSmallWaterRipples(scene,32);
 const splashGeo=new THREE.IcosahedronGeometry(.022,0);
 const splashMat=new THREE.MeshBasicMaterial({color:'#d3f6f0',transparent:true,opacity:.72,depthWrite:false});
 const droplets=new THREE.InstancedMesh(splashGeo,splashMat,96),dummy=new THREE.Object3D();
 droplets.name='Dolphin splash droplets';droplets.frustumCulled=false;droplets.count=0;droplets.renderOrder=3;droplets.raycast=()=>{};scene.add(droplets);
 const splashes:{x:number;y:number;at:number}[]=[];
 let time=0,searchTime=0,disposed=false,loading=false,loaded=false;
 const speciesOrder:readonly Species[]=random()<.5?['dolphin','whale','shark']:['dolphin','shark','whale'];

 function inView(camera:THREE.Camera,x:number,y:number,z:number,margin=.1){
  projected.set(x,y,z).project(camera);
  return Math.abs(projected.x)<1-margin&&Math.abs(projected.y)<1-margin&&Math.abs(projected.z)<1;
 }
 function safe(p:Point,clearance:number){
  return !isConcealed(p.x,p.y,clearance+.15)&&!lakes.some(lake=>Math.hypot(lake.x-p.x,lake.y-p.y)<1.12)
   &&isNavigablePoint(water,p,clearance);
 }
 function findPatrol(camera:THREE.Camera,footprint:OceanFormationMember,pod:boolean,avoid:readonly Point[]){
  const visible=(p:Point)=>inView(camera,p.x,p.y,PORT_DOCK.waterline,.03);
  for(let attempt=0;attempt<(pod?124:192);attempt++){
   ndc.set((random()*2-1)*.91,(random()*2-1)*.89);ray.setFromCamera(ndc,camera);
   if(!ray.ray.intersectPlane(plane,hit))continue;
   const center={x:hit.x,y:hit.y};
   const separation=pod?(attempt<92?2.4:1.65):(attempt<124?3.15:2.65);
   if(!safe(center,.25)||avoid.some(point=>Math.hypot(center.x-point.x,center.y-point.y)<separation))continue;
   const compact=attempt>=48;
   const angle=random()*Math.PI*2;
   const patrol=pod
    ?{center,angle,length:compact?.27+random()*.59:.76+random()*.57,width:compact?.19+random()*.23:.34+random()*.29}
    :{center,angle,length:compact?1.0+random()*.32:1.4+random()*.5,width:compact?.84+random()*.16:1.15+random()*.36};
   const lanes=pod?[-DOLPHIN_LANE_LIMIT,0,DOLPHIN_LANE_LIMIT].map(lane=>dolphinLane(patrol,lane)):[patrol];
   if(lanes.every(lane=>patrolClearsWater(lane,[footprint],safe,visible)))return patrol;
  }
 }
 function spawn(camera:THREE.Camera,species:Species,avoid:readonly Point[]):Sighting|undefined{
  const asset=assets[species];
  if(!asset)return;
  const pod=species==='dolphin',count=pod?3+Math.floor(random()*4):1;
  const footprint={along:0,across:0,halfLength:dimensions[species]*.5,clearance:pod?.16:species==='whale'?.31:.27};
  const patrol=findPatrol(camera,footprint,pod,avoid);
  if(!patrol)return;
  const animals=Array.from({length:count},()=>{
   const animal=animalModel(asset,species,random());
   group.add(animal.root);
   return animal;
  });
  const phase=random()*Math.PI*2;
  const swimmers=pod?animals.map((_,index)=>createDolphinSwimmer(patrol,phase,index,random)):undefined;
  return {patrol,animals,age:0,phase,species,swimmers,offscreenFor:0};
 }
 function remove(sighting:Sighting){
  for(const animal of sighting.animals){
   animal.root.removeFromParent();
   animal.mixer.stopAllAction();animal.mixer.uncacheRoot(animal.rig);
   const skeletons=new Set<THREE.Skeleton>();
   animal.rig.traverse(object=>{if(object instanceof THREE.SkinnedMesh)skeletons.add(object.skeleton);});
   skeletons.forEach(skeleton=>skeleton.dispose());
   animal.materials.forEach(material=>material.dispose());
  }
 }
 return {
  setFog(tiles:Record<string,HexTile>|undefined){isConcealed=concealmentMask(tiles);},
  update(delta:number,camera:THREE.Camera,sampleWave:(x:number,y:number)=>number,paused:boolean){
   camera.layers.enable(OCEAN_WILDLIFE_LAYER);
   droplets.visible=!paused;
   if(!loaded){
    if(!loading){
     loading=true;
     void Promise.allSettled((['whale','shark','dolphin'] as const).map(species=>load(species).then(asset=>{
      if(!disposed)assets[species]=asset;
     }))).then(results=>{
      loaded=true;
      const failures=results.filter(item=>item.status==='rejected');
      if(failures.length&&!disposed)console.warn('Some ocean wildlife models could not be loaded.',failures);
     });
    }
    return;
   }
   const frameDelta=delta;
   searchTime+=delta;
   if(paused)delta=0;
   time+=delta;
   camera.updateMatrixWorld();
   for(const [species,sighting] of sightings){
    const nearViewport=sighting.animals.some(animal=>{
     const p=animal.root.position;
     return inView(camera,p.x,p.y,PORT_DOCK.waterline-animal.swimDepth,-.20);
    });
    sighting.offscreenFor=timeWithoutWildlife(sighting.offscreenFor,nearViewport,frameDelta);
    if(sighting.offscreenFor>=WILDLIFE_REFIT_DELAY){
     remove(sighting);
     sightings.delete(species);
     retryAt=searchTime;
    }
   }
   if(searchTime>=retryAt&&sightings.size<speciesOrder.length){
    const occupied=[...sightings.values()].map(sighting=>sighting.patrol.center);
    for(const species of speciesOrder){
     if(sightings.has(species))continue;
     const sighting=spawn(camera,species,occupied);
     if(sighting){
      occupied.push(sighting.patrol.center);
      sightings.set(species,sighting);
     }
    }
    retryAt=searchTime+(sightings.size?3:.45);
   }
   for(const sighting of sightings.values()){
    sighting.age+=delta;
    const {age,patrol,animals,species}=sighting,pod=species==='dolphin';
    sighting.phase=advancePatrol(patrol,sighting.phase,pod?delta*DOLPHIN_POD_SPEED:largeSwimmerDistance(patrol,sighting.phase,delta,species==='whale'?.075:.095,.13));
    const pose=patrolPose(patrol,sighting.phase);
    const swimming=sighting.swimmers?stepDolphinPod(patrol,sighting.phase,sighting.swimmers,age,delta,!paused,true,random):undefined;
    for(const [index,animal] of animals.entries()){
     const dolphin=swimming?.[index];
     const {x,y}=dolphin??pose;
     const surface=PORT_DOCK.waterline+sampleWave(x,y);
     const drift=Math.sin(age*.91+animal.phase*6.28)*.023;
     const depth=animal.swimDepth+drift;
     const z=surface-depth+(dolphin?.lift??0);
     animal.root.position.set(x,y,z);
     animal.root.visible=!isConcealed(x,y,dimensions[species]*.5+.1);
     animal.root.rotation.z=dolphin?.heading??pose.heading;
     animal.body.rotation.y=dolphin?.pitch??0;
     animal.body.rotation.x=dolphin?.bank??Math.sin(age*1.1+animal.phase*6.28)*.045;
     animal.surface.value=surface;
     const onScreen=inView(camera,x,y,z,-.12);
     animal.mixer.update(delta);
     const above=z-surface>(animal.leapingAboveWater?-.025:.025);
     if(!paused&&pod&&animal.root.visible&&above!==animal.leapingAboveWater&&onScreen){
      splashes.push({x,y,at:time});
      if(splashes.length>14)splashes.shift();
     }
     animal.leapingAboveWater=above;
    }
   }
   while(splashes[0]&&time-splashes[0].at>2.2)splashes.shift();
   let count=0;
   const rings=splashes.filter(splash=>!isConcealed(splash.x,splash.y,.2)).map(splash=>{
    const age=time-splash.at,surface=PORT_DOCK.waterline+sampleWave(splash.x,splash.y);
    if(age<.66)for(let i=0;i<7&&count<96;i++){
     const angle=i*2.39996+splash.at,distance=age*(.25+(i%3)*.14);
     const lift=Math.max(0,age*(.65+(i%4)*.13)-1.48*age*age);
     if(lift===0)continue;
     dummy.position.set(splash.x+Math.cos(angle)*distance,splash.y+Math.sin(angle)*distance,surface+lift+.013);
     dummy.scale.setScalar(1-age/.72);dummy.updateMatrix();droplets.setMatrixAt(count++,dummy.matrix);
    }
    return {x:splash.x,y:splash.y,z:surface,phase:(13-splash.at%13)%13};
   });
   droplets.count=count;droplets.instanceMatrix.needsUpdate=true;
   ripples.update(rings,time,!paused);
  },
  dispose(){
   disposed=true;
   for(const sighting of sightings.values())remove(sighting);
   sightings.clear();
   group.removeFromParent();droplets.removeFromParent();droplets.dispose();
   splashGeo.dispose();splashMat.dispose();ripples.dispose();
  },
 };
}
