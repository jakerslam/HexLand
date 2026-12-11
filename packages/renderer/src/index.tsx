import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {commandRejectionReason,constructionSiteReason,type GameState} from '@hexlands/engine';
import {seededRandom,type WorldConnection,type WorldGraph} from '@hexlands/world';
import {RULESET,TERRAIN_INFO} from '@hexlands/content';
import {CONNECTION_PICK_TOLERANCE_PX,NODE_PICK_TOLERANCE_PX,pickConnectionAt,pickNodeAt,type ScreenConnection,type ScreenNode,type ScreenPoint} from './picking';
import {svgTexture,terrainSvg} from './terrainArt';
import {createForestLayer,type ForestRenderOptions} from './terrain/forest/ForestTile';
import {createMountainLayer,type MountainRenderOptions} from './terrain/mountain/MountainTile';
import {createLakeLayer,type LakeRenderOptions} from './terrain/lake/LakeTile';
import {createFarmlandLayer,type FarmlandRenderOptions} from './terrain/farmland/FarmlandTile';
import {createClayLayer,type ClayRenderOptions} from './terrain/clay/ClayTile';
import {createPastureLayer,type PastureRenderOptions} from './terrain/pasture/PastureTile';
import {createBuildingGeometry,createBuildingPieceGeometry} from './terrain/buildings/buildingGeometry';
import {createRoadGeometry,roadElevation} from './roadGeometry';
export type {ForestRenderOptions} from './terrain/forest/ForestTile';
export type {MountainRenderOptions} from './terrain/mountain/MountainTile';
export type {LakeRenderOptions} from './terrain/lake/LakeTile';
export type {FarmlandRenderOptions} from './terrain/farmland/FarmlandTile';
export type {ClayRenderOptions} from './terrain/clay/ClayTile';
export type {PastureRenderOptions} from './terrain/pasture/PastureTile';
export type {ForestVariant} from './terrain/forest/forestComposition';

type Mode='inspect'|'road'|'settlement'|'upgrade';
type SpatialPick={kind:'node'|'connection';id:string};
type Pick=SpatialPick|{kind:'tile';id:string};
type View={x:number;y:number;zoom:number};
type StaticWorldLayer={world:WorldGraph;group:THREE.Group;tileMeshes:THREE.Object3D[];boundaries:THREE.Object3D[];geometries:THREE.BufferGeometry[];materials:THREE.Material[];textures:THREE.Texture[]};
export interface ForestRenderStats{fps:number;drawCalls:number;triangles:number;geometries:number;textures:number}
let cachedWorldLayer:StaticWorldLayer|null=null;

