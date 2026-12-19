import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {GameEvent,GameState} from '@hexlands/engine';
import {axialToWorld} from '@hexlands/world';
import {buildingBaseHeight,terrainSurfaceHeight} from '../terrain/terrainPlacement';

let timberRequest:Promise<THREE.Group>|undefined;
function loadTimber(){
 if(!timberRequest)timberRequest=new GLTFLoader().loadAsync('/assets/environment/construction-timber.glb').then(asset=>asset.scene).catch(error=>{timberRequest=undefined;throw error;});
 return timberRequest;
}

export type SiteKind='road'|'bridge'|'village'|'city'|'harbor'|'improvement'|'wonder';
export type ConstructionSite={x:number;y:number;z:number;angle:number;scale:number;kind:SiteKind;duration:number};
type ConstructionMaterial='wood'|'stone'|'brick';
type PiecePlan={x:number;y:number;z:number;size:[number,number,number];material:ConstructionMaterial};

/** Work proceeds along the road, across a pier, or upward through building courses. */
export function constructionPiecePlan(kind:SiteKind,index:number):PiecePlan{
 if(kind==='road')return {x:(index%4-1.5)*.17,y:-.333+(Math.floor(index/4)-.5)*.09,z:.025,size:[.075,.045,.025],material:'stone'};
 if(kind==='bridge'||kind==='harbor')return {x:(index-3.5)*.065,y:kind==='bridge'?-.333:0,z:.035,size:[.035,.14,.025],material:'wood'};
 const course=Math.floor(index/2),side=index%2?1:-1;
 const material:ConstructionMaterial=kind==='village'&&course>0?'wood':
  kind==='improvement'&&course%2?'brick':'stone';
 return {x:side*.075,y:course*.025,z:.025+course*.035,
  size:material==='wood'?[.075,.025,.025]:[.065,.045,.035],material};
}

/** Resolve a visual worksite from the already accepted command. */
export function constructionSite(state:GameState,event:GameEvent,display?:{x:number;y:number}):ConstructionSite|undefined{
 const id=event.targetId;if(!id)return;
 const node=state.world.nodes[id],edge=state.world.connections[id];
 if(['RoadConstructed','BridgeConstructed'].includes(event.type)&&edge){
  const a=state.world.nodes[edge.fromNodeId],b=state.world.nodes[edge.toNodeId];if(!a||!b)return;
  const angle=Math.atan2(b.y-a.y,b.x-a.x),x=(a.x+b.x)/2-Math.sin(angle)*.16,y=(a.y+b.y)/2+Math.cos(angle)*.16;
  return {x,y,z:terrainSurfaceHeight(state.world,x,y,edge.adjacentTileIds,state.structures)+.025,angle,scale:.48,kind:event.type==='BridgeConstructed'?'bridge':'road',duration:1.15};
 }
 if(event.type==='ShipConstructed'&&edge){
  const land=edge.adjacentTileIds.map(tileId=>state.world.tiles[tileId]).find(tile=>tile&&tile.terrainId!=='lake');
  const a=state.world.nodes[edge.fromNodeId],b=state.world.nodes[edge.toNodeId];if(!land||!a||!b)return;
  const center=axialToWorld(land.q,land.r),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
  const x=mx+(center.x-mx)*.3,y=my+(center.y-my)*.3;
  return {x,y,z:terrainSurfaceHeight(state.world,x,y,[land.id],state.structures)+.025,angle:Math.atan2(b.y-a.y,b.x-a.x),scale:.48,kind:'harbor',duration:1.5};
 }
 if(event.type==='WonderBuilt'){
  const wonder=state.expansion?.wonders?.[id];
  const site=node??(wonder?.nodeId?state.world.nodes[wonder.nodeId]:undefined)??Object.values(state.structures).filter(s=>s.ownerId===event.playerId).map(s=>state.world.nodes[s.nodeId]).find(Boolean);
  if(!site)return;
  return {x:site.x,y:site.y,z:buildingBaseHeight(state.world,site.id,state.structures)+.015,angle:0,scale:1.4,kind:'wonder',duration:2.2};
 }
 if(!node)return;
 const structure=state.structures[id];
 const allowed=['SettlementConstructed','SettlementUpgraded','CityWallBuilt','MetropolisPlaced','CityImproved'];
 if(!allowed.includes(event.type))return;
 if(!structure&&!display)return;
 const kind:SiteKind=display?'improvement':structure?.level===2?'city':state.ports.some(p=>{
  const e=state.world.connections[p.connectionId];return e?.fromNodeId===id||e?.toNodeId===id;
 })?'harbor':'village';
 const x=display?.x??node.x,y=display?.y??node.y;
 const z=display?terrainSurfaceHeight(state.world,x,y,node.adjacentTileIds,state.structures):buildingBaseHeight(state.world,id,state.structures);
 return {x,y,z:z+.015,angle:0,scale:display?.32:kind==='city'?1.2:.9,kind,duration:kind==='city'?1.9:1.7};
}

