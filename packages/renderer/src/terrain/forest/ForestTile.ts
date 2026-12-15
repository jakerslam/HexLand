import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {Road,Structure} from '@hexlands/engine';
import type {WorldGraph} from '@hexlands/world';
import type {DetailPlacement,ForestVariant,TreeModel,TreePlacement} from './forestComposition';
import {composeForest} from './forestComposition';
import {FOREST_PALETTE} from './forestPalette';
import {createBroadleafGeometry,createBushGeometry,createCanopyGeometry,createFlowerGeometry,createGrassGeometry,createLogGeometry,createRockGeometry,createStumpGeometry,createTrunkGeometry} from './forestModels';
import {distanceToSegment} from '../../roadGeometry';
import type {MaterialId,MaterialRuntime} from '../../materials/materialRegistry';

export interface ForestRenderOptions{density?:number;detailDensity?:number;variant?:ForestVariant|'auto';species?:'pine'|'broadleaf'|'mixed';variantByTile?:Record<string,ForestVariant>;treeModelStyle?:'procedural'|'kaykit';treeModelPreview?:string;showProductivity?:boolean;showBoundaries?:boolean;showInfrastructure?:boolean;/** Direction from which sunlight hits the board, measured in board-plane degrees. */sunDirection?:number;/** @deprecated Use sunDirection. */lightDirection?:number;lightIntensity?:number;ambientIntensity?:number;lightColor?:string;hemisphereSkyColor?:string;hemisphereGroundColor?:string;shadowIntensity?:number;shadows?:boolean;backgroundColor?:string;cameraTilt?:number;cameraRotation?:number;zoom?:number;gallery?:boolean;wireframe?:boolean}
export interface ForestLayer{group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];treeCount:number;detailCount:number}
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
 const group=new THREE.Group(),proceduralTrees=new THREE.Group(),proceduralBroadleaf=new THREE.Group(),proceduralConifers=new THREE.Group(),assetTrees=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],trees:Record<TreeModel,TreePlacement[]>={broadleaf:[],mature:[],medium:[],young:[]},details:Record<DetailPlacement['kind'],DetailPlacement[]>={rock:[],bush:[],log:[],grass:[],stump:[],flower:[]};
 proceduralTrees.add(proceduralBroadleaf,proceduralConifers);group.add(proceduralTrees,assetTrees);assetTrees.visible=false;
 const visibleRoads=options.showInfrastructure===false?{}:roads,visibleStructures=options.showInfrastructure===false?{}:structures;
 const roadSegments=Object.values(visibleRoads).map(road=>{const connection=world.connections[road.connectionId];if(!connection)return null;const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];return a&&b?{a,b}:null;}).filter((segment):segment is RoadSegment=>segment!==null);
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='forest'){
  const composition=composeForest(world,tile,{density:options.density,detailDensity:options.detailDensity,variant:options.variantByTile?.[tile.id]??options.variant,species:options.species,roads:visibleRoads,structures:visibleStructures}),center=worldPosition(tile.q,tile.r);
  for(const tree of composition.trees)trees[tree.model].push({...tree,x:tree.x+center.x,y:tree.y+center.y});
  for(const detail of composition.details)details[detail.kind].push({...detail,x:detail.x+center.x,y:detail.y+center.y});
 }
 const makeMaterial=(id:MaterialId,color:string,extra:THREE.MeshStandardMaterialParameters={})=>{const material=materialRuntime?.standard(id,{tint:extra.vertexColors?'#ffffff':color},{roughness:.92,...extra})??new THREE.MeshStandardMaterial({color,roughness:.92,...extra});materials.push(material);return material;};
 const addInstanced=(geometry:THREE.BufferGeometry,material:THREE.Material,items:{x:number;y:number;rotation:number;scale:THREE.Vector3;color?:string;z?:number}[],castsShadow=false,target=group)=>{
  if(!items.length)return null;const mesh=new THREE.InstancedMesh(geometry,material,items.length),dummy=new THREE.Object3D();geometries.push(geometry);mesh.castShadow=castsShadow;mesh.receiveShadow=false;
  items.forEach((item,index)=>{dummy.position.set(item.x,item.y,item.z??.015);dummy.rotation.set(0,0,item.rotation);dummy.scale.copy(item.scale);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);if(item.color)mesh.setColorAt(index,new THREE.Color(item.color));});mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();target.add(mesh);return mesh;
 };
 const allTrees=[...trees.broadleaf,...trees.mature,...trees.medium,...trees.young];
 const overlapsRoad=(tree:TreePlacement)=>roadSegments.some(({a,b})=>distanceToSegment(tree.x,tree.y,a.x,a.y,b.x,b.y)<.08+tree.width*.2),fadesTree=(tree:TreePlacement)=>tree.faded||overlapsRoad(tree),roadTrees=allTrees.filter(fadesTree),clearTrees=allTrees.filter(tree=>!fadesTree(tree));
 const clearRocks=details.rock.filter(rock=>!rock.faded&&!roadSegments.some(({a,b})=>distanceToSegment(rock.x,rock.y,a.x,a.y,b.x,b.y)<.12));
 const contactCount=clearTrees.length+clearRocks.length;if(contactCount){const geometry=new THREE.CircleGeometry(1,12),material=new THREE.MeshBasicMaterial({color:'#536441',transparent:true,opacity:.105,depthWrite:false}),shadows=new THREE.InstancedMesh(geometry,material,contactCount),dummy=new THREE.Object3D();geometries.push(geometry);materials.push(material);shadows.renderOrder=1;shadows.castShadow=false;shadows.receiveShadow=false;let index=0;for(const tree of clearTrees){dummy.position.set(tree.x,tree.y,.034);dummy.rotation.z=tree.rotation*.12;dummy.scale.set(tree.width*.24,tree.width*.17,1);dummy.updateMatrix();shadows.setMatrixAt(index++,dummy.matrix);}for(const rock of clearRocks){const scale=rock.size*.12;dummy.position.set(rock.x,rock.y,.034);dummy.rotation.z=rock.rotation;dummy.scale.set(scale,scale*.72,1);dummy.updateMatrix();shadows.setMatrixAt(index++,dummy.matrix);}shadows.instanceMatrix.needsUpdate=true;shadows.computeBoundingSphere();group.add(shadows);}
 const trunkInstances=(items:TreePlacement[])=>items.map(tree=>({x:tree.x,y:tree.y,rotation:tree.rotation,scale:new THREE.Vector3(tree.width,tree.width,tree.height),z:.045}));
 const broadleafClear=trees.broadleaf.filter(tree=>!fadesTree(tree)),broadleafFaded=trees.broadleaf.filter(fadesTree),conifers=[...trees.mature,...trees.medium,...trees.young],coniferClear=conifers.filter(tree=>!fadesTree(tree)),coniferFaded=conifers.filter(fadesTree),trunks=createTrunkGeometry();
 addInstanced(trunks,makeMaterial('vegetation.tree-bark',FOREST_PALETTE.trunk),trunkInstances(broadleafClear),true,proceduralBroadleaf);addInstanced(trunks,makeMaterial('vegetation.tree-bark',FOREST_PALETTE.trunk),trunkInstances(coniferClear),true,proceduralConifers);
 if(broadleafFaded.length)addInstanced(trunks,makeMaterial('vegetation.tree-bark',FOREST_PALETTE.trunk,{transparent:true,opacity:.3,depthWrite:false}),trunkInstances(broadleafFaded),false,proceduralBroadleaf);if(coniferFaded.length)addInstanced(trunks,makeMaterial('vegetation.tree-bark',FOREST_PALETTE.trunk,{transparent:true,opacity:.3,depthWrite:false}),trunkInstances(coniferFaded),false,proceduralConifers);
 if(trees.broadleaf.length){const geometry=createBroadleafGeometry(),instances=(items:TreePlacement[])=>items.map(tree=>({x:tree.x,y:tree.y,rotation:tree.rotation,scale:new THREE.Vector3(tree.width*.62,tree.width*.62,tree.height),color:tree.color,z:.045}));if(broadleafClear.length)addInstanced(geometry,makeMaterial('vegetation.broadleaf-foliage','#ffffff',{vertexColors:true,flatShading:true}),instances(broadleafClear),true,proceduralBroadleaf);if(broadleafFaded.length)addInstanced(geometry,makeMaterial('vegetation.broadleaf-foliage','#ffffff',{vertexColors:true,flatShading:true,transparent:true,opacity:.3,depthWrite:false}),instances(broadleafFaded),false,proceduralBroadleaf);}
 for(const model of ['mature','medium','young'] as const){const placements=trees[model],clear=placements.filter(tree=>!fadesTree(tree)),faded=placements.filter(fadesTree);if(!placements.length)continue;const geometry=createCanopyGeometry(model),instances=(items:TreePlacement[])=>items.map(tree=>({x:tree.x,y:tree.y,rotation:tree.rotation,scale:new THREE.Vector3(tree.width*.78,tree.width*.78,tree.height),color:tree.color,z:.045}));if(clear.length)addInstanced(geometry,makeMaterial('vegetation.conifer-foliage','#ffffff',{vertexColors:true,flatShading:true}),instances(clear),true,proceduralConifers);if(faded.length)addInstanced(geometry,makeMaterial('vegetation.conifer-foliage','#ffffff',{vertexColors:true,flatShading:true,transparent:true,opacity:.3,depthWrite:false}),instances(faded),false,proceduralConifers);}
 if(options.treeModelStyle!=='procedural'&&allTrees.length){
  loadKayKitTreeTemplates().then(templates=>{
   if(!group.parent)return;
   const byModel=new Map<string,TreePlacement[]>();
   const focusedSample=Boolean(options.treeModelPreview&&options.treeModelPreview!=='mix');for(const [kind,placements] of Object.entries(trees) as [TreeModel,TreePlacement[]][]){if(!focusedSample&&kind==='broadleaf')continue;const ids=focusedSample?[options.treeModelPreview!]:KAYKIT_TREE_FILES[kind];if(!ids.length)continue;placements.forEach((tree,index)=>{const id=ids[index%ids.length],list=byModel.get(id)??[];list.push(tree);byModel.set(id,list);});}
   for(const [id,placements] of byModel){const template=templates[id];if(!template||!placements.length)continue;const split=[placements.filter(tree=>!fadesTree(tree)),placements.filter(fadesTree)];
    for(const [faded,instances] of split.entries()){if(!instances.length)continue;const geometry=template.geometry.clone(),material=template.material.clone();if(material instanceof THREE.MeshStandardMaterial){material.roughness=.92;material.flatShading=true;material.side=THREE.DoubleSide;material.needsUpdate=true;if(faded){material.transparent=true;material.opacity=.3;material.depthWrite=false;}}const mesh=new THREE.InstancedMesh(geometry,material,instances.length),dummy=new THREE.Object3D();mesh.castShadow=!faded;mesh.receiveShadow=false;
     instances.forEach((tree,index)=>{dummy.position.set(tree.x,tree.y,.045);dummy.quaternion.setFromAxisAngle(new THREE.Vector3(0,0,1),tree.rotation);dummy.scale.setScalar(tree.height/template.height*.68);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();assetTrees.add(mesh);geometries.push(geometry);materials.push(material);
    }
   }
   if(assetTrees.children.length){if(options.treeModelPreview==='mix'){proceduralBroadleaf.visible=true;proceduralConifers.visible=false;}else proceduralTrees.visible=false;assetTrees.visible=true;}
  }).catch(error=>console.warn('KayKit forest model preview failed; keeping procedural trees.',error));
 }
 const makeItems=(kind:DetailPlacement['kind'],color?:string,size=1)=>details[kind].map(detail=>{const scale=detail.size*size,radius=kind==='rock'||kind==='bush'?scale:kind==='flower'?.06*scale:0;return{x:detail.x,y:detail.y,rotation:detail.rotation,scale:new THREE.Vector3(scale,scale,scale),color:color??detail.color,z:.05+radius,faded:detail.faded};});
 const addDetails=(geometry:THREE.BufferGeometry,id:MaterialId,color:string,items:({x:number;y:number;rotation:number;scale:THREE.Vector3;color?:string;z?:number;faded:boolean})[],castsShadow:boolean,extra:THREE.MeshStandardMaterialParameters={})=>{const solid=items.filter(item=>!item.faded),faded=items.filter(item=>item.faded);if(solid.length)addInstanced(geometry,makeMaterial(id,color,extra),solid,castsShadow);if(faded.length)addInstanced(geometry,makeMaterial(id,color,{...extra,transparent:true,opacity:.3,depthWrite:false}),faded,false);};
 addDetails(createRockGeometry(),'terrain.gravel',FOREST_PALETTE.rock,makeItems('rock',undefined,.065),true);
 addDetails(createBushGeometry(),'vegetation.bush-foliage','#ffffff',makeItems('bush',undefined,.115),true);
 addDetails(createLogGeometry(),'architecture.wood-planks','#8b6845',details.log.map(item=>({x:item.x,y:item.y,rotation:item.rotation,scale:new THREE.Vector3(item.size*.34,item.size*.22,item.size*.3),z:.08,faded:item.faded})),true);
 addDetails(createGrassGeometry(),'vegetation.grass-blades',FOREST_PALETTE.fern,makeItems('grass',FOREST_PALETTE.fern),false,{vertexColors:true,side:THREE.DoubleSide});
 addDetails(createStumpGeometry(),'vegetation.tree-bark',FOREST_PALETTE.trunk,makeItems('stump'),true);
 addDetails(createFlowerGeometry(),'vegetation.broadleaf-foliage',FOREST_PALETTE.flower,makeItems('flower',FOREST_PALETTE.flower),false);

 if(options.showInfrastructure!==false){
  const pathMaterial=new THREE.MeshBasicMaterial({color:'#8ba469',depthWrite:false});materials.push(pathMaterial);
  for(const road of Object.values(roads)){const connection=world.connections[road.connectionId];if(!connection||!connection.adjacentTileIds.some(tileId=>world.tiles[tileId]?.terrainId==='forest'))continue;const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];if(!a||!b)continue;const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1,nx=-dy/length*.12,ny=dx/length*.12,shape=new THREE.Shape();shape.moveTo(a.x+nx,a.y+ny);shape.lineTo(b.x+nx,b.y+ny);shape.lineTo(b.x-nx,b.y-ny);shape.lineTo(a.x-nx,a.y-ny);shape.closePath();const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),pathMaterial);mesh.position.z=.055;mesh.receiveShadow=true;group.add(mesh);geometries.push((mesh.geometry as THREE.BufferGeometry));}
 }
 return{group,geometries,materials,treeCount:allTrees.length,detailCount:Object.values(details).reduce((sum,list)=>sum+list.length,0)};
}