function forestGroundGeometry(seed:number,tileId:string){
 let hash=2166136261;for(let i=0;i<tileId.length;i++)hash=Math.imul(hash^tileId.charCodeAt(i),16777619);
 const random=seededRandom((seed^hash)>>>0),segments=24,rings=[1,.74,.48,.23],positions:number[]=[],uvs:number[]=[],indices:number[]=[];
 for(const radius of rings)for(let i=0;i<segments;i++){
  const angle=i/segments*Math.PI*2,unitX=Math.cos(angle),unitY=Math.sin(angle),sector=Math.floor(angle/(Math.PI/3)),normalAngle=(sector+.5)*Math.PI/3,boundaryRadius=Math.cos(Math.PI/6)/Math.cos(angle-normalAngle),scale=radius*boundaryRadius,x=unitX*scale,y=unitY*scale,height=radius===1?0:.012+random()*(radius<.3?.014:.032);
  positions.push(x,y,height);uvs.push((x+1)/2,(y+1)/2);
 }
 for(let ring=0;ring<rings.length-1;ring++)for(let i=0;i<segments;i++){
  const next=(i+1)%segments,a=ring*segments+i,b=ring*segments+next,c=(ring+1)*segments+next,d=(ring+1)*segments+i;indices.push(a,b,c,a,c,d);
 }
 const centerIndex=positions.length/3;positions.push(0,0,.012+random()*.018);uvs.push(.5,.5);
 for(let i=0;i<segments;i++)indices.push((rings.length-1)*segments+i,(rings.length-1)*segments+(i+1)%segments,centerIndex);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

function lakeSurfaceGeometry(seed:number,tileId:string){
 let hash=2166136261;for(let i=0;i<tileId.length;i++)hash=Math.imul(hash^tileId.charCodeAt(i),16777619);
 const random=seededRandom((seed^hash^0x27d4eb2d)>>>0),segments=48,rings=[1,.82,.64,.46,.28,.1],positions:number[]=[],uvs:number[]=[],indices:number[]=[],phase=random()*Math.PI*2;
 const height=(x:number,y:number,radius:number)=>{if(radius>=.999)return .025;const fade=Math.min(1,(1-radius)*2.5),ripple=(Math.sin(x*6.4+y*4.7+phase)+Math.sin(y*8.5-x*2.7+phase*.67))*.032;return .025+fade*(.055+ripple);};
 for(const radius of rings)for(let i=0;i<segments;i++){
  const angle=i/segments*Math.PI*2,unitX=Math.cos(angle),unitY=Math.sin(angle),sector=Math.floor(angle/(Math.PI/3)),normalAngle=(sector+.5)*Math.PI/3,boundaryRadius=Math.cos(Math.PI/6)/Math.cos(angle-normalAngle),scale=radius*boundaryRadius,x=unitX*scale,y=unitY*scale;
  positions.push(x,y,height(x,y,radius));uvs.push(x,y);
 }
 for(let ring=0;ring<rings.length-1;ring++)for(let i=0;i<segments;i++){
  const next=(i+1)%segments,a=ring*segments+i,b=ring*segments+next,c=(ring+1)*segments+next,d=(ring+1)*segments+i;indices.push(a,b,c,a,c,d);
 }
 const centerIndex=positions.length/3;positions.push(0,0,height(0,0,0));uvs.push(0,0);
 for(let i=0;i<segments;i++)indices.push((rings.length-1)*segments+i,(rings.length-1)*segments+(i+1)%segments,centerIndex);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

function staticWorldLayer(world:WorldGraph):StaticWorldLayer {
 if(cachedWorldLayer?.world===world)return cachedWorldLayer;
 if(cachedWorldLayer){cachedWorldLayer.group.removeFromParent();for(const geometry of cachedWorldLayer.geometries)geometry.dispose();for(const material of cachedWorldLayer.materials)material.dispose();for(const texture of cachedWorldLayer.textures)texture.dispose();}
 const group=new THREE.Group(),tileMeshes:THREE.Object3D[]=[],boundaries:THREE.Object3D[]=[],geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],textures:THREE.Texture[]=[],terrainTextures=new Map<string,THREE.Texture>();
 const hexShape=new THREE.Shape();for(let i=0;i<6;i++){const angle=i*Math.PI/3,x=Math.cos(angle),y=Math.sin(angle);i===0?hexShape.moveTo(x,y):hexShape.lineTo(x,y);}hexShape.closePath();
 for(const tile of Object.values(world.tiles)){
  const pos={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},geometry=tile.terrainId==='forest'?forestGroundGeometry(world.seed,tile.id):tile.terrainId==='lake'?lakeSurfaceGeometry(world.seed,tile.id):new THREE.ShapeGeometry(hexShape);geometries.push(geometry);
  // ShapeGeometry uses its local XY coordinates as UVs. Remap this unit hex to
  // the full 0..1 range so each terrain SVG is drawn once across its own tile.
  const uv=geometry.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)+1)/2,(uv.getY(i)+1)/2);uv.needsUpdate=true;
  const textureKey=tile.terrainId==='forest'||tile.terrainId==='lake'||tile.terrainId==='pasture'?`${tile.terrainId}:${tile.id}`:tile.terrainId;let terrainTexture=terrainTextures.get(textureKey);if(!terrainTexture){terrainTexture=svgTexture(terrainSvg(tile.terrainId,TERRAIN_INFO[tile.terrainId].color,`${world.seed}:${tile.id}`));terrainTextures.set(textureKey,terrainTexture);textures.push(terrainTexture);}
  const terrainMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',map:terrainTexture,roughness:tile.terrainId==='lake'?.82:.96});materials.push(terrainMaterial);const mesh=new THREE.Mesh(geometry,terrainMaterial);mesh.scale.set(.99,.99,1);mesh.position.set(pos.x,pos.y,0);mesh.userData={kind:'tile',id:tile.id};mesh.material.side=THREE.DoubleSide;mesh.receiveShadow=true;group.add(mesh);tileMeshes.push(mesh);
 }
 for(const connection of Object.values(world.connections).filter(connection=>connection.kind==='perimeter')){const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId],borderZ=connection.adjacentTileIds.some(tileId=>world.tiles[tileId]?.terrainId==='clay')?.045:.16,geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a.x,a.y,borderZ),new THREE.Vector3(b.x,b.y,borderZ)]),border=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:'#46533f',transparent:true,opacity:.78}));geometries.push(geometry);materials.push(border.material);group.add(border);boundaries.push(border);}
 cachedWorldLayer={world,group,tileMeshes,boundaries,geometries,materials,textures};return cachedWorldLayer;
}

