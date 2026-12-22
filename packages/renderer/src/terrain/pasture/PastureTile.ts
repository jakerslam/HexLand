import {ROAD_ART} from '../../visualConfiguration';
import {riverVisualOccupies as riverOccupies} from '../../riverChannel';
import {sampleTerrainHeight} from '@hexlands/world';
import {createContactShadowResources} from '../../lighting/contactShadows';
import * as THREE from 'three';
import type {Road,Structure} from '@hexlands/engine';
import {seededRandom,type WorldGraph} from '@hexlands/world';
import {distanceToSegment} from '../../roadGeometry';
import {composePasture,type MeadowDetail,type SheepPlacement} from './pastureComposition';
import {createGrassTuftGeometry,createMeadowFlowerGeometry,createSheepGeometries,createCloverGeometry} from './pastureModels';
import type {GroundCoverPatch} from '../groundCover';
import {PASTURE_PALETTE as p} from './pasturePalette';
import type {MaterialRuntime} from '../../materials/materialRegistry';
import {advanceForwardMotionAgent,createForwardMotionAgent,type ForwardMotionAgent} from '../../animation/forwardMotion';

export interface PastureRenderOptions{sheepDensity?:number;grassDensity?:number;showInfrastructure?:boolean}
export interface PastureLayer{group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];sheepCount:number;grassCount:number;update:(time:number,cursor?:{x:number;y:number}|null,robberTileId?:string,onFlee?:()=>void,instant?:boolean)=>void;updateGrass:(time:number,wind:number,strength:number,pointer:THREE.Vector4)=>void}
type RoadSegment={a:WorldGraph['nodes'][string];b:WorldGraph['nodes'][string]};
function hashTileId(value:string){let hash=2166136261;for(const character of value)hash=Math.imul(hash^character.charCodeAt(0),16777619);return hash>>>0;}
const woolColors=['#fff7e6','#eee1c8','#f8f2e3','#e8dfce'].map(color=>new THREE.Color(color));

