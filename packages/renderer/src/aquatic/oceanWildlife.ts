import * as THREE from 'three';
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import {seededRandom,type WorldGraph} from '@hexlands/world';
import {isNavigablePoint,type NavigableWater} from '../nautical/navigation';
import {PORT_DOCK} from '../nautical/portDock';
import {createSmallWaterRipples} from '../nautical/waterDisturbance';

type Species='whale'|'shark'|'dolphin';
type Point={x:number;y:number};
type Animal={
 root:THREE.Group; body:THREE.Group; rig:THREE.Object3D; mixer:THREE.AnimationMixer;
 materials:THREE.MeshStandardMaterial[]; surface:{value:number}; visibility:{value:number};
 along:number; across:number; leapAt:number; leapingAboveWater:boolean; phase:number;
};
type Sighting={start:Point;end:Point;duration:number;age:number;animals:Animal[];heading:number};
const dimensions:Record<Species,number>={whale:1.45,shark:1.18,dolphin:.54};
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

/** Surface, clear the water, and pitch into the dive. */
export function dolphinBreach(progress:number){
 const t=THREE.MathUtils.clamp(progress,0,1);
 const pulse=Math.sin(t*Math.PI);
 return {lift:.71*pulse*pulse,pitch:-.53*Math.sin(t*Math.PI*2)};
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
  action.timeScale=species==='dolphin'?1.35:species==='whale'?.65:.85;
 }
 const surface={value:PORT_DOCK.waterline},visibility={value:0};
 const materials:THREE.MeshStandardMaterial[]=[];
 rig.traverse(object=>{
  object.raycast=()=>{};
  if(!(object instanceof THREE.Mesh))return;
  const updateMaterial=(source:THREE.Material)=>{
   const material=(source as THREE.MeshStandardMaterial).clone();
   const spotted=species==='shark'&&source.name==='Top';
   material.metalness=0;material.roughness=.71;
   material.transparent=true;material.depthWrite=false;
   if(species==='whale')material.color.set(source.name==='Top'?'#345c71':'#a9cbd1');
   if(species==='dolphin')material.color.set(source.name==='Top'?'#547f96':'#c7e3e4');
   if(spotted)material.color.set('#3f7983');
   material.onBeforeCompile=shader=>{
    shader.uniforms.wildlifeSurface=surface;
    shader.uniforms.wildlifeVisibility=visibility;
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
     .replace('#include <common>','#include <common>\nvarying float wildlifeZ;\nvarying vec3 wildlifePattern;\nuniform float wildlifeSurface,wildlifeVisibility;')
     .replace('#include <map_fragment>',`#include <map_fragment>
      ${spotted?`
       vec2 spotUV=vec2(wildlifePattern.y+wildlifePattern.z*.52,wildlifePattern.x)*188.0;
       spotUV.y+=floor(spotUV.x)*.38;
       float spot=1.0-smoothstep(.13,.24,length(fract(spotUV)-.5));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.76,.69),spot*.9);
      `:''}
      float depth=wildlifeSurface-wildlifeZ;
      float submerged=smoothstep(-.006,.06,depth);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.36,.73,.74),submerged*.73);
      diffuseColor.a*=wildlifeVisibility*(1.0-submerged*.38)*(1.0-smoothstep(.08,.39,depth));
     `);
   };
   material.customProgramCacheKey=()=>`hexland-ocean-wildlife-${species}-${spotted}`;
   materials.push(material);
   return material;
  };
  object.material=Array.isArray(object.material)?object.material.map(updateMaterial):updateMaterial(object.material);
  object.renderOrder=1;
 });
 return {root,body,rig,mixer,materials,surface,visibility,along:0,across:0,leapAt:0,leapingAboveWater:false,phase};
}

