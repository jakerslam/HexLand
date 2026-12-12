import * as THREE from 'three';
import type {Road,Structure} from '@hexlands/engine';
import type {WorldGraph} from '@hexlands/world';
import type {DetailPlacement,ForestVariant,TreeModel,TreePlacement} from './forestComposition';
import {composeForest} from './forestComposition';
import {FOREST_PALETTE} from './forestPalette';
import {createBroadleafGeometry,createBushGeometry,createCanopyGeometry,createFlowerGeometry,createGrassGeometry,createLogGeometry,createRockGeometry,createStumpGeometry,createTrunkGeometry} from './forestModels';
import {distanceToSegment} from '../../roadGeometry';
import type {MaterialId,MaterialRuntime} from '../../materials/materialRegistry';

export interface ForestRenderOptions{density?:number;detailDensity?:number;variant?:ForestVariant|'auto';species?:'pine'|'broadleaf'|'mixed';variantByTile?:Record<string,ForestVariant>;showProductivity?:boolean;showBoundaries?:boolean;showInfrastructure?:boolean;lightDirection?:number;lightIntensity?:number;ambientIntensity?:number;lightColor?:string;hemisphereSkyColor?:string;hemisphereGroundColor?:string;shadowIntensity?:number;shadows?:boolean;backgroundColor?:string;cameraTilt?:number;cameraRotation?:number;zoom?:number;gallery?:boolean;wireframe?:boolean}
export interface ForestLayer{group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];treeCount:number;detailCount:number}
type RoadSegment={a:WorldGraph['nodes'][string];b:WorldGraph['nodes'][string]};
const worldPosition=(q:number,r:number)=>({x:1.5*q,y:Math.sqrt(3)*(r+q/2)});

