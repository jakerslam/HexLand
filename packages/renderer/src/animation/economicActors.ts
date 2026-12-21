import * as THREE from 'three';
import type {GameEvent,GameState} from '@hexlands/engine';
import {sampleTerrainHeight,logicalTerrainAt,type ResourceId} from '@hexlands/world';
import {createWorker,poseWorker,setWorkerCargo,setWorkerAppearance} from './workerModel';
import {createConstructionActivity,constructionSite} from './constructionActivity';
import {setResourceWorksite} from './resourceWorksite';
import {terrainSurfaceHeight} from '../terrain/terrainPlacement';
import {developmentDisplays,developmentDisplaySite} from '../cities/developmentPresentation';

const CARGO:Record<ResourceId,string>={wood:'#90613e',brick:'#b85e37',ore:'#65707a',wheat:'#e7bc52',wool:'#e1d8bf',water:'#68b9d2'};
type Actor={group:THREE.Group;cargo:THREE.Group;cargoModel:THREE.Group;cargoFallback:THREE.Mesh;tool:THREE.Group;site:THREE.Group;siteKey?:string;started:number;from:{x:number;y:number};to:{x:number;y:number};duration:number;kind:'delivery'|'builder';resource?:ResourceId};
/** Presentation-only, bounded pool. Events never delay or mutate simulation. */
export function createEconomicActors(scene:THREE.Scene){
 const construction=createConstructionActivity(scene);
 const actors:Actor[]=[],geometry=new THREE.BoxGeometry(.055,.05,.055);
 const materials=Object.fromEntries(Object.entries(CARGO).map(([id,color])=>[id,new THREE.MeshStandardMaterial({color,roughness:1})])) as Record<ResourceId,THREE.MeshStandardMaterial>;
 const toolWood=new THREE.MeshStandardMaterial({color:'#87603c',roughness:1}),toolMetal=new THREE.MeshStandardMaterial({color:'#929b9d',roughness:.8});
 const handleGeometry=new THREE.CylinderGeometry(.007,.009,.12,5),headGeometry=new THREE.BoxGeometry(.065,.018,.024);
 const axeGeometry=new THREE.ConeGeometry(.038,.048,4),pickGeometry=new THREE.ConeGeometry(.016,.085,4);
 const create=()=>{
  const group=createWorker(),cargo=new THREE.Group(),cargoModel=new THREE.Group(),cargoFallback=new THREE.Mesh(geometry,materials.wood);
  cargo.position.set(.045,0,.075);cargo.add(cargoFallback,cargoModel);group.add(cargo);
  const tool=new THREE.Group(),handle=new THREE.Mesh(handleGeometry,toolWood),head=new THREE.Mesh(headGeometry,toolMetal);
  handle.rotation.x=Math.PI/2;handle.position.z=.05;head.position.z=.11;tool.add(handle,head);
  const axe=new THREE.Mesh(axeGeometry,toolMetal),pick=new THREE.Mesh(pickGeometry,toolMetal);
  axe.name='axe';axe.rotation.y=Math.PI/2;axe.position.set(.025,0,.11);
  pick.name='pick';pick.rotation.y=Math.PI/2;pick.position.z=.11;
  tool.add(axe,pick);head.name='hammer';
  tool.position.set(.032,-.025,.075);group.add(tool);group.visible=false;scene.add(group);
  const site=new THREE.Group();site.visible=false;scene.add(site);
  const actor:Actor={group,cargo,cargoModel,cargoFallback,tool,site,started:-Infinity,from:{x:0,y:0},to:{x:0,y:0},duration:2.6,kind:'delivery'};actors.push(actor);return actor;
 };
 const enqueue=(state:GameState,events:readonly GameEvent[],now:number)=>{
  const constructionSites=new Set<string>();
  for(const event of events){
   const development=event.type==='CityImproved';
   const display=development?developmentDisplays(state).find(item=>item.ownerId===event.playerId&&item.track===event.track):undefined;
   const displaySite=display?developmentDisplaySite(state,display):undefined;
   const targetId=display?.nodeId??event.targetId;
   if(!targetId)continue;
   const building=['SettlementConstructed','SettlementUpgraded','CityWallBuilt','MetropolisPlaced','CityImproved'].includes(event.type);
   const site=constructionSite(state,displaySite?{...event,targetId:targetId}:event,displaySite);
   if(site&&!constructionSites.has(targetId)){construction.enqueue(site,now);constructionSites.add(targetId);}
   const tile=event.sourceTileId?state.world.tiles[event.sourceTileId]:undefined,node=state.world.nodes[targetId],resource=Object.keys(event.resources??{})[0] as ResourceId|undefined;
   const delivery=event.type==='ResourcesProduced'&&tile&&node&&resource&&resource in materials;
   const builder=event.type==='RoadConstructed'||event.type==='BridgeConstructed'||event.type==='WonderBuilt'||building;
   if(!delivery&&!builder)continue;
   let from:{x:number;y:number},to:{x:number;y:number};
   if(delivery){
    const cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2),dx=node.x-cx,dy=node.y-cy,length=Math.hypot(dx,dy)||1;
    // Work beside the resource feature, then carry the result to its owner.
    const reach=['ore','brick','wood'].includes(resource!)?.64:.13;
    from={x:cx+dx/length*reach,y:cy+dy/length*reach};to={x:node.x,y:node.y};
   }
   else{
    const edge=state.world.connections[targetId],a=edge&&state.world.nodes[edge.fromNodeId],b=edge&&state.world.nodes[edge.toNodeId];
    if(displaySite)to={x:displaySite.x,y:displaySite.y};else if(node)to={x:node.x,y:node.y};else if(a&&b)to={x:(a.x+b.x)/2,y:(a.y+b.y)/2};else continue;
    const origin=Object.values(state.structures).filter(s=>s.ownerId===event.playerId&&s.nodeId!==targetId).map(s=>state.world.nodes[s.nodeId]!).sort((a,b)=>Math.hypot(a.x-to.x,a.y-to.y)-Math.hypot(b.x-to.x,b.y-to.y))[0];
    from=origin?{x:origin.x,y:origin.y}:{x:to.x-.2,y:to.y-.2};
   }
   const actor=actors.find(a=>now-a.started>=a.duration)??(actors.length<12?create():null);if(!actor)break;
   actor.from=from;actor.to=to;actor.kind=delivery?'delivery':'builder';actor.resource=delivery?resource:undefined;
   setWorkerAppearance(actor.group,builder?'builder':resource==='wheat'?'farmer':'worker');
   actor.started=now;actor.duration=Math.max(1.5,Math.min(4,Math.hypot(to.x-from.x,to.y-from.y)*2.4));
   actor.siteKey=undefined;actor.site.visible=false;
   if(delivery&&['wood','ore','brick'].includes(resource!)&&!actors.some(other=>other!==actor&&other.siteKey===tile.id&&now-other.started<other.duration)){
    actor.siteKey=tile.id;
    const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1;
    const x=from.x-dx/length*.19,y=from.y-dy/length*.19,groundTile=logicalTerrainAt(state.world,x,y);
    const z=groundTile?terrainSurfaceHeight(state.world,x,y,[groundTile.id]):sampleTerrainHeight(state.world,x,y);
    actor.site.position.set(x,y,z-.015);actor.site.rotation.z=Math.atan2(dy,dx);
    actor.site.userData.disposed=false;
    if(actor.site.userData.resource!==resource)setResourceWorksite(actor.site,resource);
   }
   actor.cargo.visible=!!delivery;actor.tool.visible=builder||!!delivery&&resource!=='wool'&&resource!=='water';
   for(const child of actor.tool.children){
    if(child.name==='axe')child.visible=resource==='wood';
    if(child.name==='pick')child.visible=resource==='ore';
    if(child.name==='hammer')child.visible=resource!=='wood'&&resource!=='ore';
   }
   if(actor.resource!==actor.cargoModel.userData.resource)setWorkerCargo(actor.cargoModel,actor.resource);
   if(delivery)actor.cargoFallback.material=materials[resource!];actor.group.visible=true;
  }
 };
 const update=(state:GameState,now:number)=>{
  construction.update(now);
  for(const actor of actors){
   const t=(now-actor.started)/actor.duration;
   if(t<0||t>=1){actor.group.visible=false;actor.site.visible=false;continue;}
   actor.site.visible=!!actor.siteKey;
   if(actor.site.visible)actor.site.scale.setScalar(.32*Math.min(1,t*12,(1-t)*5));
   const work=actor.kind==='delivery'&&actor.resource!=='wool'&&actor.resource!=='water',travel=work?Math.max(0,(t-.28)/.72):t;
   const p=travel*travel*(3-2*travel),x=actor.from.x+(actor.to.x-actor.from.x)*p,y=actor.from.y+(actor.to.y-actor.from.y)*p;
   const tile=logicalTerrainAt(state.world,x,y),surface=tile?terrainSurfaceHeight(state.world,x,y,[tile.id]):sampleTerrainHeight(state.world,x,y);
   actor.group.position.set(x,y,surface+.025+Math.abs(Math.sin(t*24))*.008);
   const heading=Math.atan2(actor.to.y-actor.from.y,actor.to.x-actor.from.x);
   const turn=work?Math.min(1,Math.max(0,(t-.20)/.14)):1;
   const turnEase=turn*turn*(3-2*turn);
   actor.group.rotation.z=heading+Math.PI*(1-turnEase);
   const striking=work?t<.28:actor.kind==='builder'&&t>.65;
   poseWorker(actor.group,now/1000,!striking,striking,actor.kind==='delivery'&&(!work||t>=.28));
   actor.tool.rotation.y=striking?Math.sin(t*65)*.95:0;
   actor.tool.visible=(work||actor.kind==='builder')&&striking;
   actor.cargo.visible=actor.kind==='delivery'&&(!work||t>=.28);
   actor.cargoFallback.visible=actor.cargoModel.children.length===0;
  }
 };
 const dispose=()=>{
  construction.dispose();
  const geometries=new Set<THREE.BufferGeometry>(),ownedMaterials=new Set<THREE.Material>([...Object.values(materials),toolWood,toolMetal]);geometries.add(geometry);geometries.add(handleGeometry);geometries.add(headGeometry);geometries.add(axeGeometry);geometries.add(pickGeometry);
  for(const actor of actors){actor.group.userData.disposed=true;actor.cargoModel.userData.disposed=true;actor.site.userData.disposed=true;scene.remove(actor.group,actor.site);actor.group.traverse(object=>{if(object instanceof THREE.Mesh&&!object.userData.sharedWorkerAsset){geometries.add(object.geometry);for(const material of Array.isArray(object.material)?object.material:[object.material])ownedMaterials.add(material);}});}
  geometries.forEach(g=>g.dispose());ownedMaterials.forEach(m=>m.dispose());
 };
 const previewConstruction=(state:GameState,now:number)=>{
  const structure=Object.values(state.structures)[0];
  if(structure)enqueue(state,[{sequence:0,round:state.round,type:'SettlementConstructed',playerId:structure.ownerId,targetId:structure.nodeId}],now);
 };
 const previewWorkers=(state:GameState,now:number)=>{
  const events:GameEvent[]=[];
  for(const resource of Object.keys(CARGO) as ResourceId[]){
   const tile=Object.values(state.world.tiles).find(tile=>tile.deposits.some(d=>d.resourceId===resource));
   if(!tile)continue;
   const node=Object.values(state.world.nodes).find(node=>node.adjacentTileIds.includes(tile.id)&&node.type==='vertex');
   if(node)events.push({sequence:0,round:state.round,type:'ResourcesProduced',playerId:state.players[0]?.id,targetId:node.id,sourceTileId:tile.id,resources:{[resource]:1}});
  }
  enqueue(state,events,now);
 };
 return {enqueue,update,dispose,previewConstruction,previewWorkers};
}