export function WorldView({state,mode,onPick,onHover,forestOptions,mountainOptions,lakeOptions,farmlandOptions,clayOptions,pastureOptions,onRenderStats}:{state:GameState;mode:Mode;onPick:(kind:Pick['kind'],id:string)=>void;onHover?:(target:(SpatialPick&{legal:boolean;reason?:string})|null)=>void;forestOptions?:ForestRenderOptions;mountainOptions?:MountainRenderOptions;lakeOptions?:LakeRenderOptions;farmlandOptions?:FarmlandRenderOptions;clayOptions?:ClayRenderOptions;pastureOptions?:PastureRenderOptions;onRenderStats?:(stats:ForestRenderStats)=>void}) {
 const host=useRef<HTMLDivElement>(null),labelLayerRef=useRef<HTMLDivElement>(null),pickRef=useRef(onPick),hoverRef=useRef(onHover),viewRef=useRef<View|null>(null),pointerPositionRef=useRef<ScreenPoint|null>(null);
 const statsRef=useRef(onRenderStats);pickRef.current=onPick;hoverRef.current=onHover;statsRef.current=onRenderStats;
 const density=forestOptions?.density??1,detailDensity=forestOptions?.detailDensity??1,variant=forestOptions?.variant??'auto',variantMapKey=JSON.stringify(forestOptions?.variantByTile??{}),showProductivity=forestOptions?.showProductivity??true,showBoundaries=forestOptions?.showBoundaries??true,showInfrastructure=forestOptions?.showInfrastructure??true,lightDirection=forestOptions?.lightDirection??-45,cameraTilt=forestOptions?.cameraTilt??0,cameraRotation=forestOptions?.cameraRotation??0,cameraZoom=forestOptions?.zoom??(state.world.radius===2?1.4:state.world.radius===3?1.15:.85),gallery=forestOptions?.gallery??false;
 const roadKey=JSON.stringify(Object.values(state.roads).map(road=>[road.connectionId,road.ownerId])),structureKey=JSON.stringify(Object.values(state.structures).map(structure=>[structure.nodeId,structure.ownerId,structure.level])),playerColorKey=state.players.map(player=>`${player.id}:${player.color}`).join('|'),active=state.players[state.activePlayerIndex],legalityKey=`${state.phase}:${state.activePlayerIndex}:${state.setupIndex}:${state.pendingSetupSettlementNodeId??''}:${active?Object.entries(active.resources).map(([resource,count])=>`${resource}:${count}`).join(','):''}`;
 useEffect(()=>{
  const root=host.current,labelLayer=labelLayerRef.current;if(!root||!labelLayer)return;labelLayer.replaceChildren();
  const scene=new THREE.Scene();scene.background=new THREE.Color('#5797b3');
  const camera=new THREE.OrthographicCamera(-11,11,8,-8,.1,100),savedView=viewRef.current;
  if(gallery){const tilt=THREE.MathUtils.degToRad(cameraTilt),rotation=THREE.MathUtils.degToRad(cameraRotation),distance=30;camera.zoom=cameraZoom;if(cameraTilt<.5){camera.up.set(Math.sin(rotation),Math.cos(rotation),0);camera.position.set(0,0,distance);}else{camera.up.set(0,0,1);camera.position.set(Math.sin(rotation)*Math.sin(tilt)*distance,-Math.cos(rotation)*Math.sin(tilt)*distance,Math.cos(tilt)*distance);}camera.lookAt(0,0,0);camera.updateProjectionMatrix();}
  else{camera.up.set(0,1,0);camera.position.set(savedView?.x??0,savedView?.y??0,30);camera.zoom=savedView?.zoom??cameraZoom;camera.lookAt(camera.position.x,camera.position.y,0);}
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(root.clientWidth,root.clientHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;root.appendChild(renderer.domElement);
  scene.add(new THREE.AmbientLight(0xffffff,.72));const hemisphere=new THREE.HemisphereLight('#e7f0d2','#6b654d',.86);hemisphere.position.set(0,0,1);scene.add(hemisphere);
  const sunAngle=THREE.MathUtils.degToRad(lightDirection),sun=new THREE.DirectionalLight('#fff0cf',2.15);sun.position.set(Math.cos(sunAngle)*9,Math.sin(sunAngle)*9,15);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-13;sun.shadow.camera.right=13;sun.shadow.camera.top=13;sun.shadow.camera.bottom=-13;sun.shadow.camera.near=.5;sun.shadow.camera.far=44;sun.shadow.bias=-.0005;sun.shadow.normalBias=.025;sun.shadow.radius=3;scene.add(sun,sun.target);
  const targetObjects=new Map<string,THREE.Object3D>(),materials:THREE.Material[]=[],geometries:THREE.BufferGeometry[]=[],textures:THREE.Texture[]=[],mat=(color:string)=>{const material=new THREE.MeshStandardMaterial({color,roughness:.94});materials.push(material);return material;};
  const worldLayer=staticWorldLayer(state.world);scene.add(worldLayer.group);const tileMeshes=worldLayer.tileMeshes;for(const boundary of worldLayer.boundaries)boundary.visible=showBoundaries;
  const forestLayer=createForestLayer(state.world,showInfrastructure?state.roads:{},showInfrastructure?state.structures:{},{density,detailDensity,variant,variantByTile:forestOptions?.variantByTile,showProductivity,showBoundaries,showInfrastructure,lightDirection,cameraTilt,cameraRotation,zoom:cameraZoom,gallery});scene.add(forestLayer.group);geometries.push(...forestLayer.geometries);materials.push(...forestLayer.materials);
  const mountainLayer=createMountainLayer(state.world,showInfrastructure?state.roads:{},showInfrastructure?state.structures:{},{...mountainOptions,showInfrastructure});scene.add(mountainLayer.group);geometries.push(...mountainLayer.geometries);materials.push(...mountainLayer.materials);
  const lakeLayer=createLakeLayer(state.world,lakeOptions);scene.add(lakeLayer.group);geometries.push(...lakeLayer.geometries);materials.push(...lakeLayer.materials);
  const farmlandLayer=createFarmlandLayer(state.world,showInfrastructure?state.roads:{},{...farmlandOptions,showInfrastructure});scene.add(farmlandLayer.group);geometries.push(...farmlandLayer.geometries);materials.push(...farmlandLayer.materials);
  const clayLayer=createClayLayer(state.world,showInfrastructure?state.roads:{},{...clayOptions,showInfrastructure});scene.add(clayLayer.group);geometries.push(...clayLayer.geometries);materials.push(...clayLayer.materials);
  const pastureLayer=createPastureLayer(state.world,showInfrastructure?state.roads:{},showInfrastructure?state.structures:{},{...pastureOptions,showInfrastructure});scene.add(pastureLayer.group);geometries.push(...pastureLayer.geometries);materials.push(...pastureLayer.materials);
  if(showInfrastructure){const geometry=createRoadGeometry(state.world,state.roads,state.players);if(geometry){const material=new THREE.MeshBasicMaterial({color:'#ffffff',vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});materials.push(material);geometries.push(geometry);const roads=new THREE.Mesh(geometry,material);roads.castShadow=false;roads.receiveShadow=false;roads.renderOrder=2;scene.add(roads);}}
  if(showInfrastructure){const geometry=createBuildingGeometry(state.world,state.structures,state.players);if(geometry){const material=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.96,metalness:0,side:THREE.DoubleSide});materials.push(material);geometries.push(geometry);const buildings=new THREE.Mesh(geometry,material);buildings.castShadow=true;buildings.receiveShadow=true;scene.add(buildings);}}
  const activePlayerId=state.players[state.activePlayerIndex]?.id,legalConnections=new Set(Object.values(state.world.connections).filter(connection=>activePlayerId&&constructionSiteReason(state,{type:'buildRoad',playerId:activePlayerId,connectionId:connection.id})===undefined).map(connection=>connection.id)),legalSettlementNodes=new Set(Object.values(state.world.nodes).filter(node=>activePlayerId&&constructionSiteReason(state,{type:'buildSettlement',playerId:activePlayerId,nodeId:node.id})===undefined).map(node=>node.id)),legalUpgradeNodes=new Set(Object.values(state.structures).filter(structure=>activePlayerId&&constructionSiteReason(state,{type:'upgrade',playerId:activePlayerId,nodeId:structure.nodeId})===undefined).map(structure=>structure.nodeId)),legalNodes=mode==='upgrade'?legalUpgradeNodes:legalSettlementNodes;
  const previewMaterial=(color:string,dashed=false)=>{const material=dashed?new THREE.LineDashedMaterial({color,dashSize:.12,gapSize:.08,transparent:true,opacity:.9}):new THREE.MeshBasicMaterial({color,transparent:true,opacity:.65});materials.push(material);return material;};
  if(mode==='road')for(const connection of Object.values(state.world.connections).filter(c=>legalConnections.has(c.id))){const a=state.world.nodes[connection.fromNodeId],b=state.world.nodes[connection.toNodeId];if(!a||!b)continue;const geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a.x,a.y,roadElevation(state.world,connection.id)+.006),new THREE.Vector3(b.x,b.y,roadElevation(state.world,connection.id)+.006)]),line=new THREE.Line(geometry,previewMaterial('#fff4bd',true));geometries.push(geometry);line.computeLineDistances();line.userData={kind:'connection',id:connection.id};scene.add(line);targetObjects.set(`connection:${connection.id}`,line);}
  // Node placement targets are intentionally indicated by the snapped hover ghost, not static dots.
  const ghost=new THREE.Group();ghost.visible=false;scene.add(ghost);
  const ghostMat=new THREE.MeshBasicMaterial({color:'#fff1ad',transparent:true,opacity:.48,depthWrite:false});materials.push(ghostMat);
  const roadGhostGeometry=new THREE.PlaneGeometry(1,.16),roadGhost=new THREE.Mesh(roadGhostGeometry,ghostMat);geometries.push(roadGhostGeometry);roadGhost.visible=false;ghost.add(roadGhost);
  const villageGhostGeometry=createBuildingPieceGeometry(1),cityGhostGeometry=createBuildingPieceGeometry(2),buildingGhostMaterial=new THREE.MeshBasicMaterial({color:'#fff1ad',transparent:true,opacity:.48,depthWrite:false,side:THREE.DoubleSide});geometries.push(villageGhostGeometry,cityGhostGeometry);materials.push(buildingGhostMaterial);const villageGhost=new THREE.Mesh(villageGhostGeometry,buildingGhostMaterial),cityGhost=new THREE.Mesh(cityGhostGeometry,buildingGhostMaterial);ghost.add(villageGhost,cityGhost);
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let hoveredKey:string|null=null;
  const screen=(x:number,y:number,z=0):ScreenPoint=>{camera.updateMatrixWorld();const projected=new THREE.Vector3(x,y,z).project(camera),rect=renderer.domElement.getBoundingClientRect();return{x:(projected.x+1)*rect.width/2,y:(1-projected.y)*rect.height/2};};
  const productivityLabels=showProductivity?Object.values(state.world.tiles).map(tile=>{const label=document.createElement('span'),value=String(tile.deposits[0].productivity);label.className=`world-productivity-label${tile.terrainId==='forest'?' world-productivity-label--forest':''}`;label.textContent=value;label.setAttribute('role','img');label.setAttribute('aria-label',`Production ${value}`);labelLayer.appendChild(label);return{element:label,x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)-.48};}):[];
  let screenNodes:ScreenNode[]=[],screenConnections:ScreenConnection[]=[];
  const refreshProjections=()=>{screenNodes=Object.values(state.world.nodes).map(n=>({id:n.id,point:screen(n.x,n.y,.8)}));screenConnections=Object.values(state.world.connections).map(c=>({id:c.id,from:screen(state.world.nodes[c.fromNodeId].x,state.world.nodes[c.fromNodeId].y,.68),to:screen(state.world.nodes[c.toNodeId].x,state.world.nodes[c.toNodeId].y,.68)}));for(const item of productivityLabels){const point=screen(item.x,item.y,.04);item.element.style.left=`${point.x}px`;item.element.style.top=`${point.y}px`;item.element.style.setProperty('--label-scale',String(THREE.MathUtils.clamp(camera.zoom/1.4,.72,1.25)));}};
  refreshProjections();
  const targetAt=(point:ScreenPoint):SpatialPick|null=>{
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
    if(ghost.visible&&target.kind==='connection'){const connection=state.world.connections[target.id],a=state.world.nodes[connection.fromNodeId],b=state.world.nodes[connection.toNodeId],length=Math.hypot(b.x-a.x,b.y-a.y);ghost.position.set((a.x+b.x)/2,(a.y+b.y)/2,roadElevation(state.world,connection.id)+.004);ghost.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);roadGhost.scale.set(length,1,1);roadGhost.visible=true;}
    else if(ghost.visible&&target.kind==='node'){const node=state.world.nodes[target.id],upgrading=mode==='upgrade',onLake=node.adjacentTileIds.some(tileId=>state.world.tiles[tileId]?.terrainId==='lake'),baseZ=onLake?.15:.065;ghost.position.set(node.x,node.y,baseZ);villageGhost.visible=!upgrading;cityGhost.visible=upgrading;}
   } else ghost.visible=false;
   hoverRef.current?.(target?{...target,legal,reason}:null);
  };
  const move=(event:PointerEvent)=>{if(drag)return;const rect=renderer.domElement.getBoundingClientRect(),point={x:event.clientX-rect.left,y:event.clientY-rect.top};pointerPositionRef.current=point;updateHover(targetAt(point));};
  const leave=()=>{pointerPositionRef.current=null;updateHover(null);};
  const click=(event:PointerEvent)=>{
   if(event.button!==0||drag)return;const rect=renderer.domElement.getBoundingClientRect(),point={x:event.clientX-rect.left,y:event.clientY-rect.top},target=targetAt(point);
   if(target){pickRef.current(target.kind,target.id);return;}
   pointer.set(point.x/rect.width*2-1,-point.y/rect.height*2+1);raycaster.setFromCamera(pointer,camera);const tile=raycaster.intersectObjects(tileMeshes,false)[0]?.object;if(tile?.userData.kind==='tile')pickRef.current('tile',tile.userData.id);
  };
  renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerleave',leave);renderer.domElement.addEventListener('pointerdown',click);
  if(pointerPositionRef.current)updateHover(targetAt(pointerPositionRef.current));
  const rememberView=()=>{viewRef.current={x:camera.position.x,y:camera.position.y,zoom:camera.zoom};refreshProjections();};
  const refreshHover=()=>{if(pointerPositionRef.current)updateHover(targetAt(pointerPositionRef.current));};
  const wheel=(event:WheelEvent)=>{camera.zoom=THREE.MathUtils.clamp(camera.zoom*(event.deltaY<0?1.1:.9),.65,2.5);camera.updateProjectionMatrix();rememberView();refreshHover();};root.addEventListener('wheel',wheel,{passive:true});
  const keys=(event:KeyboardEvent)=>{if(event.key==='+'||event.key==='=')camera.zoom=THREE.MathUtils.clamp(camera.zoom*1.12,.65,2.5);if(event.key==='-')camera.zoom=THREE.MathUtils.clamp(camera.zoom/1.12,.65,2.5);if(event.key==='Home'){camera.position.set(0,0,30);camera.zoom=state.world.radius===2?1.4:state.world.radius===3?1.15:.85;}camera.updateProjectionMatrix();rememberView();refreshHover();};window.addEventListener('keydown',keys);
  let drag=false,lastX=0,lastY=0;const startPan=(event:PointerEvent)=>{if(event.button===2){drag=true;lastX=event.clientX;lastY=event.clientY;}};const pan=(event:PointerEvent)=>{if(!drag)return;const rect=renderer.domElement.getBoundingClientRect();pointerPositionRef.current={x:event.clientX-rect.left,y:event.clientY-rect.top};camera.position.x-=(event.clientX-lastX)*17/(renderer.domElement.clientHeight*camera.zoom);camera.position.y+=(event.clientY-lastY)*17/(renderer.domElement.clientHeight*camera.zoom);lastX=event.clientX;lastY=event.clientY;rememberView();refreshHover();};const release=(event:PointerEvent)=>{if(!drag)return;drag=false;const rect=renderer.domElement.getBoundingClientRect();pointerPositionRef.current={x:event.clientX-rect.left,y:event.clientY-rect.top};refreshHover();};const cancel=()=>{drag=false;};const context=(event:MouseEvent)=>event.preventDefault();renderer.domElement.addEventListener('pointerdown',startPan);renderer.domElement.addEventListener('pointermove',pan);renderer.domElement.addEventListener('pointerup',release);renderer.domElement.addEventListener('pointercancel',cancel);renderer.domElement.addEventListener('contextmenu',context);
  const resize=()=>{const width=root.clientWidth,height=root.clientHeight,aspect=width/height;camera.left=-8.5*aspect;camera.right=8.5*aspect;camera.top=8.5;camera.bottom=-8.5;camera.updateProjectionMatrix();renderer.setSize(width,height);refreshProjections();refreshHover();};const observer=new ResizeObserver(resize);observer.observe(root);resize();let frame=0,statFrames=0,lastStatsTime=performance.now(),initialStatsReported=false;const draw=()=>{frame=requestAnimationFrame(draw);renderer.render(scene,camera);statFrames++;const now=performance.now(),elapsed=now-lastStatsTime;if(statsRef.current&&(!initialStatsReported||elapsed>=750)){statsRef.current({fps:initialStatsReported?Math.round(statFrames*1000/elapsed):0,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures});statFrames=0;lastStatsTime=now;initialStatsReported=true;}};draw();
  return()=>{rememberView();hoverRef.current?.(null);cancelAnimationFrame(frame);observer.disconnect();root.removeEventListener('wheel',wheel);window.removeEventListener('keydown',keys);renderer.domElement.removeEventListener('pointermove',move);renderer.domElement.removeEventListener('pointermove',pan);renderer.domElement.removeEventListener('pointerleave',leave);renderer.domElement.removeEventListener('pointerdown',click);renderer.domElement.removeEventListener('pointerdown',startPan);renderer.domElement.removeEventListener('pointerup',release);renderer.domElement.removeEventListener('pointercancel',cancel);renderer.domElement.removeEventListener('contextmenu',context);renderer.dispose();for(const geometry of geometries)geometry.dispose();for(const material of materials)material.dispose();for(const texture of textures)texture.dispose();labelLayer.replaceChildren();root.removeChild(renderer.domElement);};
 },[state.world,roadKey,structureKey,playerColorKey,legalityKey,mode,density,detailDensity,variant,variantMapKey,showProductivity,showBoundaries,showInfrastructure,lightDirection,cameraTilt,cameraRotation,cameraZoom,gallery,mountainOptions?.peakScale,mountainOptions?.snowCoverage,mountainOptions?.detailDensity,lakeOptions?.waveIntensity,lakeOptions?.waveDensity,farmlandOptions?.cropDensity,clayOptions?.reliefScale,clayOptions?.rubbleDensity,pastureOptions?.sheepDensity,pastureOptions?.grassDensity]);
 return <div className="world-view" ref={host} aria-label="Interactive hex world"><div className="world-label-layer" ref={labelLayerRef}/></div>;
}