export function createForestLayer(world:WorldGraph,roads:Record<string,Road>,structures:Record<string,Structure>,options:ForestRenderOptions={},materialRuntime?:MaterialRuntime):ForestLayer{
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],trees:Record<TreeModel,TreePlacement[]>={broadleaf:[],mature:[],medium:[],young:[]},details:Record<DetailPlacement['kind'],DetailPlacement[]>={rock:[],bush:[],log:[],grass:[],stump:[],flower:[]};
 const visibleRoads=options.showInfrastructure===false?{}:roads,visibleStructures=options.showInfrastructure===false?{}:structures;
 const roadSegments=Object.values(visibleRoads).map(road=>{const connection=world.connections[road.connectionId];if(!connection)return null;const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];return a&&b?{a,b}:null;}).filter((segment):segment is RoadSegment=>segment!==null);
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='forest'){
  const composition=composeForest(world,tile,{density:options.density,detailDensity:options.detailDensity,variant:options.variantByTile?.[tile.id]??options.variant,species:options.species,roads:visibleRoads,structures:visibleStructures}),center=worldPosition(tile.q,tile.r);
  for(const tree of composition.trees)trees[tree.model].push({...tree,x:tree.x+center.x,y:tree.y+center.y});
  for(const detail of composition.details)details[detail.kind].push({...detail,x:detail.x+center.x,y:detail.y+center.y});
 }
 const makeMaterial=(id:MaterialId,color:string,extra:THREE.MeshStandardMaterialParameters={})=>{const material=materialRuntime?.standard(id,{tint:extra.vertexColors?'#ffffff':color},{roughness:.92,...extra})??new THREE.MeshStandardMaterial({color,roughness:.92,...extra});materials.push(material);return material;};
 const addInstanced=(geometry:THREE.BufferGeometry,material:THREE.Material,items:{x:number;y:number;rotation:number;scale:THREE.Vector3;color?:string;z?:number}[],castsShadow=false)=>{
  if(!items.length)return null;const mesh=new THREE.InstancedMesh(geometry,material,items.length),dummy=new THREE.Object3D();geometries.push(geometry);mesh.castShadow=castsShadow;mesh.receiveShadow=false;
  items.forEach((item,index)=>{dummy.position.set(item.x,item.y,item.z??.015);dummy.rotation.set(0,0,item.rotation);dummy.scale.copy(item.scale);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);if(item.color)mesh.setColorAt(index,new THREE.Color(item.color));});mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);return mesh;
 };
 const allTrees=[...trees.broadleaf,...trees.mature,...trees.medium,...trees.young];
 const overlapsRoad=(tree:TreePlacement)=>roadSegments.some(({a,b})=>distanceToSegment(tree.x,tree.y,a.x,a.y,b.x,b.y)<.08+tree.width*.46),roadTrees=allTrees.filter(overlapsRoad),clearTrees=allTrees.filter(tree=>!overlapsRoad(tree));
 const clearRocks=details.rock.filter(rock=>!roadSegments.some(({a,b})=>distanceToSegment(rock.x,rock.y,a.x,a.y,b.x,b.y)<.12));
 const contactCount=clearTrees.length+clearRocks.length;if(contactCount){const geometry=new THREE.CircleGeometry(1,12),material=new THREE.MeshBasicMaterial({color:'#536441',transparent:true,opacity:.105,depthWrite:false}),shadows=new THREE.InstancedMesh(geometry,material,contactCount),dummy=new THREE.Object3D();geometries.push(geometry);materials.push(material);shadows.renderOrder=1;shadows.castShadow=false;shadows.receiveShadow=false;let index=0;for(const tree of clearTrees){dummy.position.set(tree.x,tree.y,.034);dummy.rotation.z=tree.rotation*.12;dummy.scale.set(tree.width*.24,tree.width*.17,1);dummy.updateMatrix();shadows.setMatrixAt(index++,dummy.matrix);}for(const rock of clearRocks){const scale=rock.size*.12;dummy.position.set(rock.x,rock.y,.034);dummy.rotation.z=rock.rotation;dummy.scale.set(scale,scale*.72,1);dummy.updateMatrix();shadows.setMatrixAt(index++,dummy.matrix);}shadows.instanceMatrix.needsUpdate=true;shadows.computeBoundingSphere();group.add(shadows);}
 const trunkInstances=(items:TreePlacement[])=>items.map(tree=>({x:tree.x,y:tree.y,rotation:tree.rotation,scale:new THREE.Vector3(tree.width,tree.width,tree.height),z:.045}));
 const trunks=createTrunkGeometry();addInstanced(trunks,makeMaterial('vegetation.tree-bark',FOREST_PALETTE.trunk),trunkInstances(clearTrees),true);if(roadTrees.length)addInstanced(trunks,makeMaterial('vegetation.tree-bark',FOREST_PALETTE.trunk,{transparent:true,opacity:.3,depthWrite:false}),trunkInstances(roadTrees),false);
 if(trees.broadleaf.length){const geometry=createBroadleafGeometry(),split=trees.broadleaf.reduce<[TreePlacement[],TreePlacement[]]>((groups,tree)=>{groups[overlapsRoad(tree)?1:0].push(tree);return groups;},[[],[]]),instances=(items:TreePlacement[])=>items.map(tree=>({x:tree.x,y:tree.y,rotation:tree.rotation,scale:new THREE.Vector3(tree.width*.62,tree.width*.62,tree.height),color:tree.color,z:.045}));if(split[0].length)addInstanced(geometry,makeMaterial('vegetation.broadleaf-foliage','#ffffff',{vertexColors:true,flatShading:true}),instances(split[0]),true);if(split[1].length)addInstanced(geometry,makeMaterial('vegetation.broadleaf-foliage','#ffffff',{vertexColors:true,flatShading:true,transparent:true,opacity:.3,depthWrite:false}),instances(split[1]),false);}
 for(const model of ['mature','medium','young'] as const){const placements=trees[model];if(!placements.length)continue;const geometry=createCanopyGeometry(model),split=placements.reduce<[TreePlacement[],TreePlacement[]]>((groups,tree)=>{groups[overlapsRoad(tree)?1:0].push(tree);return groups;},[[],[]]),instances=(items:TreePlacement[])=>items.map(tree=>({x:tree.x,y:tree.y,rotation:tree.rotation,scale:new THREE.Vector3(tree.width*.78,tree.width*.78,tree.height),color:tree.color,z:.045}));if(split[0].length)addInstanced(geometry,makeMaterial('vegetation.conifer-foliage','#ffffff',{vertexColors:true,flatShading:true}),instances(split[0]),true);if(split[1].length)addInstanced(geometry,makeMaterial('vegetation.conifer-foliage','#ffffff',{vertexColors:true,flatShading:true,transparent:true,opacity:.3,depthWrite:false}),instances(split[1]),false);}
 const makeItems=(kind:DetailPlacement['kind'],color?:string,size=1)=>details[kind].map(detail=>{const scale=detail.size*size,radius=kind==='rock'||kind==='bush'?scale:kind==='flower'?.06*scale:0;return{x:detail.x,y:detail.y,rotation:detail.rotation,scale:new THREE.Vector3(scale,scale,scale),color:color??detail.color,z:.05+radius};});
 addInstanced(createRockGeometry(),makeMaterial('terrain.gravel',FOREST_PALETTE.rock),makeItems('rock',undefined,.065),true);
 addInstanced(createBushGeometry(),makeMaterial('vegetation.bush-foliage','#ffffff'),makeItems('bush',undefined,.115),true);
 addInstanced(createLogGeometry(),makeMaterial('architecture.wood-planks','#8b6845'),details.log.map(item=>({x:item.x,y:item.y,rotation:item.rotation,scale:new THREE.Vector3(item.size*.34,item.size*.22,item.size*.3),z:.08})),true);
 addInstanced(createGrassGeometry(),makeMaterial('vegetation.grass-blades',FOREST_PALETTE.fern,{vertexColors:true,side:THREE.DoubleSide}),makeItems('grass',FOREST_PALETTE.fern),false);
 addInstanced(createStumpGeometry(),makeMaterial('vegetation.tree-bark',FOREST_PALETTE.trunk),makeItems('stump'),true);
 addInstanced(createFlowerGeometry(),makeMaterial('vegetation.broadleaf-foliage',FOREST_PALETTE.flower),makeItems('flower',FOREST_PALETTE.flower),false);

 if(options.showInfrastructure!==false){
  const pathMaterial=new THREE.MeshBasicMaterial({color:'#8ba469',depthWrite:false});materials.push(pathMaterial);
  for(const road of Object.values(roads)){const connection=world.connections[road.connectionId];if(!connection||!connection.adjacentTileIds.some(tileId=>world.tiles[tileId]?.terrainId==='forest'))continue;const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];if(!a||!b)continue;const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1,nx=-dy/length*.12,ny=dx/length*.12,shape=new THREE.Shape();shape.moveTo(a.x+nx,a.y+ny);shape.lineTo(b.x+nx,b.y+ny);shape.lineTo(b.x-nx,b.y-ny);shape.lineTo(a.x-nx,a.y-ny);shape.closePath();const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),pathMaterial);mesh.position.z=.055;mesh.receiveShadow=true;group.add(mesh);geometries.push((mesh.geometry as THREE.BufferGeometry));}
 }
 return{group,geometries,materials,treeCount:allTrees.length,detailCount:Object.values(details).reduce((sum,list)=>sum+list.length,0)};
}
