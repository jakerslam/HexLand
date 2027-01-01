import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {coastalHabitat,hexHabitat,habitatSamples,type Habitat,type AquaticPoint} from './habitat';
import {spawnShoal,stepShoal,type SwimmingFish} from './swimming';
import type {WorldGraph,HexTile} from '@hexlands/world';
import {concealmentMask} from '../terrain/concealedDetails';
import type {NavigableWater} from '../nautical/navigation';
import type {FishingState} from '@hexlands/engine';
import {createSmallWaterRipples} from '../nautical/waterDisturbance';
import {PORT_DOCK} from '../nautical/portDock';

type Site={id:string;habitat:Habitat;fish:SwimmingFish[];label?:{element:HTMLSpanElement;x:number;y:number};ripple?:{x:number;y:number;z:number}};
const hash=(s:string)=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
let modelRequest:ReturnType<GLTFLoader['loadAsync']>|undefined;
function reefModel(){
 if(!modelRequest)modelRequest=new GLTFLoader().loadAsync('/assets/aquatic/reef-fish.glb').catch(e=>{modelRequest=undefined;throw e;});
 return modelRequest;
}
function numberLabel(n:number){
 const label=document.createElement('span');
 label.className='world-productivity-label'+(n===6||n===8?' world-productivity-label--hot':'');
 label.textContent=String(n);label.setAttribute('role','img');label.setAttribute('aria-label','Fishing number '+n);
 return label;
}

/** The ocean wave sampler returns displacement relative to the waterline. */
export const fishElevation=(wave:number,depth:number)=>PORT_DOCK.waterline+wave-depth;