export function createOceanWildlife(scene:THREE.Scene,world:WorldGraph,water:NavigableWater){
 const group=new THREE.Group();group.name='Ocean wildlife';scene.add(group);
 const random=seededRandom(world.seed^0x89af2011),lakes=enclosedWater(world);
 const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,0,1),-PORT_DOCK.waterline);
 const ndc=new THREE.Vector2(),hit=new THREE.Vector3(),projected=new THREE.Vector3();
 const assets:Partial<Record<Species,GLTF>>={};
 const sightings:Partial<Record<'large'|'pod',Sighting>>={};
 const nextAt={large:2+random()*3,pod:8+random()*5};
 const ripples=createSmallWaterRipples(scene,32);
 const splashGeo=new THREE.IcosahedronGeometry(.022,0);
 const splashMat=new THREE.MeshBasicMaterial({color:'#d3f6f0',transparent:true,opacity:.72,depthWrite:false});
 const droplets=new THREE.InstancedMesh(splashGeo,splashMat,96),dummy=new THREE.Object3D();
 droplets.name='Dolphin splash droplets';droplets.frustumCulled=false;droplets.count=0;droplets.renderOrder=3;droplets.raycast=()=>{};scene.add(droplets);
 const splashes:{x:number;y:number;at:number}[]=[];
 let time=0,disposed=false,loading=false,loaded=false,largeSpecies:Species=random()<.5?'whale':'shark';

 function inView(camera:THREE.Camera,x:number,y:number,z:number,margin=.1){
  projected.set(x,y,z).project(camera);
  return Math.abs(projected.x)<1-margin&&Math.abs(projected.y)<1-margin&&Math.abs(projected.z)<1;
 }
 function safe(p:Point,clearance:number){
  return !lakes.some(lake=>Math.hypot(lake.x-p.x,lake.y-p.y)<1.12)
   &&isNavigablePoint(water,p,clearance);
 }
 function findRoute(camera:THREE.Camera,clearance:number,span:number,lead:number){
  const pointAt=(x:number,y:number)=>{
   ndc.set(x,y);ray.setFromCamera(ndc,camera);
   return ray.ray.intersectPlane(plane,hit)?{x:hit.x,y:hit.y}:undefined;
  };
  for(let attempt=0;attempt<78;attempt++){
   const start=pointAt((random()*2-1)*.94,(random()*2-1)*.92);
   if(!start||!safe(start,clearance))continue;
   const angle=random()*Math.PI*2,length=span*(.58+random()*.68);
   const end={x:start.x+length*Math.cos(angle),y:start.y+length*Math.sin(angle)};
   if(!inView(camera,end.x,end.y,PORT_DOCK.waterline,.045))continue;
   let clear=true;
   const steps=Math.ceil((length+2*lead)/.22);
   for(let step=0;step<=steps&&clear;step++){
    const t=step/steps;
    const distance=t*(length+2*lead)-lead;
    clear=safe({x:start.x+distance*Math.cos(angle),y:start.y+distance*Math.sin(angle)},clearance);
   }
   if(clear)return {start,end,heading:angle,length};
  }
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
  update(delta:number,camera:THREE.Camera,sampleWave:(x:number,y:number)=>number,paused:boolean){
   if(paused){group.visible=false;droplets.visible=false;ripples.update([],time,false);return;}
   group.visible=true;droplets.visible=true;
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
   time+=delta;
   camera.updateMatrixWorld();
   for(const kind of ['large','pod'] as const){
    let sighting=sightings[kind];
    const pod=kind==='pod';
    if(!sighting&&time>=nextAt[kind]){
     const species=pod?'dolphin':assets[largeSpecies]?largeSpecies:largeSpecies==='whale'?'shark':'whale';
     const asset=assets[species];
     if(!asset)continue;
     const route=findRoute(camera,pod?.65:.72,pod?2.9:3.1,pod?1.12:1.3);
     if(!route){nextAt[kind]=time+1.5;continue;}
     const count=pod?3+Math.floor(random()*4):1+Math.floor(random()*2);
     const duration=route.length/(pod?.43:.32);
     const animals=Array.from({length:count},(_,i)=>{
      const animal=animalModel(asset,species,random());
      animal.along=pod?(.12-(i>>1)*.4+(i%2)*.13):(i===0?.32:-.62);
      animal.across=pod?(i%2===0?1:-1)*(.19+(i>>1)*.055):(i===0?.29:-.31);
      animal.leapAt=pod?duration*.36+i*.23+random()*.19:Infinity;
      animal.root.rotation.z=route.heading;
      group.add(animal.root);
      return animal;
     });
     sightings[kind]=sighting={...route,duration,age:0,animals};
     if(!pod)largeSpecies=largeSpecies==='whale'?'shark':'whale';
    }
    if(!sighting)continue;
    sighting.age+=delta;
    const {age,duration,start,end,heading,animals}=sighting;
    if(age>=duration){
     remove(sighting);delete sightings[kind];nextAt[kind]=time+(pod?18:24)+random()*17;
     continue;
    }
    const t=age/duration,dx=Math.cos(heading),dy=Math.sin(heading);
    const presence=THREE.MathUtils.smoothstep(t,0,.17)*(1-THREE.MathUtils.smoothstep(t,.8,1));
    for(const animal of animals){
     const x=THREE.MathUtils.lerp(start.x,end.x,t)+dx*animal.along-dy*animal.across;
     const y=THREE.MathUtils.lerp(start.y,end.y,t)+dy*animal.along+dx*animal.across;
     const surface=PORT_DOCK.waterline+sampleWave(x,y);
     const leap=dolphinBreach((age-animal.leapAt)/1.4);
     const breathing=Math.sin(age*1.29+animal.phase*6.28)*.046;
     const depth=(pod?.079:.102)+(1-presence)*.39+breathing;
     const z=surface-depth+leap.lift;
     animal.root.position.set(x,y,z);
     animal.root.visible=inView(camera,x,y,z,-.08);
     animal.body.rotation.y=leap.pitch;
     animal.body.rotation.x=Math.sin(age*1.1+animal.phase*6.28)*.045;
     animal.surface.value=surface;
     animal.visibility.value=presence;
     if(animal.root.visible)animal.mixer.update(delta);
     const above=z>surface;
     if(pod&&above!==animal.leapingAboveWater&&animal.root.visible){
      splashes.push({x,y,at:time});
      if(splashes.length>14)splashes.shift();
     }
     animal.leapingAboveWater=above;
    }
   }
   while(splashes[0]&&time-splashes[0].at>2.2)splashes.shift();
   let count=0;
   const rings=splashes.map(splash=>{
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
   ripples.update(rings,time,true);
  },
  dispose(){
   disposed=true;
   for(const sighting of Object.values(sightings))remove(sighting);
   group.removeFromParent();droplets.removeFromParent();droplets.dispose();
   splashGeo.dispose();splashMat.dispose();ripples.dispose();
  },
 };
}
