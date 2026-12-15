import * as THREE from 'three';
import type {Road,Structure} from '@hexlands/engine';
import type {WorldGraph} from '@hexlands/world';
import {distanceToSegment} from '../../roadGeometry';
import {composePasture,type MeadowDetail,type SheepPlacement} from './pastureComposition';
import {createGrassTuftGeometry,createMeadowFlowerGeometry,createSheepGeometries} from './pastureModels';
import {PASTURE_PALETTE as p} from './pasturePalette';
import type {MaterialRuntime} from '../../materials/materialRegistry';

export interface PastureRenderOptions{sheepDensity?:number;grassDensity?:number;showInfrastructure?:boolean}
export interface PastureLayer{group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];sheepCount:number;grassCount:number;update:(time:number)=>void}
type RoadSegment={a:WorldGraph['nodes'][string];b:WorldGraph['nodes'][string]};
const woolColors=['#fff7e6','#eee1c8','#f8f2e3','#e8dfce'].map(color=>new THREE.Color(color));

export function createPastureLayer(world:WorldGraph,roads:Record<string,Road>,structures:Record<string,Structure>,options:PastureRenderOptions={},materialRuntime?:MaterialRuntime):PastureLayer{
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],sheep:SheepPlacement[]=[],grass:MeadowDetail[]=[],flowers:MeadowDetail[]=[],sheepAnimationMeshes:{mesh:THREE.InstancedMesh;items:{x:number;y:number;rotation:number;scale:number;color?:THREE.Color;z?:number}[];animals:SheepPlacement[];shadow:boolean}[]=[],shownRoads=options.showInfrastructure===false?{}:roads,shownStructures=options.showInfrastructure===false?{}:structures,roadSegments=Object.values(shownRoads).map(road=>{const connection=world.connections[road.connectionId];if(!connection)return null;const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];return a&&b?{a,b}:null;}).filter((segment):segment is RoadSegment=>segment!==null);
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='pasture'){
  const composition=composePasture(world,tile,{sheepDensity:options.sheepDensity,grassDensity:options.grassDensity,roads:shownRoads,structures:shownStructures});sheep.push(...composition.sheep);grass.push(...composition.grass);flowers.push(...composition.flowers);
 }
 const addInstances=(geometry:THREE.BufferGeometry,items:{x:number;y:number;rotation:number;scale:number;color?:THREE.Color;z?:number}[],color:string,transparent:boolean,castsShadow=false,materialId?:'vegetation.grass-blades'|'vegetation.broadleaf-foliage',animateSheep?:SheepPlacement[])=>{
  if(!items.length)return;geometries.push(geometry);const vertexColors=geometry.getAttribute('color')!==undefined,parameters={color:vertexColors?'#ffffff':color,roughness:.96,flatShading:true,vertexColors,side:THREE.DoubleSide,transparent,opacity:transparent?.32:1,depthWrite:!transparent},material=materialId&&materialRuntime?materialRuntime.standard(materialId,{tint:vertexColors?'#ffffff':color},parameters):new THREE.MeshStandardMaterial(parameters);materials.push(material);
  const mesh=new THREE.InstancedMesh(geometry,material,items.length),dummy=new THREE.Object3D();mesh.castShadow=castsShadow&&!transparent;mesh.receiveShadow=false;
  for(const [index,item] of items.entries()){dummy.position.set(item.x,item.y,item.z??.018);dummy.rotation.set(0,0,item.rotation);dummy.scale.setScalar(item.scale);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);if(item.color)mesh.setColorAt(index,item.color);}
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();if(animateSheep){mesh.raycast=()=>{};sheepAnimationMeshes.push({mesh,items,animals:animateSheep,shadow:false});}group.add(mesh);
 };
 const sheepNearRoad=(item:SheepPlacement)=>roadSegments.some(({a,b})=>distanceToSegment(item.x,item.y,a.x,a.y,b.x,b.y)<.205),sheepGroups:[SheepPlacement[],SheepPlacement[]]=[[],[]];for(const item of sheep)sheepGroups[item.faded||sheepNearRoad(item)?1:0].push(item);
 if(sheepGroups[0].length){const shadowGeometry=new THREE.CircleGeometry(1,12),shadowMaterial=new THREE.MeshBasicMaterial({color:'#536d44',transparent:true,opacity:.14,depthWrite:false}),shadowMesh=new THREE.InstancedMesh(shadowGeometry,shadowMaterial,sheepGroups[0].length),dummy=new THREE.Object3D();geometries.push(shadowGeometry);materials.push(shadowMaterial);shadowMesh.renderOrder=1;shadowMesh.castShadow=false;shadowMesh.receiveShadow=false;for(const [index,item] of sheepGroups[0].entries()){dummy.position.set(item.x,item.y,.014);dummy.scale.set(.2*item.scale,.11*item.scale,1);dummy.updateMatrix();shadowMesh.setMatrixAt(index,dummy.matrix);}shadowMesh.instanceMatrix.needsUpdate=true;shadowMesh.computeBoundingSphere();shadowMesh.raycast=()=>{};sheepAnimationMeshes.push({mesh:shadowMesh,items:sheepGroups[0].map(item=>({x:item.x,y:item.y,rotation:item.rotation,scale:item.scale,z:.014})),animals:sheepGroups[0],shadow:true});group.add(shadowMesh);}
 const animalParts=createSheepGeometries(),sheepInstances=(items:SheepPlacement[])=>items.map(item=>({x:item.x,y:item.y,rotation:item.rotation,scale:item.scale,color:woolColors[item.woolColor],z:.012}));
 for(const [partIndex,partName] of (['wool','face','muzzle','ears','eyes','legs'] as const).entries()){
  const geometry=animalParts[partName],isWool=partName==='wool';for(const [groupIndex,items] of sheepGroups.entries())addInstances(geometry,sheepInstances(items),isWool?'#ffffff':partName==='muzzle'?'#bda990':partName==='legs'?'#594a3c':partName==='ears'?'#765d4b':partName==='eyes'?'#2f2924':'#514438',groupIndex===1,false,undefined,items);
  void partIndex;
 }
 const grassGroups:[MeadowDetail[],MeadowDetail[]]=[[],[]];for(const item of grass){const fades=item.faded||roadSegments.some(({a,b})=>distanceToSegment(item.x,item.y,a.x,a.y,b.x,b.y)<.115);grassGroups[fades?1:0].push(item);}
 const grassGeometry=createGrassTuftGeometry();for(const [groupIndex,items] of grassGroups.entries())addInstances(grassGeometry,items.map(item=>({x:item.x,y:item.y,rotation:item.rotation,scale:item.scale,z:.016})),p.grass,groupIndex===1,false,'vegetation.grass-blades');
 const flowerGroups:[MeadowDetail[],MeadowDetail[]]=[[],[]];for(const item of flowers){const fades=item.faded||roadSegments.some(({a,b})=>distanceToSegment(item.x,item.y,a.x,a.y,b.x,b.y)<.11);flowerGroups[fades?1:0].push(item);}
 const flowerGeometry=createMeadowFlowerGeometry();for(const [groupIndex,items] of flowerGroups.entries())addInstances(flowerGeometry,items.map(item=>({x:item.x,y:item.y,rotation:item.rotation,scale:item.scale,color:new THREE.Color(item.colorIndex===0?p.flower:p.flowerLight),z:.016})),'#ffffff',groupIndex===1,false,'vegetation.broadleaf-foliage');
 const update=(time:number)=>{const dummy=new THREE.Object3D();for(const {mesh,items,animals,shadow} of sheepAnimationMeshes){for(let index=0;index<items.length;index++){const base=items[index]!,animal=animals[index]!,phase=animal.x*17.3+animal.y*31.7,indexPhase=index*2.399;dummy.position.set(base.x+Math.sin(time*.36+phase+indexPhase)*.072,base.y+Math.cos(time*.31+phase*.7+indexPhase)*.055,base.z??.012);dummy.rotation.set(0,0,base.rotation+Math.sin(time*.28+phase)*.09);if(shadow)dummy.scale.set(.2*base.scale,.11*base.scale,1);else dummy.scale.set(base.scale,base.scale,base.scale);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;}};
 return{group,geometries,materials,sheepCount:sheep.length,grassCount:grass.length,update};
}
