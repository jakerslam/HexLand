import {riverVisualOccupies as riverOccupies} from '../../riverChannel';
import {cloverCover} from '../groundCover';
import {createLeafLitterGeometry} from './leafLitter';
import {createGrassTuftGeometry} from '../pasture/pastureModels';
import {terrainSurfaceHeight} from '../terrainPlacement';
import {sampleTerrainHeight,sampleTerrainInfluences,sampleGeologicalExposure,seededRandom} from '@hexlands/world';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {Road,Structure} from '@hexlands/engine';
import type {WorldGraph,TerrainTransitionSettings} from '@hexlands/world';
import type {DetailPlacement,ForestVariant,TreeModel,TreePlacement} from './forestComposition';
import {composeForest} from './forestComposition';
import {tileAtVegetationPoint,vegetationForWorld,TREE_DIMENSIONS,type TreeSpecies,type TreeAge} from './vegetationPlacement';
import {createWoodlandTree} from './woodlandModels';
import {createPreviousWoodlandTree} from './previousWoodlandModels';
import {applyWoodlandSurfaces} from './woodlandMaterials';
import {normalizeWoodlandSettings,type WoodlandSettings} from './woodlandSettings';
import {woodlandClearings} from './woodlandClearings';
import {createWoodlandDiagnostics,type WoodlandDiagnostic} from './woodlandDiagnostics';
import {FOREST_PALETTE} from './forestPalette';
import {createBushGeometry,createFernGeometry,createMushroomGeometry,createFlowerGeometry,createGrassGeometry,createLogGeometry,createRockGeometry,createStumpGeometry} from './forestModels';
import {distanceToSegment} from '../../roadGeometry';
import {MATERIAL_DEFINITIONS,type MaterialId,type MaterialRuntime} from '../../materials/materialRegistry';

export interface ForestRenderOptions{detailFocus?:'log'|'rock'|'floor';treeCraft?:'refined'|'previous';plainMaterials?:boolean;woodland?:Partial<WoodlandSettings>;diagnostics?:boolean;diagnosticMode?:WoodlandDiagnostic;treeFocus?:TreeSpecies|'compare-species'|'compare-ages';treeFocusAge?:TreeAge;treeFocusSpecies?:TreeSpecies;density?:number;detailDensity?:number;variant?:ForestVariant|'auto';species?:'pine'|'broadleaf'|'mixed';variantByTile?:Record<string,ForestVariant>;treeModelStyle?:'procedural'|'kaykit';treeModelPreview?:string;showProductivity?:boolean;showBoundaries?:boolean;showInfrastructure?:boolean;/** Direction from which sunlight hits the board, measured in board-plane degrees. */sunDirection?:number;/** @deprecated Use sunDirection. */lightDirection?:number;lightIntensity?:number;ambientIntensity?:number;lightColor?:string;hemisphereSkyColor?:string;hemisphereGroundColor?:string;shadowIntensity?:number;shadows?:boolean;backgroundColor?:string;cameraTilt?:number;cameraRotation?:number;zoom?:number;gallery?:boolean;wireframe?:boolean}
export interface ForestLayer{group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];treeCount:number;speciesCounts:Record<TreeSpecies,number>;detailCount:number;syncInfrastructure:(roads:Record<string,Road>,structures:Record<string,Structure>)=>void;updateWind:(seconds:number,windDirection:number,paused:boolean,strength?:number,zoom?:number,interaction?:{value:THREE.Vector4})=>void}
export interface ForestRenderOptions{terrainTransitions?:TerrainTransitionSettings;paintover?:boolean}
type RoadSegment={a:WorldGraph['nodes'][string];b:WorldGraph['nodes'][string]};
const worldPosition=(q:number,r:number)=>({x:1.5*q,y:Math.sqrt(3)*(r+q/2)});
type KayKitTreeTemplate={geometry:THREE.BufferGeometry;material:THREE.Material;height:number};
const KAYKIT_TREE_PREVIEWS=['Tree_1_A_Color1','Tree_1_B_Color1','Tree_1_C_Color1','Tree_2_A_Color1','Tree_2_B_Color1','Tree_2_C_Color1','Tree_2_D_Color1','Tree_2_E_Color1','Tree_3_A_Color1','Tree_3_B_Color1','Tree_3_C_Color1','Tree_4_A_Color1','Tree_4_B_Color1','Tree_4_C_Color1'] as const;
const KAYKIT_TREE_FILES={broadleaf:[],mature:['Tree_4_A_Color1'],medium:['Tree_4_B_Color1'],young:['Tree_4_C_Color1']} as const;
let kayKitTreeRequest:Promise<Record<string,KayKitTreeTemplate>>|null=null;
function loadKayKitTreeTemplates(){
 if(kayKitTreeRequest)return kayKitTreeRequest;
 const loader=new GLTFLoader(),ids=[...KAYKIT_TREE_PREVIEWS];
 kayKitTreeRequest=Promise.all(ids.map(async id=>{
  const gltf=await loader.loadAsync(`/assets/forest/kaykit/${id}.gltf`),root=gltf.scene;root.updateMatrixWorld(true);
  let sourceMesh:THREE.Mesh|undefined;root.traverse(object=>{if(!sourceMesh&&object instanceof THREE.Mesh)sourceMesh=object;});
  if(!sourceMesh)throw new Error(`KayKit tree model ${id} has no mesh.`);
  const geometry=sourceMesh.geometry.clone().applyMatrix4(sourceMesh.matrixWorld).rotateX(Math.PI/2);geometry.computeBoundingBox();
  const bounds=geometry.boundingBox!;geometry.translate(-(bounds.min.x+bounds.max.x)/2,-(bounds.min.y+bounds.max.y)/2,-bounds.min.z);geometry.computeBoundingBox();geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const material=(Array.isArray(sourceMesh.material)?sourceMesh.material[0]:sourceMesh.material).clone();
  if(material instanceof THREE.MeshStandardMaterial)material.roughness=.92;
  return[id,{geometry,material,height:geometry.boundingBox!.max.z} as KayKitTreeTemplate] as const;
 })).then(entries=>{
  const sharedMap=entries.map(([,template])=>template.material).find((material):material is THREE.MeshStandardMaterial=>material instanceof THREE.MeshStandardMaterial&&material.map!==null)?.map??null;
  if(sharedMap)for(const [,template] of entries)if(template.material instanceof THREE.MeshStandardMaterial){if(template.material.map&&template.material.map!==sharedMap)template.material.map.dispose();template.material.map=sharedMap;template.material.needsUpdate=true;}
  return Object.fromEntries(entries);
 });
 return kayKitTreeRequest;
}