/** Shared instanced shoals. Sites are presentation copies of authoritative locations. */
export function createAquaticShoals(scene:THREE.Scene,world:WorldGraph,water:NavigableWater,fishing?:FishingState,showNumbers=true,debug=false,labelHost?:HTMLElement,ambientOceanFish=false){
 const group=new THREE.Group();group.name='Aquatic shoals';scene.add(group);
 const ripples=createSmallWaterRipples(scene,256);
 const outlineGeometry=new THREE.BufferGeometry().setFromPoints(Array.from({length:6},(_,i)=>new THREE.Vector3(Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3),0)));
 const outlineMaterial=new THREE.LineBasicMaterial({color:'#b2e4cf',transparent:true,opacity:.45,depthWrite:false});
 const outline=new THREE.LineLoop(outlineGeometry,outlineMaterial);outline.visible=false;group.add(outline);
 const debugLines=new THREE.Group();group.add(debugLines);
 const debugMaterial=new THREE.LineBasicMaterial({color:'#72e7e2',transparent:true,opacity:.55,depthWrite:false});
 const debugGeometries:THREE.BufferGeometry[]=[];
 const pathPositions=new THREE.BufferAttribute(new Float32Array(256*6),3);
 const pathGeometry=new THREE.BufferGeometry();pathGeometry.setAttribute('position',pathPositions);
 const paths=new THREE.LineSegments(pathGeometry,debugMaterial);paths.frustumCulled=false;debugLines.add(paths);
 const sites=new Map<string,Site>(),used=new Set<string>(),meshes:THREE.InstancedMesh[]=[];
 const owned:THREE.Material[]=[],geometries:THREE.BufferGeometry[]=[],strokes=new THREE.InstancedBufferAttribute(new Float32Array(256),1),dummy=new THREE.Object3D(),color=new THREE.Color();
 let disposed=false,loading=false,active=true,accumulator=0,simulationTime=0,debugKey='';
 let isConcealed=concealmentMask(undefined);
 const add=(id:string,h:Habitat,number?:number)=>{
  if(sites.has(id))return;
  const fish=spawnShoal(h,hash(id)^world.seed);
  if(!fish.length)return;
  const site:Site={id,habitat:h,fish};sites.set(id,site);
  if(number!==undefined&&showNumbers){
   const points=habitatSamples(h).sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y));
   const p=points[0];
   if(p&&labelHost){const element=numberLabel(number);labelHost.appendChild(element);site.label={element,x:p.x,y:p.y};}
  }
 };
 if(fishing)for(const ground of fishing.grounds){
  const h=coastalHabitat(world,water,ground,used);if(h)add(ground.id,h,ground.number);
 }
 if(ambientOceanFish){
  // Decorative shoals use the same water clearance and swimming controller.
  const positions=[{x:6.2,y:0},{x:4.8,y:-4.6},{x:2,y:-5.6},{x:-2,y:-5.8},{x:6.6,y:3.8}];
  for(const [index,position] of positions.entries()){
   const h=coastalHabitat(world,water,position,used);
   if(h)add('ambient:'+index,h);
  }
 }
 // The central fishing lake already has its standard production labels.
 if(fishing)for(const tile of Object.values(world.tiles))if(tile.terrainId==='lake'){
  const h=hexHabitat(world,water,tile.id);if(h)add('lake:'+tile.id,h);
 }
 function ensureModel(){
  if(loading||meshes.length||!sites.size)return;
  loading=true;
  void reefModel().then(gltf=>{
   if(disposed)return;
   gltf.scene.updateMatrixWorld(true);
   const upright=new THREE.Matrix4().makeRotationX(Math.PI/2);
   gltf.scene.traverse(object=>{
    if(!(object instanceof THREE.Mesh))return;
    const geometry=object.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(upright,object.matrixWorld));
    geometry.setAttribute('fishStroke',strokes);
    const source=Array.isArray(object.material)?object.material:[object.material];
    const materials=source.map(original=>{
     const material=original.clone();material.side=THREE.DoubleSide;
     material.onBeforeCompile=(shader:Parameters<THREE.Material['onBeforeCompile']>[0])=>{
      shader.vertexShader='attribute float fishStroke;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       float tail = 1.0 - smoothstep(-0.30, 0.12, position.x);
       transformed.y += sin(fishStroke + position.x * 15.0) * tail * 0.038;
       transformed.z += sin(fishStroke * 2.0) * abs(position.y) * 0.055;`);
     };
     material.customProgramCacheKey=()=> 'reef-fish-swim-v1';
     owned.push(material);return material;
    });
    const mesh=new THREE.InstancedMesh(geometry,Array.isArray(object.material)?materials:materials[0]!,256);
    mesh.count=0;mesh.frustumCulled=false;group.add(mesh);meshes.push(mesh);geometries.push(geometry);
   });
  }).catch(error=>console.error('Unable to load aquatic fish model',error)).finally(()=>{loading=false;});
 }
 const remove=(site:Site)=>{
  site.label?.element.remove();
  sites.delete(site.id);
 };
 function syncMissions(ids:readonly string[]){
  const wanted=new Set(ids.map(id=>'mission:'+id));
  for(const site of sites.values())if(site.id.startsWith('mission:')&&!wanted.has(site.id))remove(site);
  for(const id of ids){const h=hexHabitat(world,water,id);if(h)add('mission:'+id,h);}
  ensureModel();
 }
 ensureModel();
 function update(dt:number,time:number,paused:boolean,surface:(x:number,y:number)=>number,pointer?:AquaticPoint|null){
  if(debug){
   const key=[...sites.keys()].join('|');
   if(key!==debugKey){
    debugKey=key;
    for(const child of [...debugLines.children])if(child!==paths)debugLines.remove(child);
    for(const geometry of debugGeometries)geometry.dispose();debugGeometries.length=0;
    for(const site of sites.values()){
     const g=new THREE.BufferGeometry().setFromPoints(Array.from({length:6},(_,i)=>new THREE.Vector3(site.habitat.x+Math.cos(i*Math.PI/3),site.habitat.y+Math.sin(i*Math.PI/3),.04)));
     debugGeometries.push(g);debugLines.add(new THREE.LineLoop(g,debugMaterial));
     for(const p of habitatSamples(site.habitat).filter((_,i)=>i%12===0)){
      const dot=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(p.x-.025,p.y,.035),new THREE.Vector3(p.x+.025,p.y,.035)]);
      debugGeometries.push(dot);debugLines.add(new THREE.Line(dot,debugMaterial));
     }
    }
   }
  }
  const ripplePoints:{x:number;y:number;z:number;phase:number}[]=[];
  if(!paused&&active){
   accumulator=Math.min(.15,accumulator+Math.max(0,dt));
   while(accumulator>=.05){
    accumulator-=.05;simulationTime+=.05;
    for(const site of sites.values())stepShoal(site.habitat,site.fish,.05,simulationTime,pointer);
   }
  }else accumulator=0;
  let index=0;
  for(const site of sites.values()){
   const first=site.fish[0];
   if(first&&!isConcealed(first.x,first.y,.12)){
    const phase=(hash(site.id)%1300)/100,age=(time+phase)%13;
    if(age<2.2){
     if(!site.ripple)site.ripple={x:first.x,y:first.y,z:PORT_DOCK.waterline+surface(first.x,first.y)};
     if(!isConcealed(site.ripple.x,site.ripple.y,.16))ripplePoints.push({...site.ripple,phase});
    }else site.ripple=undefined;
   }
   for(const f of site.fish){
    if(isConcealed(f.x,f.y,.14))continue;
    if(index>=256)break;
    strokes.setX(index,f.stroke);
    if(debug){
     pathPositions.setXYZ(index*2,f.x,f.y,.055);
     pathPositions.setXYZ(index*2+1,f.x+Math.cos(f.heading)*.25,f.y+Math.sin(f.heading)*.25,.055);
    }
    const decorative=site.id.startsWith('ambient:');
    dummy.position.set(f.x,f.y,fishElevation(surface(f.x,f.y),decorative?f.depth*.45:f.depth));
    dummy.rotation.set(f.bank,0,f.heading,'ZYX');
    const scale=(.56+.14*Math.sin(f.phase))*.5*(decorative?1.8:1);dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    for(const mesh of meshes){
     mesh.setMatrixAt(index,dummy.matrix);
     const shade=1-(f.depth-.1)*1.1;color.setRGB(shade*.88,shade*.96,shade);mesh.setColorAt(index,color);
    }
    index++;
   }
  }
  if(debug){pathGeometry.setDrawRange(0,index*2);pathPositions.needsUpdate=true;}
  strokes.needsUpdate=true;
  ripples.update(ripplePoints,time,!paused);
  for(const mesh of meshes){mesh.count=index;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
 }
 function groundAt(p:AquaticPoint){
  let best:string|undefined,dist=.42;
  for(const site of sites.values()){
   if(site.id.startsWith('mission:')||site.id.startsWith('lake:')||isConcealed(site.habitat.x,site.habitat.y,.1))continue;
   const d=Math.hypot(p.x-site.habitat.x,p.y-site.habitat.y);
   if(d<dist){dist=d;best=site.id;}
  }
  return best;
 }
 function highlight(id?:string){
  const h=id?sites.get(id)?.habitat:undefined;outline.visible=!!h&&!isConcealed(h.x,h.y,.1);
  if(h)outline.position.set(h.x,h.y,.045);
 }
 function describe(id:string){
  const ground=fishing?.grounds.find(g=>g.id===id);if(!ground)return '';
  return 'Fishing ground · '+ground.number+' · Adjacent buildings collect fish on this roll';
 }
 function projectLabels(project:(x:number,y:number,z:number)=>{x:number;y:number},scale:number){
  for(const site of sites.values())if(site.label){
   const {element,x,y}=site.label,point=project(x,y,.04);
   element.style.visibility=isConcealed(x,y,.1)?'hidden':'';
   element.style.left=point.x+'px';element.style.top=point.y+'px';
   element.style.setProperty('--label-scale',String(scale));
  }
 }
 return {group,update,projectLabels,syncMissions,groundAt,highlight,describe,setFog(tiles:Record<string,HexTile>|undefined){isConcealed=concealmentMask(tiles);},dispose(){disposed=true;active=false;ripples.dispose();outlineGeometry.dispose();outlineMaterial.dispose();debugMaterial.dispose();pathGeometry.dispose();debugGeometries.forEach(g=>g.dispose());for(const site of [...sites.values()])remove(site);group.removeFromParent();geometries.forEach(g=>g.dispose());owned.forEach(m=>m.dispose());meshes.forEach(m=>m.dispose());}};
}