export function createPastureLayer(world:WorldGraph,roads:Record<string,Road>,structures:Record<string,Structure>,options:PastureRenderOptions={},materialRuntime?:MaterialRuntime):PastureLayer{
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],sheep:SheepPlacement[]=[],grass:MeadowDetail[]=[],flowers:MeadowDetail[]=[],sheepAnimationMeshes:{mesh:THREE.InstancedMesh;items:{x:number;y:number;rotation:number;scale:number;color?:THREE.Color;z?:number}[];animals:SheepPlacement[];shadow:boolean}[]=[],shownRoads=options.showInfrastructure===false?{}:roads,shownStructures=options.showInfrastructure===false?{}:structures,roadSegments=Object.values(shownRoads).map(road=>{const connection=world.connections[road.connectionId];if(!connection)return null;const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];return a&&b?{a,b}:null;}).filter((segment):segment is RoadSegment=>segment!==null),sheepAgents=new Map<SheepPlacement,ForwardMotionAgent>(),sheepSprintUntil=new Map<SheepPlacement,number>();
 const clover:GroundCoverPatch[]=[];
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='pasture'&&!tile.goldField){
  const composition=composePasture(world,tile,{sheepDensity:options.sheepDensity,grassDensity:options.grassDensity,roads:shownRoads,structures:shownStructures});sheep.push(...composition.sheep);grass.push(...composition.grass);flowers.push(...composition.flowers);clover.push(...composition.clover);
 }
 const sheepPauses=new Map<SheepPlacement,{random:()=>number;until:number;next:number}>();
 for(const [index,animal] of sheep.entries()){animal.scale*=.75;const seed=(world.seed^hashTileId(animal.tileId)^Math.imul(index+1,0x9e3779b1))>>>0,random=seededRandom(seed),pauseRandom=seededRandom(seed^0x68bc21eb);sheepAgents.set(animal,createForwardMotionAgent(animal.x,animal.y,animal.rotation,.005625+random()*.004375,seed,{turnRate:.14375,turnInterval:[5,9],initialTurnDelay:1.8+random()*3,wanderRadius:.19+animal.scale*.07}));sheepPauses.set(animal,{random:pauseRandom,until:0,next:1.5+pauseRandom()*2});}
 const grassUniforms={time:{value:0},wind:{value:new THREE.Vector2(1,0)},strength:{value:0},pointer:{value:new THREE.Vector4()}};
 const addInstances=(geometry:THREE.BufferGeometry,items:{x:number;y:number;rotation:number;scale:number;color?:THREE.Color;z?:number}[],color:string,transparent:boolean,castsShadow=false,materialId?:'vegetation.grass-blades'|'vegetation.broadleaf-foliage',animateSheep?:SheepPlacement[],animateGrass=false)=>{
  if(!items.length)return;geometries.push(geometry);const vertexColors=geometry.getAttribute('color')!==undefined,parameters={color:vertexColors?'#ffffff':color,roughness:.96,flatShading:true,vertexColors,side:THREE.DoubleSide,transparent,opacity:transparent?.32:1,depthWrite:!transparent},material=materialId&&materialRuntime?materialRuntime.standard(materialId,{tint:vertexColors?'#ffffff':color},parameters):new THREE.MeshStandardMaterial(parameters);materials.push(material);
  if(animateGrass){
   const previous=material.onBeforeCompile;
   material.onBeforeCompile=(shader,renderer)=>{
    previous.call(material,shader,renderer);
    shader.uniforms.grassTime=grassUniforms.time;shader.uniforms.grassWind=grassUniforms.wind;
    shader.uniforms.grassStrength=grassUniforms.strength;shader.uniforms.grassPointer=grassUniforms.pointer;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float grassTime,grassStrength; uniform vec2 grassWind; uniform vec4 grassPointer;')
     .replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
       vec2 origin=instanceMatrix[3].xy;
       float tip=clamp(position.z/.14,0.0,1.0);
       float wave=sin(dot(origin,grassWind)*7.0-grassTime*1.7);
       vec2 push=grassPointer.zw*(1.0-smoothstep(.02,.425,distance(origin,grassPointer.xy)));
       vec2 bend=grassWind*wave*.032*grassStrength+push*.075;
       transformed.xy+=vec2(dot(normalize(instanceMatrix[0].xy),bend),dot(normalize(instanceMatrix[1].xy),bend))*tip*tip;
      #endif`);
   };
   material.customProgramCacheKey=()=> 'hexland-pasture-grass-v1';
  }
  const mesh=new THREE.InstancedMesh(geometry,material,items.length),dummy=new THREE.Object3D();mesh.castShadow=castsShadow&&!transparent;mesh.receiveShadow=false;
  for(const [index,item] of items.entries()){dummy.position.set(item.x,item.y,(item.z??.018)+sampleTerrainHeight(world,item.x,item.y));dummy.rotation.set(0,0,item.rotation);dummy.scale.setScalar(item.scale);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);if(item.color)mesh.setColorAt(index,item.color);}
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();if(animateSheep){mesh.raycast=()=>{};sheepAnimationMeshes.push({mesh,items,animals:animateSheep,shadow:false});}group.add(mesh);
 };
 const sheepNearRoad=(item:SheepPlacement)=>roadSegments.some(({a,b})=>distanceToSegment(item.x,item.y,a.x,a.y,b.x,b.y)<.205),sheepGroups:[SheepPlacement[],SheepPlacement[]]=[[],[]];for(const item of sheep)sheepGroups[item.faded||sheepNearRoad(item)?1:0].push(item);
 if(sheepGroups[0].length){const {geometry:shadowGeometry,material:shadowMaterial}=createContactShadowResources('#536d44',.26),shadowMesh=new THREE.InstancedMesh(shadowGeometry,shadowMaterial,sheepGroups[0].length),dummy=new THREE.Object3D();geometries.push(shadowGeometry);materials.push(shadowMaterial);shadowMesh.renderOrder=1;shadowMesh.castShadow=false;shadowMesh.receiveShadow=false;for(const [index,item] of sheepGroups[0].entries()){dummy.position.set(item.x,item.y,.014+sampleTerrainHeight(world,item.x,item.y));dummy.scale.set(.2*item.scale,.11*item.scale,1);dummy.updateMatrix();shadowMesh.setMatrixAt(index,dummy.matrix);}shadowMesh.instanceMatrix.needsUpdate=true;shadowMesh.computeBoundingSphere();shadowMesh.raycast=()=>{};sheepAnimationMeshes.push({mesh:shadowMesh,items:sheepGroups[0].map(item=>({x:item.x,y:item.y,rotation:item.rotation,scale:item.scale,z:.014})),animals:sheepGroups[0],shadow:true});group.add(shadowMesh);}
 const animalParts=createSheepGeometries(),sheepInstances=(items:SheepPlacement[])=>items.map(item=>({x:item.x,y:item.y,rotation:item.rotation,scale:item.scale,color:woolColors[item.woolColor],z:.012}));
 for(const [partIndex,partName] of (['wool','face','muzzle','ears','eyes','legs'] as const).entries()){
  const geometry=animalParts[partName],isWool=partName==='wool';for(const [groupIndex,items] of sheepGroups.entries())addInstances(geometry,sheepInstances(items),isWool?'#ffffff':partName==='muzzle'?'#bda990':partName==='legs'?'#594a3c':partName==='ears'?'#765d4b':partName==='eyes'?'#2f2924':'#514438',groupIndex===1,false,undefined,items);
  void partIndex;
 }
 const grassGroups:[MeadowDetail[],MeadowDetail[]]=[[],[]];for(const item of grass){if(riverOccupies(world,item.x,item.y,.02)||roadSegments.some(({a,b})=>distanceToSegment(item.x,item.y,a.x,a.y,b.x,b.y)<ROAD_ART.width/2+.015))continue;const fades=item.faded||roadSegments.some(({a,b})=>distanceToSegment(item.x,item.y,a.x,a.y,b.x,b.y)<.115);grassGroups[fades?1:0].push(item);}
 const grassGeometry=createGrassTuftGeometry();for(const [groupIndex,items] of grassGroups.entries())addInstances(grassGeometry,items.map(item=>({x:item.x,y:item.y,rotation:item.rotation,scale:item.scale,z:.016})),p.grass,groupIndex===1,false,'vegetation.grass-blades',undefined,true);
 const flowerGroups:[MeadowDetail[],MeadowDetail[]]=[[],[]];for(const item of flowers){const fades=item.faded||roadSegments.some(({a,b})=>distanceToSegment(item.x,item.y,a.x,a.y,b.x,b.y)<.11);flowerGroups[fades?1:0].push(item);}
 const flowerGeometry=createMeadowFlowerGeometry();for(const [groupIndex,items] of flowerGroups.entries())addInstances(flowerGeometry,items.map(item=>({x:item.x,y:item.y,rotation:item.rotation,scale:item.scale,color:new THREE.Color(item.colorIndex===0?p.flower:p.flowerLight),z:.016})),'#ffffff',groupIndex===1,false,'vegetation.broadleaf-foliage');
 addInstances(createCloverGeometry(),clover.filter(item=>!riverOccupies(world,item.x,item.y,.035)).filter(item=>!roadSegments.some(({a,b})=>distanceToSegment(item.x,item.y,a.x,a.y,b.x,b.y)<ROAD_ART.width/2+.025))
  .map(item=>({...item,z:.016,color:new THREE.Color().setScalar(.88+item.tint*.18)})),'#ffffff',false,false,'vegetation.grass-blades',undefined,true);
 const escapeProgress=new Map<SheepPlacement,number>(),cursorFleeing=new Set<SheepPlacement>();
 let previousTime:number|null=null;const update=(time:number,cursor?:{x:number;y:number}|null,robberTileId?:string,onFlee?:()=>void,instant=false)=>{const delta=instant||previousTime===null?0:Math.min(.06,Math.max(0,time-previousTime));previousTime=time;for(const animal of sheep){const blocked=animal.tileId===robberTileId;escapeProgress.set(animal,instant?(blocked?1:0):Math.max(0,Math.min(1,(escapeProgress.get(animal)??0)+(blocked?1:-1)*delta*1.7)));}
 const dummy=new THREE.Object3D();for(const {mesh,items,animals,shadow} of sheepAnimationMeshes){for(let index=0;index<items.length;index++){const base=items[index]!,animal=animals[index]!,agent=sheepAgents.get(animal),tile=world.tiles[animal.tileId],center=tile?{x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)}:null;if(agent&&center&&delta){const pause=sheepPauses.get(animal)!;if(time>=pause.next){pause.until=time+2+pause.random()*1.5;pause.next=pause.until+3+pause.random()*2;}const localX=agent.x-center.x,localY=agent.y-center.y,edge=Math.sqrt(3)*Math.abs(localX)+Math.abs(localY),cursorDistance=cursor?Math.hypot(agent.x-cursor.x,agent.y-cursor.y):Infinity,flee=cursorDistance<1.05,baseSpeed=agent.speed;if(flee){const awayX=agent.x-cursor!.x,awayY=agent.y-cursor!.y,awayHeading=cursorDistance>.001?Math.atan2(awayY,awayX):agent.heading+Math.PI;agent.heading=awayHeading;agent.targetHeading=awayHeading;agent.nextTurnAt=time+.65;pause.until=time;sheepSprintUntil.set(animal,time+1.1);}else if(edge>Math.sqrt(3)*.66){agent.targetHeading=Math.atan2(-localY,-localX);agent.nextTurnAt=time+.5;}const sprintCap=Math.min(baseSpeed*3,.035);agent.speed=time<(sheepSprintUntil.get(animal)??0)?sprintCap:baseSpeed;if(time>=pause.until||flee)advanceForwardMotionAgent(agent,delta,time,(x,y)=>{const nextX=x-center.x,nextY=y-center.y;if(Math.sqrt(3)*Math.abs(nextX)+Math.abs(nextY)>Math.sqrt(3)*.79)return false;if(roadSegments.some(({a,b})=>distanceToSegment(x,y,a.x,a.y,b.x,b.y)<.115))return false;return !Object.values(shownStructures).some(structure=>{const node=world.nodes[structure.nodeId];return node&&Math.hypot(x-node.x,y-node.y)<.27;});});agent.speed=baseSpeed;}const blocked=animal.tileId===robberTileId;
 const progress=escapeProgress.get(animal)??0;
 if(!shadow&&mesh===sheepAnimationMeshes.find(entry=>!entry.shadow)?.mesh){
  const near=!!cursor&&!!agent&&Math.hypot(agent.x-cursor.x,agent.y-cursor.y)<1.05;
  if(near&&!cursorFleeing.has(animal)){cursorFleeing.add(animal);onFlee?.();}else if(!near)cursorFleeing.delete(animal);
 }
 const homeTile=world.tiles[animal.tileId],cx=homeTile?1.5*homeTile.q:base.x,cy=homeTile?Math.sqrt(3)*(homeTile.r+homeTile.q/2):base.y;
 const ax=agent?.x??base.x,ay=agent?.y??base.y,angle=Math.atan2(ay-cy,ax-cx)||0;
 const x=ax+Math.cos(angle)*progress*.5,y=ay+Math.sin(angle)*progress*.5,heading=blocked&&progress>0?angle:agent?.heading??base.rotation,phase=animal.x*17.3+animal.y*31.7,gait=Math.abs(Math.sin(time*8+phase))*.008;dummy.position.set(x,y,(base.z??.012)+(shadow?0:gait)+sampleTerrainHeight(world,x,y));dummy.rotation.set(0,0,heading);const visibility=1-progress;if(shadow)dummy.scale.set(.2*base.scale*visibility,.11*base.scale*visibility,1);else dummy.scale.setScalar(base.scale*visibility);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;}};
 return{group,geometries,materials,sheepCount:sheep.length,grassCount:grass.length,update,updateGrass(time:number,wind:number,strength:number,pointer:THREE.Vector4){
  grassUniforms.time.value=time;grassUniforms.wind.value.set(Math.cos(wind),Math.sin(wind));
  grassUniforms.strength.value=Math.max(0,strength)/.72;grassUniforms.pointer.value.copy(pointer);
 }};
}