export function createForestLayer(world:WorldGraph,roads:Record<string,Road>,structures:Record<string,Structure>,options:ForestRenderOptions={},materialRuntime?:MaterialRuntime):ForestLayer{
 const groundAt=(x:number,y:number)=>{const tile=tileAtVegetationPoint(world,x,y);return tile&&['mountain','clay'].includes(tile.terrainId)?terrainSurfaceHeight(world,x,y,[tile.id]):sampleTerrainHeight(world,x,y);};
 const group=new THREE.Group(),proceduralTrees=new THREE.Group(),proceduralBroadleaf=new THREE.Group(),proceduralConifers=new THREE.Group(),assetTrees=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],trees:Record<TreeModel,TreePlacement[]>={broadleaf:[],mature:[],medium:[],young:[]},details:Record<DetailPlacement['kind'],DetailPlacement[]>={rock:[],bush:[],log:[],grass:[],stump:[],flower:[],fern:[],mushroom:[]};
 proceduralTrees.add(proceduralBroadleaf,proceduralConifers);group.add(proceduralTrees,assetTrees);assetTrees.visible=false;
 const visibleRoads=options.showInfrastructure===false?{}:roads,visibleStructures=options.showInfrastructure===false?{}:structures;
 const roadSegments=Object.values(visibleRoads).map(road=>{const connection=world.connections[road.connectionId];if(!connection)return null;const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];return a&&b?{a,b}:null;}).filter((segment):segment is RoadSegment=>segment!==null);
 const woodland=normalizeWoodlandSettings(options.woodland);
 let vegetation=vegetationForWorld(world,{woodland,transitions:options.terrainTransitions,density:options.density,profile:options.variant&&options.variant!=='auto'?options.variant:'mixed',species:options.species},tile=>options.variantByTile?.[tile.id]??(options.variant&&options.variant!=='auto'?options.variant:'mixed'));
 if(options.gallery&&options.treeFocus){
  const focus=options.treeFocus,tiles=Object.values(world.tiles).filter(tile=>tile.terrainId==='forest').sort((a,b)=>a.q-b.q||a.r-b.r);
  vegetation=tiles.map((tile,index)=>{
   const species:TreeSpecies=focus==='compare-species'?(['oak','pine','birch'] as const)[index%3]!:focus==='compare-ages'?(options.treeFocusSpecies??'oak'):focus;
   const age:TreeAge=focus==='compare-ages'?(['young','established','mature'] as const)[index%3]!: (options.treeFocusAge??'mature');
   const dim=TREE_DIMENSIONS[species][age],center=worldPosition(tile.q,tile.r);
   return{id:`study:${tile.id}`,tileId:tile.id,x:center.x,y:center.y+.14,species,age,...dim,rotation:index*1.7,tint:1};
  });
 }
 const woodedTiles=new Set(vegetation.map(point=>point.tileId));
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='forest'||woodedTiles.has(tile.id)){
  const composition=composeForest(world,tile,{density:options.density,detailDensity:options.detailDensity,variant:options.variantByTile?.[tile.id]??options.variant,species:options.species,roads:visibleRoads,structures:visibleStructures,vegetation,woodland}),center=worldPosition(tile.q,tile.r);
  for(const tree of composition.trees){const x=tree.x+center.x,y=tree.y+center.y;if(!riverOccupies(world,x,y,tree.trunkRadius))trees[tree.model].push({...tree,x,y});}
  for(const detail of tile.terrainId!=='forest'||options.gallery&&options.treeFocus?[]:composition.details){const x=detail.x+center.x,y=detail.y+center.y;if(!riverOccupies(world,x,y,detail.kind==="log"?detail.size*.12:detail.kind==="bush"?detail.size*.09:.035))details[detail.kind].push({...detail,x,y});}
 }
 // Loose stones thin out beyond exposed formations using the shared field.
 if(options.terrainTransitions?.enabled&&options.terrainTransitions.geology>0){
  for(const tile of Object.values(world.tiles)){
   if(!['forest','pasture','farmland'].includes(tile.terrainId))continue;
   const center=worldPosition(tile.q,tile.r),random=seededRandom((world.seed^Math.imul(tile.q+101,73856093)^Math.imul(tile.r+101,19349663))>>>0);
   for(let i=0;i<16;i++){
    const x=center.x+(random()-.5)*1.5,y=center.y+(random()-.5)*1.3;
    const influence=sampleTerrainInfluences(world,x,y,options.terrainTransitions);
    const exposure=sampleGeologicalExposure(world,x,y,options.terrainTransitions);
    if(influence.mountain+influence.clay<.05||random()>exposure*options.terrainTransitions.geology*.65)continue;
    details.rock.push({x,y,kind:'rock',size:.4+random()*.65,rotation:random()*Math.PI*2,color:'#8a9182',faded:false});
   }
  }
 }
 if(options.gallery&&options.detailFocus){
  for(const list of Object.values(trees))list.length=0;
  for(const list of Object.values(details))list.length=0;
  if(options.detailFocus!=='floor'){
   details[options.detailFocus].push({x:0,y:0,kind:options.detailFocus,size:2.4,rotation:.4,color:'#ffffff',faded:false});
  }
 }
 const makeMaterial=(id:MaterialId,color:string,extra:THREE.MeshStandardMaterialParameters={})=>{const material=materialRuntime?.standard(id,{tint:extra.vertexColors?'#ffffff':color},{roughness:.92,...extra})??new THREE.MeshStandardMaterial({color,roughness:.92,...extra});materials.push(material);return material;};
 const addInstanced=(geometry:THREE.BufferGeometry,material:THREE.Material,items:{x:number;y:number;rotation:number;scale:THREE.Vector3;color?:string;z?:number}[],castsShadow=false,target=group)=>{
  if(!items.length)return null;const mesh=new THREE.InstancedMesh(geometry,material,items.length),dummy=new THREE.Object3D();geometries.push(geometry);mesh.castShadow=castsShadow;mesh.receiveShadow=false;
  items.forEach((item,index)=>{dummy.position.set(item.x,item.y,(item.z??.015)+groundAt(item.x,item.y));dummy.rotation.set(0,0,item.rotation);dummy.scale.copy(item.scale);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);if(item.color)mesh.setColorAt(index,new THREE.Color(item.color));});mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();target.add(mesh);return mesh;
 };
 const allTrees=[...trees.broadleaf,...trees.mature,...trees.medium,...trees.young];
 const overlapsRoad=(tree:TreePlacement)=>roadSegments.some(({a,b})=>distanceToSegment(tree.x,tree.y,a.x,a.y,b.x,b.y)<.08+tree.width*.2),fadesTree=(tree:TreePlacement)=>tree.faded||overlapsRoad(tree);
 const visibilityBatches:{mesh:THREE.InstancedMesh;points:{x:number;y:number;radius:number}[];matrices:THREE.Matrix4[];hidden:boolean[]}[]=[];
 const registerVisibility=(mesh:THREE.InstancedMesh,points:{x:number;y:number;radius:number}[])=>{
  const matrices=points.map((_,index)=>{const matrix=new THREE.Matrix4();mesh.getMatrixAt(index,matrix);return matrix;});
  visibilityBatches.push({mesh,points,matrices,hidden:points.map(()=>false)});
 };
 const contactCount=allTrees.length+details.rock.length;
 if(contactCount){
  const geometry=new THREE.CircleGeometry(1,16),rgba:number[]=[];for(let i=0;i<geometry.getAttribute('position').count;i++)rgba.push(1,1,1,i===0?1:0);geometry.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));const material=new THREE.MeshBasicMaterial({color:'#263d23',vertexColors:true,transparent:true,opacity:Math.min(.45,.32*woodland.contactShadow),depthWrite:false}),shadows=new THREE.InstancedMesh(geometry,material,contactCount),dummy=new THREE.Object3D();
  geometries.push(geometry);materials.push(material);shadows.renderOrder=1;
  const points:{x:number;y:number;radius:number}[]=[];
  for(const tree of allTrees){const sun=(options.sunDirection??315)*Math.PI/180;dummy.position.set(tree.x-Math.cos(sun)*tree.radius*.15,tree.y-Math.sin(sun)*tree.radius*.15,.039+groundAt(tree.x,tree.y));dummy.rotation.z=sun;dummy.scale.set(tree.radius*1.05,tree.radius*.75,1);dummy.updateMatrix();shadows.setMatrixAt(points.length,dummy.matrix);points.push({x:tree.x,y:tree.y,radius:tree.radius*.65});}
  for(const rock of details.rock){dummy.position.set(rock.x,rock.y,.039+groundAt(rock.x,rock.y));dummy.rotation.z=rock.rotation;dummy.scale.set(rock.size*.075,rock.size*.055,1);dummy.updateMatrix();shadows.setMatrixAt(points.length,dummy.matrix);points.push({x:rock.x,y:rock.y,radius:rock.size*.065});}
  shadows.instanceMatrix.needsUpdate=true;shadows.computeBoundingSphere();group.add(shadows);registerVisibility(shadows,points);
 }
 // Store the original matrices once. Infrastructure edits only change affected
 // instance matrices, leaving tree identities and geometry untouched.
 const windUniforms={time:{value:0},direction:{value:new THREE.Vector2(1,0)},strength:{value:1},pointer:{value:new THREE.Vector4()}};
 const treeBatches:{mesh:THREE.InstancedMesh;items:TreePlacement[];matrices:THREE.Matrix4[];hidden:boolean[];full:THREE.BufferGeometry;distance?:THREE.BufferGeometry;species:TreeSpecies;age:TreeAge}[]=[];
 const coolPine=new THREE.Color('#b2dcce');
 const goldenLeaf=new THREE.Color('#ffe38a');
 const springLeaf=new THREE.Color('#e9f9b0');
 const instanceTint=new THREE.Color();
 const treeMaterial=makeMaterial('vegetation.broadleaf-foliage','#ffffff',{vertexColors:true,roughness:1,side:THREE.DoubleSide,map:null});
 const applyWoodlandWind=(material:THREE.Material,amplitude:number,top:number)=>{
  const previous=material.onBeforeCompile;
  material.onBeforeCompile=(shader,renderer)=>{
   previous.call(material,shader,renderer);
   shader.uniforms.woodlandPointer=windUniforms.pointer;shader.uniforms.woodlandTime=windUniforms.time;shader.uniforms.woodlandDirection=windUniforms.direction;shader.uniforms.woodlandStrength=windUniforms.strength;
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float woodlandTime; uniform vec2 woodlandDirection; uniform float woodlandStrength; uniform vec4 woodlandPointer;')
    .replace('#include <begin_vertex>',`#include <begin_vertex>
     #ifdef USE_INSTANCING
      vec2 origin = instanceMatrix[3].xy;
      float phase = dot(origin, woodlandDirection) * 1.7 - woodlandTime * 0.85;
      float bend = smoothstep(0.0, ${top.toFixed(3)}, position.z) * woodlandStrength;
      vec2 worldBend = woodlandDirection * (sin(phase) + 0.2 * sin(phase * 2.1 + origin.y * 2.0)) * ${amplitude.toFixed(3)} * bend;
      vec2 localBend = vec2(dot(normalize(instanceMatrix[0].xy), worldBend), dot(normalize(instanceMatrix[1].xy), worldBend));
      vec2 push = woodlandPointer.zw * (1.0 - smoothstep(0.1, 0.95, distance(origin, woodlandPointer.xy)));
      vec2 localPush = vec2(dot(normalize(instanceMatrix[0].xy), push), dot(normalize(instanceMatrix[1].xy), push));
      transformed.xy += localBend + localPush * ${amplitude.toFixed(3)} * 2.0 * smoothstep(0.0, ${top.toFixed(3)}, position.z);
     #endif`);
  };
  material.customProgramCacheKey=()=> `hexland-woodland-wind-v3-${amplitude}-${top}`;
 };
 applyWoodlandWind(treeMaterial,.015,1.5);
 if(options.treeCraft!=='previous'&&!options.plainMaterials)applyWoodlandSurfaces(treeMaterial,woodland);
 for(const species of ['oak','pine','birch'] as TreeSpecies[])for(const age of ['young','established','mature'] as TreeAge[]){
  const items=allTrees.filter(tree=>tree.species===species&&tree.age===age);if(!items.length)continue;
  const geometry=options.treeCraft==='previous'?createPreviousWoodlandTree(species,age):createWoodlandTree(species,age);geometries.push(geometry);
  const mesh=new THREE.InstancedMesh(geometry,treeMaterial,items.length),dummy=new THREE.Object3D(),dim=TREE_DIMENSIONS[species][age],matrices:THREE.Matrix4[]=[];
  mesh.castShadow=true;mesh.receiveShadow=true;
  items.forEach((tree,index)=>{dummy.position.set(tree.x,tree.y,.045+groundAt(tree.x,tree.y));dummy.rotation.z=tree.rotation;dummy.scale.set(tree.radius/dim.radius,tree.radius/dim.radius,tree.height/dim.height);dummy.updateMatrix();matrices.push(dummy.matrix.clone());mesh.setMatrixAt(index,dummy.matrix);instanceTint.setScalar(tree.tint);
   if(options.paintover){
    // Choose canopy accents from position so the same tree keeps its color
    // across LOD changes and infrastructure updates.
    const patch=Math.sin(tree.x*4.7+tree.y*3.1);
    const accent=species==='pine'?coolPine:patch>.78?goldenLeaf:springLeaf;
    instanceTint.lerp(accent,species==='pine'?.34:patch>.78?.44:.19);
   }
   mesh.setColorAt(index,instanceTint);});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
  (species==='pine'?proceduralConifers:proceduralBroadleaf).add(mesh);
  treeBatches.push({mesh,items,matrices,hidden:items.map(()=>false),full:geometry,species,age});
 }
 if(options.treeModelStyle!=='procedural'&&allTrees.length){
  loadKayKitTreeTemplates().then(templates=>{
   if(!group.parent)return;
   const byModel=new Map<string,TreePlacement[]>();
   const focusedSample=Boolean(options.treeModelPreview&&options.treeModelPreview!=='mix');for(const [kind,placements] of Object.entries(trees) as [TreeModel,TreePlacement[]][]){if(!focusedSample&&kind==='broadleaf')continue;const ids=focusedSample?[options.treeModelPreview!]:KAYKIT_TREE_FILES[kind];if(!ids.length)continue;placements.forEach((tree,index)=>{const id=ids[index%ids.length],list=byModel.get(id)??[];list.push(tree);byModel.set(id,list);});}
   for(const [id,placements] of byModel){const template=templates[id];if(!template||!placements.length)continue;const split=[placements.filter(tree=>!fadesTree(tree)),placements.filter(fadesTree)];
    for(const [faded,instances] of split.entries()){if(!instances.length)continue;const geometry=template.geometry.clone(),material=template.material.clone();if(material instanceof THREE.MeshStandardMaterial){material.roughness=.92;material.flatShading=true;material.side=THREE.DoubleSide;material.needsUpdate=true;if(faded){material.transparent=true;material.opacity=.3;material.depthWrite=false;}}const mesh=new THREE.InstancedMesh(geometry,material,instances.length),dummy=new THREE.Object3D();mesh.castShadow=!faded;mesh.receiveShadow=false;
     instances.forEach((tree,index)=>{dummy.position.set(tree.x,tree.y,.045+groundAt(tree.x,tree.y));dummy.quaternion.setFromAxisAngle(new THREE.Vector3(0,0,1),tree.rotation);dummy.scale.setScalar(tree.height/template.height*.68);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();assetTrees.add(mesh);geometries.push(geometry);materials.push(material);
    }
   }
   if(assetTrees.children.length){if(options.treeModelPreview==='mix'){proceduralBroadleaf.visible=true;proceduralConifers.visible=false;}else proceduralTrees.visible=false;assetTrees.visible=true;}
  }).catch(error=>console.warn('KayKit forest model preview failed; keeping procedural trees.',error));
 }
 const makeItems=(kind:DetailPlacement['kind'],color?:string,size=1)=>details[kind].map(detail=>{const scale=detail.size*size,radius=kind==='rock'||kind==='bush'?scale:kind==='flower'?.06*scale:0;return{x:detail.x,y:detail.y,rotation:detail.rotation,scale:new THREE.Vector3(scale,scale,scale),color:color??detail.color,z:.05+radius,faded:detail.faded};});
 const addDetails=(geometry:THREE.BufferGeometry,id:MaterialId,color:string,items:({x:number;y:number;rotation:number;scale:THREE.Vector3;color?:string;z?:number;faded:boolean})[],castsShadow:boolean,extra:THREE.MeshStandardMaterialParameters={})=>{
  const material=makeMaterial(id,color,extra);
  if(id==='vegetation.grass-blades')applyWoodlandWind(material,.024,.18);
  const mesh=addInstanced(geometry,material,items,castsShadow);
  if(mesh){
   // Use the actual mesh dimensions. Grass is already modeled at world size.
   geometry.computeBoundingBox();const box=geometry.boundingBox!;
   const rx=Math.max(Math.abs(box.min.x),Math.abs(box.max.x)),ry=Math.max(Math.abs(box.min.y),Math.abs(box.max.y));
   registerVisibility(mesh,items.map(item=>({x:item.x,y:item.y,radius:Math.hypot(rx*item.scale.x,ry*item.scale.y)})));
  }
 };
 addDetails(createRockGeometry(),'terrain.gravel',FOREST_PALETTE.rock,makeItems('rock',undefined,.065),true,{vertexColors:true,map:null});
 addDetails(createBushGeometry(),'vegetation.bush-foliage','#ffffff',makeItems('bush',undefined,.115),true);
 addDetails(createLogGeometry(),'architecture.wood-planks','#ffffff',details.log.map(item=>({x:item.x,y:item.y,rotation:item.rotation,scale:new THREE.Vector3(item.size*.34,item.size*.22,item.size*.3),z:.08,faded:item.faded})),true,{vertexColors:true,map:null,side:THREE.DoubleSide});
 // Match pasture density across the full hex, including shared edges.
 const forestGrass:{x:number;y:number;rotation:number;scale:THREE.Vector3;faded:boolean}[]=[];
 for(const tile of Object.values(world.tiles)){
  if(tile.terrainId!=='forest'||options.gallery&&options.treeFocus)continue;
  const random=seededRandom((world.seed^Math.imul(tile.q+101,73856093)^Math.imul(tile.r+103,19349663))>>>0);
  const center=worldPosition(tile.q,tile.r);
  for(let i=0;i<Math.round(2720*woodland.grassDensity);i++){
   const x=random()*2-1,y=(random()*2-1)*Math.sqrt(3)/2;
   if(Math.sqrt(3)*Math.abs(x)+Math.abs(y)>Math.sqrt(3))continue;
   const scale=.72+random()*.66;
   if(riverOccupies(world,center.x+x,center.y+y,.015))continue;
   forestGrass.push({x:center.x+x,y:center.y+y,rotation:random()*Math.PI*2,scale:new THREE.Vector3(scale,scale,scale),faded:false});
  }
 }
 // Fallen leaves gather in the same world-space colonies as meadow ground cover.
 const litter:{x:number;y:number;rotation:number;scale:THREE.Vector3;z:number;faded:boolean}[]=[];
 if(woodland.leafLitter>0)for(const tile of Object.values(world.tiles)){
  if(tile.terrainId!=='forest'||options.gallery&&options.treeFocus)continue;
  for(const patch of cloverCover(world,tile)){
   if(patch.tint>Math.min(.5,.24*woodland.leafLitter))continue;
   if(riverOccupies(world,patch.x,patch.y,.025))continue;
   const size=.8+patch.scale*.5;
   litter.push({x:patch.x,y:patch.y,rotation:patch.rotation,scale:new THREE.Vector3(size,size,size),z:.026,faded:false});
  }
 }
 addDetails(createLeafLitterGeometry(),'terrain.forest-soil','#ffffff',litter,false,{vertexColors:true,side:THREE.DoubleSide,map:null});
 const forestFloorColor=MATERIAL_DEFINITIONS['terrain.forest-soil'].baseColor;
 addDetails(createGrassTuftGeometry(forestFloorColor),'vegetation.grass-blades',forestFloorColor,forestGrass,false,{vertexColors:true,side:THREE.DoubleSide,map:null});
 addDetails(createGrassGeometry(),'vegetation.grass-blades',FOREST_PALETTE.fern,makeItems('grass',FOREST_PALETTE.fern),false,{vertexColors:true,side:THREE.DoubleSide});
 addDetails(createMushroomGeometry(),'vegetation.broadleaf-foliage','#ffffff',makeItems('mushroom'),false,{vertexColors:true,map:null});
 addDetails(createFernGeometry(),'vegetation.grass-blades',FOREST_PALETTE.fern,makeItems('fern',FOREST_PALETTE.fern),false,{vertexColors:true,side:THREE.DoubleSide});
 addDetails(createStumpGeometry(),'vegetation.tree-bark',FOREST_PALETTE.trunk,makeItems('stump'),true);
 addDetails(createFlowerGeometry(),'vegetation.broadleaf-foliage',FOREST_PALETTE.flower,makeItems('flower',FOREST_PALETTE.flower),false);

 const diagnosticMode=options.diagnosticMode??(options.diagnostics?'radii':'off');
 if(options.gallery&&diagnosticMode!=='off'){
  const overlay=createWoodlandDiagnostics(world,allTrees,woodland,diagnosticMode);
  group.add(overlay.group);geometries.push(...overlay.geometries);materials.push(...overlay.materials);
 }
 const clearingGroup=new THREE.Group();group.add(clearingGroup);
 const clearingDebugMaterial=options.gallery&&diagnosticMode==='infrastructure'?new THREE.MeshBasicMaterial({color:'#ffae45',wireframe:true,depthTest:false}):null;
 if(clearingDebugMaterial)materials.push(clearingDebugMaterial);
 const zero=new THREE.Matrix4().makeScale(.000001,.000001,.000001);zero.setPosition(0,0,-100);
 let clearingGeometry:THREE.BufferGeometry|null=null,lastInfrastructure=null as string|null;
 const clearingMaterial=new THREE.MeshStandardMaterial({color:'#796544',roughness:1,transparent:true,opacity:.48,vertexColors:true,depthWrite:false,side:THREE.DoubleSide});
 materials.push(clearingMaterial);
 function syncInfrastructure(nextRoads:Record<string,Road>,nextStructures:Record<string,Structure>){
  const signature=JSON.stringify([Object.values(nextRoads).map(road=>road.connectionId).sort(),Object.values(nextStructures).map(s=>[s.nodeId,s.level]).sort()]);if(signature===lastInfrastructure)return;lastInfrastructure=signature;
  const clearings=woodlandClearings(world,nextRoads,nextStructures,woodland),{segments,footprints}=clearings;
  for(const batch of treeBatches){
   let changed=false;
   batch.items.forEach((tree,index)=>{
    const hidden=clearings.intersects(tree.x,tree.y,tree.trunkRadius);
    if(hidden!==batch.hidden[index]){batch.hidden[index]=hidden;batch.mesh.setMatrixAt(index,hidden?zero:batch.matrices[index]!);changed=true;}
   });
   if(changed)batch.mesh.instanceMatrix.needsUpdate=true;
  }
  for(const batch of visibilityBatches){
   let changed=false;
   batch.points.forEach((point,index)=>{
    const hidden=clearings.intersects(point.x,point.y,point.radius);
    if(hidden!==batch.hidden[index]){batch.hidden[index]=hidden;batch.mesh.setMatrixAt(index,hidden?zero:batch.matrices[index]!);changed=true;}
   });
   if(changed)batch.mesh.instanceMatrix.needsUpdate=true;
  }
  // A thin earth verge follows the road footprint and small clearings frame buildings.
  clearingGroup.clear();if(clearingGeometry){clearingGeometry.dispose();const index=geometries.indexOf(clearingGeometry);if(index>=0)geometries.splice(index,1);clearingGeometry=null;}
  const positions:number[]=[],colors:number[]=[];
  const triangle=(a:number[],b:number[],c:number[],alphaA:number,alphaB:number,alphaC:number)=>{
   positions.push(...a,...b,...c);for(const alpha of [alphaA,alphaB,alphaC])colors.push(1,1,1,alpha);
  };
  for(const {a,b} of segments){
   if(!a.adjacentTileIds.some(id=>world.tiles[id]?.terrainId==='forest')&&!b.adjacentTileIds.some(id=>world.tiles[id]?.terrainId==='forest'))continue;
   const len=Math.hypot(b.x-a.x,b.y-a.y)||1,nx=-(b.y-a.y)/len,ny=(b.x-a.x)/len,z=.039;
   const offsets=[-1,-.55,0,.55,1],alpha=[0,.8,1,.8,0],width=woodland.roadClearance*1.65;
   const at=(p:{x:number;y:number},offset:number)=>[p.x+nx*offset*width,p.y+ny*offset*width,z];
   for(let i=0;i<offsets.length-1;i++){
    const p=at(a,offsets[i]!),q=at(b,offsets[i]!),r=at(b,offsets[i+1]!),s=at(a,offsets[i+1]!);
    triangle(p,q,r,alpha[i]!,alpha[i]!,alpha[i+1]!);triangle(p,r,s,alpha[i]!,alpha[i+1]!,alpha[i+1]!);
   }
  }
  for(const f of footprints)for(let i=0;i<24;i++){
   const point=(angle:number,scale:number)=>{const x=Math.cos(angle)*f.halfX*scale,y=Math.sin(angle)*f.halfY*scale;return[f.x+x*f.cos-y*f.sin,f.y+x*f.sin+y*f.cos,.039];};
   const a=i*Math.PI/12,b=(i+1)*Math.PI/12,p=point(a,1),q=point(b,1),r=point(a,1.5),s=point(b,1.5);
   triangle([f.x,f.y,.039],p,q,1,1,1);triangle(p,r,s,1,0,0);triangle(p,s,q,1,0,1);
  }
  if(positions.length){clearingGeometry=new THREE.BufferGeometry();clearingGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));clearingGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));clearingGeometry.computeVertexNormals();geometries.push(clearingGeometry);clearingGroup.add(new THREE.Mesh(clearingGeometry,clearingMaterial));if(clearingDebugMaterial)clearingGroup.add(new THREE.Mesh(clearingGeometry,clearingDebugMaterial));}
 }
 let distanceDetail=false;
 const updateWind=(seconds:number,windDirection:number,paused:boolean,strength=1,zoom=1,interaction?:{value:THREE.Vector4})=>{
  windUniforms.time.value=seconds;if(interaction&&!paused)windUniforms.pointer.value.copy(interaction.value);else windUniforms.pointer.value.set(0,0,0,0);
  const direction=options.woodland?.windDirection!==undefined?woodland.windDirection*Math.PI/180:windDirection;
  windUniforms.direction.value.set(Math.cos(direction),Math.sin(direction));windUniforms.strength.value=paused?0:woodland.windStrength*strength/.72;
  if(options.treeCraft==='previous')return;
  // Hysteresis avoids switching meshes repeatedly near a zoom threshold.
  const next=distanceDetail?zoom<1.3:zoom<1;
  if(next===distanceDetail)return;
  distanceDetail=next;
  for(const batch of treeBatches){
   if(next&&!batch.distance){batch.distance=createWoodlandTree(batch.species,batch.age,'distance');geometries.push(batch.distance);}
   batch.mesh.geometry=next?batch.distance!:batch.full;
   batch.mesh.computeBoundingSphere();
  }
 };
 syncInfrastructure(visibleRoads,visibleStructures);
 return{group,geometries,materials,treeCount:allTrees.length,speciesCounts:{oak:allTrees.filter(t=>t.species==='oak').length,pine:allTrees.filter(t=>t.species==='pine').length,birch:allTrees.filter(t=>t.species==='birch').length},detailCount:Object.values(details).reduce((sum,list)=>sum+list.length,0),syncInfrastructure,updateWind};
}