/** Short-lived material handling and dust. Gameplay never waits for this. */
export function createConstructionActivity(scene:THREE.Scene){
 const dustMaterial=new THREE.MeshBasicMaterial({color:'#c9b28a',transparent:true,opacity:.4,depthWrite:false});
 const dustGeometry=new THREE.IcosahedronGeometry(1,0),blockGeometry=new THREE.BoxGeometry(1,1,1);
 const materials={
  wood:new THREE.MeshStandardMaterial({color:'#997147',roughness:.95}),
  stone:new THREE.MeshStandardMaterial({color:'#9e9a86',roughness:1}),
  brick:new THREE.MeshStandardMaterial({color:'#b97d57',roughness:1})
 };
 type Site={group:THREE.Group;dust:THREE.Mesh[];blocks:THREE.Mesh[];plans:PiecePlan[];pile:THREE.Group;timber:THREE.Group;started:number;config:ConstructionSite};
 const sites:Site[]=[];let disposed=false;
 const create=()=>{
  const group=new THREE.Group(),pile=new THREE.Group(),timber=new THREE.Group();
  group.visible=false;scene.add(group);group.add(pile,timber);
  void loadTimber().then(model=>{
   if(disposed)return;
   const stack=model.clone(true);stack.rotation.x=Math.PI/2;stack.scale.setScalar(.15);
   stack.position.set(.43,-.22,.01);timber.add(stack);
  }).catch(()=>{});
  const dust=Array.from({length:6},()=>{const m=new THREE.Mesh(dustGeometry,dustMaterial);group.add(m);return m;});
  const blocks=Array.from({length:8},()=>{const m=new THREE.Mesh(blockGeometry,materials.stone);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;});
  for(let i=0;i<5;i++){
   const piece=new THREE.Mesh(blockGeometry,materials.stone);
   piece.position.set(.39+(i%2)*.065,-.23+Math.floor(i/2)*.055,.025+(i===4?.04:0));
   piece.scale.set(.062,.05,.045);piece.castShadow=true;pile.add(piece);
  }
  const site:Site={group,dust,blocks,plans:[],pile,timber,started:-Infinity,config:{x:0,y:0,z:0,angle:0,scale:1,kind:'village',duration:1.7}};
  sites.push(site);return site;
 };
 const enqueue=(config:ConstructionSite,now:number)=>{
  const site=sites.find(s=>now-s.started>s.config.duration)??(sites.length<4?create():null);if(!site)return;
  site.started=now;site.config=config;
  site.group.position.set(config.x,config.y,config.z);site.group.rotation.z=config.angle;site.group.scale.setScalar(config.scale);
  site.group.visible=true;
  site.timber.visible=config.kind==='village'||config.kind==='harbor'||config.kind==='bridge';
  // Reuse the stack and moving pieces as each site is recycled.
  const material=config.kind==='bridge'||config.kind==='harbor'?materials.wood:materials.stone;
  for(const piece of site.pile.children)if(piece instanceof THREE.Mesh)piece.material=material;
  site.plans=site.blocks.map((_,index)=>constructionPiecePlan(config.kind,index));
  for(const [index,block] of site.blocks.entries())block.material=materials[site.plans[index]!.material];
 };
 const update=(now:number)=>{
  for(const site of sites){
   const t=(now-site.started)/site.config.duration;site.group.visible=t>=0&&t<1;if(!site.group.visible)continue;
   const envelope=Math.min(1,t*9,(1-t)*5);
   site.pile.visible=envelope>.08;site.timber.visible=envelope>.08&&['village','harbor','bridge'].includes(site.config.kind);
   for(const [i,block] of site.blocks.entries()){
    const p=Math.max(0,Math.min(1,(t-.12-i*.075)/.27)),ease=p*p*(3-2*p);
    block.visible=p>0&&t<.93;
    // Move a stone from the stack toward the work face, settling in courses.
    const plan=site.plans[i]!;
    block.position.set(THREE.MathUtils.lerp(.42,plan.x,ease),THREE.MathUtils.lerp(-.22,plan.y,ease),plan.z+Math.sin(p*Math.PI)*.15);
    block.rotation.z=(1-ease)*.3;block.scale.set(...plan.size).multiplyScalar(envelope);
   }
   for(const [i,particle] of site.dust.entries()){
    const p=(t*2+i/6)%1,angle=i*2.399;
    particle.position.set(Math.cos(angle)*(.25+p*.17),Math.sin(angle)*(.25+p*.17),.02+p*.15);
    particle.scale.setScalar(.012*(1-p)*envelope);
   }
  }
 };
 const dispose=()=>{disposed=true;for(const site of sites)scene.remove(site.group);dustGeometry.dispose();dustMaterial.dispose();blockGeometry.dispose();Object.values(materials).forEach(m=>m.dispose());};
 return {enqueue,update,dispose};
}
