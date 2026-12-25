import {prepareRiverGeometry,riverGeometry,riverExcludes} from './riverGeometry';
import {createRiverBankContactSampler} from './riverBankContact';
import {nativeUncarvedSurfaceHeight} from './nativeTerrain';
import {Color} from 'three';
import {createMountainBoulderGeometry} from '../../../packages/renderer/src/terrain/mountain/mountainModels';
import {composeMountain} from '../../../packages/renderer/src/terrain/mountain/mountainComposition';
import {claySurfaceColor} from '../../../packages/renderer/src/terrain/clay/ClayTile';
import {composeClay} from '../../../packages/renderer/src/terrain/clay/clayComposition';
import {nativeRoadSections} from './nativeRoad';
import {nativeWoodland,nativeCropCover} from './nativeVegetation';
import {nativeMountainPigment,nativeMountainMesh} from './nativeMountain';
import {coastalWaterSurface} from './nativeCoastalWater';
import {nativeMissionMarkers} from './nativeExpeditionVisuals';
import {nativeSurfaceHeight as terrainSurfaceHeight,nativeBuildingBaseHeight} from './nativeTerrain';
import {cavalryPlacement,cavalryRoadPath} from './nativeCavalry';
import {createWheatStudyGeometry} from './cropStudy';
import {planetPresentation} from './planetPresentation';
import {projectRegionalPoint,projectPlacement} from './regionalProjection';
import {gameChoices} from './gameChoices';
import {choiceTarget} from './choiceTargets';
import {secondaryChoice} from './pairedChoices';
import {expeditionChoices} from './expeditionChoices';
// Local editor experiment. The TypeScript engine owns all state and validation.
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {bindClassicSphereRegion,dispatch,dispatchExpedition,legalActions,currentPlayer,commandRejectionReason,expeditionVictoryPoints,type GameCommand,type ExpeditionCommand} from '../../../packages/engine/src/index';
import {HeuristicController,playAiTurn,resolveAiDiscards,resolveAiCitiesDecisions,resolveAiWagonVotes,
 evaluateTradeResponse,evaluateGoodsTradeResponse,stepExpeditionAI} from '../../../packages/ai/src/index';
import {makeInteractiveFixture} from '../src/fixture';
import {standardCatalog,createStandardMap,standardWorld,standardStructures,standardRoads,standardPlayer,type StandardMap,type StandardMapOptions} from './standardMaps';
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {resolve} from 'node:path';
import {createDistantWheatGeometry} from '../../../packages/renderer/src/terrain/farmland/FarmlandTile';
import {createGrassTuftGeometry} from '../../../packages/renderer/src/terrain/pasture/pastureModels';
import {axialToWorld,sampleLayeredSurface,sampleTerrainSlope,TERRAIN_TRANSITION_PRESETS,attachRiverValleys,applyGeographicalLayers,GEOGRAPHY_PRESETS,geographyPreset,DEFAULT_GEOGRAPHY,type GeographyPreset} from '../../../packages/world/src/index';
import {createCoastalBeachGeometry,createCoastalLandColorTransitionGeometry} from '../../../packages/renderer/src/terrain/transitions/edgeTransitions';
import {banditTownTile,hideoutForTile,chooseHideoutSite,chooseBanditBossSite} from '../../../packages/renderer/src/bandits/hideout';
import {riverCourseCurve} from '../../../packages/renderer/src/riverPresentation';
import {tileAtVegetationPoint} from '../../../packages/renderer/src/terrain/forest/vegetationPlacement';

function decorationPrototype(g:import('three').BufferGeometry,compact=false){
 const p=g.getAttribute('position'),c=g.getAttribute('color');
 const vertices:number[][]=[],colors:number[][]=[];
 for(let i=0;i<p.count;i++){vertices.push([p.getX(i),p.getY(i),p.getZ(i)]);colors.push([c.getX(i),c.getY(i),c.getZ(i)]);}
 const indices=g.index?Array.from(g.index.array):Array.from({length:p.count},(_,i)=>i);
 g.dispose();
 if(!compact)return {vertices,colors,indices};
 const unique:number[][]=[],tints:number[][]=[],lookup=new Map<string,number>(),remap:number[]=[];
 for(let i=0;i<vertices.length;i++){
  const key=[...vertices[i]!,...colors[i]!].map(v=>v.toFixed(5)).join(',');
  let index=lookup.get(key);
  if(index===undefined){index=unique.length;lookup.set(key,index);unique.push(vertices[i]!);tints.push(colors[i]!);}
  remap.push(index);
 }
 return {vertices:unique,colors:tints,indices:indices.map(i=>remap[i]!)};
}
const prototypes={rock:decorationPrototype(createMountainBoulderGeometry()),wheat:decorationPrototype(createDistantWheatGeometry()),grass:decorationPrototype(createGrassTuftGeometry())};
const studyWheat=decorationPrototype(createWheatStudyGeometry(),true);
// Reference-driven strategic crop canopy. Keep the shared planting lattice and
// terrain unchanged; broader, shorter ears close the visible gaps at board scale.
const referenceWheat=(()=>{
 const g=createDistantWheatGeometry().scale(2.15,2.15,.70);
 const positions=g.getAttribute('position'),colors=g.getAttribute('color');
 const grain=new Color('#efb83d'),stem=new Color('#b88832'),c=new Color();
 for(let i=0;i<colors.count;i++){
  const t=Math.min(1,Math.max(0,(positions.getZ(i)-.12)/.07));
  c.copy(stem).lerp(grain,t).lerp(new Color().fromBufferAttribute(colors,i),.18);
  colors.setXYZ(i,c.r,c.g,c.b);
 }
 return decorationPrototype(g,true);
})();
const sessions = new Map<string,StandardMap>();
const mountainStudies=new WeakSet<StandardMap>();
// Explicitly opted-in native automation sessions use the same engine commands as the UI.
const testSuggestions=new Map<string,GameCommand|ExpeditionCommand|undefined>();
function sameCommand(a:unknown,b:unknown){
 return a!==undefined&&b!==undefined&&isDeepStrictEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
}
function nativeResponse(id:string,map:StandardMap){
 const data=snapshot(map);
 if(!testSuggestions.has(id))return data;
 let command:GameCommand|ExpeditionCommand|undefined;
 if(map.kind==='expedition'){
  if(map.state.phase!=='finished')command=stepExpeditionAI(map.state).command;
 }else if(map.state.phase!=='finished'){
  const state=map.state;
  const pending=Object.keys(state.pendingDiscards).length>0||!!state.citiesKnights?.decisions.length;
  if(pending)command=gameChoices(state,'p1')[0]?.command;
  else {
   try{
    const candidate=new HeuristicController().chooseAction(state);
    if(candidate?.playerId==='p1'&&!commandRejectionReason(state,candidate))command=candidate;
   }catch{/* Surface the lack of a suggestion to the test driver. */}
  }
 }
 if(command&&![data.turnCommand,...data.targets.map(t=>t.command),...data.choices.map(c=>c.command)].some(c=>sameCommand(c,command))){
  console.warn('Native test policy selected an unexposed action:',command.type);
  command=undefined;
 }
 testSuggestions.set(id,command);
 return {...data,suggestedCommand:command};
}
const registry=JSON.parse(readFileSync('experiments/engine-evaluation/unreal/migration/registry.json','utf8')) as {assets:{id:string;destination:string}[]};
const imported=new Map<string,string>(),animations=new Map<string,string>(),runningAnimations=new Map<string,string>(),dismountedAnimations=new Map<string,string>(),walkingAnimations=new Map<string,string>();
try {
 const report=JSON.parse(readFileSync('experiments/engine-evaluation/unreal/migration/import-report.json','utf8')) as {id:string;meshes:string[];animations?:string[];prepared?:boolean;skeletal?:boolean;status:string}[];
 for(const entry of report)if(entry.status==='imported'&&(entry.prepared||entry.skeletal||entry.meshes.length===1)&&entry.meshes[0]){
  imported.set(entry.id,entry.meshes[0]);
  if(entry.animations?.[0])animations.set(entry.id,entry.animations.find(p=>p.toLowerCase().includes('idle'))??entry.animations[0]);
  const dismounted=entry.animations?.find(p=>p.includes('Rider_Dismounted'));
  if(dismounted)dismountedAnimations.set(entry.id,dismounted);
  const walk=entry.animations?.find(p=>p.includes('Walk'));
  if(walk)walkingAnimations.set(entry.id,walk);
 }
}catch{/* The legacy preview remains available before importing the library. */}
// Prefer rigid-skin migrations while retaining the original static imports as fallback.
try{
 const rigid=JSON.parse(readFileSync('experiments/engine-evaluation/unreal/migration/rigid-animation-report.json','utf8')) as
  Record<string,{mesh:string;animation:string;clips:string[]}>;
 for(const [id,r] of Object.entries(rigid)){
  imported.set(id,r.mesh);animations.set(id,r.animation);
  const run=r.clips.find(p=>p.includes('_HEX_Run.'));
  if(run)runningAnimations.set(id,run);
 }
}catch{/* Static assets remain available if the optional migration is absent. */}
function asset(id:string){return imported.get('assets/'+id)??'';}

function terrainTile(world:ReturnType<typeof standardWorld>,tile:ReturnType<typeof standardWorld>['tiles'][string],unknown:ReadonlySet<string>,mountainStudy=false){
    // Restore the production landform for visible legacy mountains. Continuous
    // geology uses its own shared surface and keeps the existing terrain mesh.
    if(!unknown.has(tile.id)&&tile.terrainId==='mountain'&&!world.geology?.enabled){
     const mesh=nativeMountainMesh(world,tile,process.env.HEX_HEADWATER_COMPOSITION==='1'&&!world.sphericalRegion);
     return {id:tile.id,biome:tile.terrainId,number:tile.numberToken,
      vertices:world.sphericalRegion?mesh.vertices.map(p=>projectRegionalPoint(world,p[0]!,p[1]!,p[2]!)):mesh.vertices,
      triangles:mesh.triangles,pigments:mesh.pigments,
      ...(!world.sphericalRegion?{normals:mesh.normals}:{})};
    }
    const detailed=mountainStudy&&!unknown.has(tile.id)&&tile.terrainId==='mountain';
    const mountainColor=detailed?nativeMountainPigment(world,tile):undefined;
    const center=axialToWorld(tile.q,tile.r),vertices:number[][]=[],triangles:number[][]=[],sides=detailed||tile.terrainId==='clay'?72:36,rings=riverGeometry(world).length?64:(detailed||tile.terrainId==='clay'?24:8);
    const pigments:number[][]=[];
    const palette={grass:0x85a55d,fertileSoil:0xb69a55,earth:0x776044,clay:0xb47a4e,sand:0xcab47b,gravel:0x99917a,rock:0x777f83};
    const linear=(v:number)=>{v/=255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4;};
    const add=(x:number,y:number)=>{
     const height=unknown.has(tile.id)?-.18:tile.terrainId==='lake'?-.18:terrainSurfaceHeight(world,x,y,[tile.id]);
     vertices.push(projectRegionalPoint(world,x,y,height));
     if(mountainColor){pigments.push(mountainColor(x,y,height));return;}
     if(!unknown.has(tile.id)&&tile.terrainId==='clay'&&!world.geology?.enabled){
      const lx=x-center.x,ly=y-center.y,phase=(world.seed%97)*.013;
      const variation=Math.min(1,Math.max(0,.5+.22*Math.sin(lx*6+phase)+.22*Math.sin(ly*7-phase*.71)));
      const color=claySurfaceColor(height,0,variation).multiplyScalar(.52);
      pigments.push([color.r,color.g,color.b,1]);return;
     }

     if(!unknown.has(tile.id)&&tile.terrainId!=='lake'){
      const slope=world.geographicalLayers?sampleTerrainSlope(world,x,y).gradient:0;
      const surface=world.geographicalLayers?sampleLayeredSurface(world,x,y,slope)!:undefined;
      if(!surface){
       const base:Record<string,number>={forest:0x507448,farmland:0xb99a48,pasture:0x93af62,clay:0xb77c51,desert:0xcbb17c,mountain:0x777f83};
       const height=terrainSurfaceHeight(world,x,y,[tile.id]);
       const value=tile.terrainId==='mountain'&&height<.22?0x637b48:(base[tile.terrainId]??0x85a55d);
       pigments.push([linear((value>>16)&255)*.55,linear((value>>8)&255)*.55,linear(value&255)*.55,1]);return;
      }
      const rgb=[0,0,0];
      for(const key of Object.keys(palette) as (keyof typeof palette)[]){
       const hex=palette[key];for(let k=0;k<3;k++)rgb[k]!+=linear((hex>>(16-k*8))&255)*surface[key];
      }
      pigments.push([...rgb.map(v=>v*.55),1]);
     }
    };
    add(center.x,center.y);
    for(let ring=1;ring<=rings;ring++)for(let j=0;j<sides;j++){
     const segments=sides/6,edge=Math.floor(j/segments),u=(j%segments)/segments,a=edge*Math.PI/3,b=(edge+1)*Math.PI/3;
     add(center.x+(Math.cos(a)*(1-u)+Math.cos(b)*u)*ring/rings,center.y+(Math.sin(a)*(1-u)+Math.sin(b)*u)*ring/rings);
    }
    for(let j=0;j<sides;j++)triangles.push([0,1+j,1+(j+1)%sides]);
    for(let ring=1;ring<rings;ring++)for(let j=0;j<sides;j++){
     const a=1+(ring-1)*sides+j,b=1+(ring-1)*sides+(j+1)%sides;
     triangles.push([a,a+sides,b],[b,a+sides,b+sides]);
    }
    return {id:tile.id,biome:unknown.has(tile.id)?'fog':tile.terrainId,number:unknown.has(tile.id)?undefined:tile.numberToken,vertices,triangles,...(pigments.length?{pigments}:{})};

}

function unknownTiles(map:StandardMap){
 return new Set(Object.keys(map.kind==='expedition'?map.state.board.concealed:map.state.expansion?.fogTiles??{}));
}
function revealedTerrain(map:StandardMap,previous:ReadonlySet<string>){
 const unknown=unknownTiles(map),revealed=[...previous].filter(id=>!unknown.has(id));
 if(!revealed.length)return [];
 map.worldCache=undefined;
 const world=standardWorld(map);
 return revealed.flatMap(id=>world.tiles[id]?[terrainTile(world,world.tiles[id]!,unknown,mountainStudies.has(map))]:[]);
}

function snapshot(map:StandardMap) {
 const world=standardWorld(map),state=map.kind==='game'?map.state:undefined;
 const structures=standardStructures(map).map(s=>{
  const n=world.nodes[s.nodeId]!;
  const metropolis=state?.citiesKnights&&Object.entries(state.citiesKnights.metropolises).find(([,m])=>m?.nodeId===s.nodeId)?.[0];
  const key='harbor' in s?'exploration/harbor':metropolis?'cities-knights/models/metropolis-'+metropolis:s.level===2?'buildings/hexland-city':'buildings/hexland-village';
  return {...s,asset:asset(key),animation:animations.get('assets/'+key)??'',assetId:key,ownerIndex:map.kind==='game'?map.state.players.findIndex(p=>p.id===s.ownerId):map.state.players.indexOf(s.ownerId),
   ...(world.geographicalLayers?{foundation:true}:{}),x:n.x,y:n.y,z:world.geographicalLayers?nativeBuildingBaseHeight(world,s.nodeId,s.level):terrainSurfaceHeight(world,n.x,n.y,n.adjacentTileIds)};
 });
 const concealed=unknownTiles(map);
 const roads=standardRoads(map).map(r=>{
  const e=world.connections[r.connectionId]!,a=world.nodes[e.fromNodeId]!,b=world.nodes[e.toNodeId]!;
  const path=Array.from({length:5},(_,i)=>{
   const x=a.x+(b.x-a.x)*i/4,y=a.y+(b.y-a.y)*i/4;
   return [x,y,terrainSurfaceHeight(world,x,y,e.adjacentTileIds.filter(id=>!concealed.has(id)))];
  });
  return {...r,from:path[0],to:path[4],...(world.geographicalLayers?{path}:{}),...(!('bridge' in r && r.bridge)&&!e.adjacentTileIds.some(id=>concealed.has(id))?{sections:nativeRoadSections(world,e)}:{})};
 });
 const playerId=Object.keys(state?.pendingDiscards??{})[0]??standardPlayer(map);
 const actions=state?legalActions(state,playerId).filter(a=>['upgrade','buildSettlement','buildRoad','buildShip','rollDice','endTurn'].includes(a.type)):[];
 const targets=actions.flatMap<{command:GameCommand;x:number;y:number;z:number}>(command=>{
  if(command.type==='buildRoad'||command.type==='buildShip'){
   const e=world.connections[command.connectionId]!,a=world.nodes[e.fromNodeId]!,b=world.nodes[e.toNodeId]!;
   const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
   return [{command,x,y,z:terrainSurfaceHeight(world,x,y,e.adjacentTileIds)}];
  }
  if(command.type==='buildSettlement'||command.type==='upgrade'){
   const n=world.nodes[command.nodeId]!;
   return [{command,x:n.x,y:n.y,z:terrainSurfaceHeight(world,n.x,n.y,n.adjacentTileIds)}];
  }
  return [];
 });
 const units:{id:string;asset:string;animation:string;runAnimation:string;x:number;y:number;z:number;ownerIndex:number;size:number;scaleReference?:number}[]=[];
 const add=(id:string,key:string,x:number,y:number,z:number,ownerIndex=-1,size=450)=>units.push({id,asset:asset(key),animation:animations.get('assets/'+key)??'',runAnimation:runningAnimations.get('assets/'+key)??'',x,y,z,ownerIndex,size});
 const edgeUnit=(id:string,key:string,edgeId:string,owner:string)=>{
  const e=world.connections[edgeId];if(!e)return;
  const a=world.nodes[e.fromNodeId]!,b=world.nodes[e.toNodeId]!,x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  add(id,key,x,y,-.14,map.kind==='game'?map.state.players.findIndex(p=>p.id===owner):map.state.players.indexOf(owner));
 };
 if(state){
  const atNode=(id:string,key:string,nodeId:string,size:number,owner=-1)=>{
   const n=world.nodes[nodeId];if(n)add(id,key,n.x,n.y,terrainSurfaceHeight(world,n.x,n.y,n.adjacentTileIds),owner,size);
  };
  const atTile=(id:string,key:string,tileId:string,size:number,owner=-1)=>{
   const t=world.tiles[tileId];if(!t)return;
   const c=axialToWorld(t.q,t.r);
   add(id,key,c.x,c.y,terrainSurfaceHeight(world,c.x,c.y,[t.id]),owner,size);
  };
  for(const nodeId of state.citiesKnights?.walls??[])atNode('wall:'+nodeId,'cities-knights/models/city-walls',nodeId,1250);
  const merchant=state.citiesKnights?.merchant;
  if(merchant)atTile('merchant','cities-knights/models/merchant-traveler',merchant.tileId,400,state.players.findIndex(p=>p.id===merchant.ownerId));
  if(state.citiesKnights){
   // The fleet is a presentation of the authoritative invasion track.
   const centers=Object.values(world.tiles).map(t=>axialToWorld(t.q,t.r));
   const east=Math.max(...centers.map(c=>c.x)),mid=centers.reduce((s,c)=>s+c.y,0)/centers.length;
   const progress=Math.min(1,Math.max(0,state.citiesKnights.barbarianPosition/7));
   const x=east+2.1+(1-progress)*4;
   add('barbarian-flagship','cities-knights/models/barbarian-flagship',x,mid,-.12,-1,850);
   add('barbarian-escort','cities-knights/models/barbarian-escort',x+.7,mid+1.25,-.12,-1,620);
  }
  if(state.expansion?.pirateFortressNodeId)atNode('fortress','seafarers/fortress',state.expansion.pirateFortressNodeId,850);
  if(state.expansion?.pirateTileId)atTile('pirate','ships/hexland-sail-ship',state.expansion.pirateTileId,700);
  for(const [name,m] of Object.entries(state.expansion?.wonders??{}))if(m.nodeId)atNode('wonder:'+name,'seafarers/'+name+'-1',m.nodeId,1200);
  for(const [owner,w] of Object.entries(state.tradersTrade?.wagons??{}))
   if(w.nodeId)atNode('wagon:'+owner,'cities-knights/models/covered-wagon',w.nodeId,650,state.players.findIndex(p=>p.id===owner));
  for(const [owner,w] of Object.entries(state.merchantTrains?.wagons??{})){
   const a=world.nodes[w.tail],b=world.nodes[w.head];if(a&&b)add('train:'+owner,'cities-knights/models/cargo-wagon',(a.x+b.x)/2,(a.y+b.y)/2,terrainSurfaceHeight(world,(a.x+b.x)/2,(a.y+b.y)/2,[]),-1,600);
  }
  if(state.robberTileId){
   const town=banditTownTile(world);
   if(town){
    const p=chooseHideoutSite(world,town,Object.values(state.structures),Object.values(state.roads));
    add('bandit-town','hideouts/'+hideoutForTile(town),p.x,p.y,terrainSurfaceHeight(world,p.x,p.y,[town.id]),-1,900);
   }
   const tile=world.tiles[state.robberTileId];
   if(tile){
    const p=chooseBanditBossSite(world,tile,Object.values(state.structures),Object.values(state.roads));
    add('robber','robbers/robber',p.x,p.y,terrainSurfaceHeight(world,p.x,p.y,[tile.id])+.04,-1,300);
   }
  }
  for(const ship of Object.values(state.expansion?.ships??{}))edgeUnit(ship.connectionId,ship.warship?'seafarers/warship':'ships/hexland-sail-ship',ship.connectionId,ship.ownerId);
  for(const k of Object.values(state.citiesKnights?.knights??{})){
   const n=world.nodes[k.nodeId];
   if(n){
    const z=terrainSurfaceHeight(world,n.x,n.y,n.adjacentTileIds),owner=state.players.findIndex(p=>p.id===k.ownerId);
    const frame=cavalryPlacement(n.x,n.y,z,k.active,(x,y)=>terrainSurfaceHeight(world,x,y,n.adjacentTileIds));
    add(k.id+':mount','cities-knights/models/horse-batched',frame.horse.x,frame.horse.y,frame.horse.z,owner,frame.size);
    units[units.length-1]!.scaleReference=frame.scaleReference;
    const riderKey='cities-knights/models/rider-tier-'+k.strength;
    add(k.id,riderKey,frame.rider.x,frame.rider.y,frame.rider.z,owner,frame.size);
    const rider=units[units.length-1]!;
    rider.scaleReference=frame.scaleReference;
    if(!k.active)rider.animation=dismountedAnimations.get('assets/'+riderKey)??rider.animation;
   }
  }
 }else if(map.kind==='expedition'){
  for(const ship of Object.values(map.state.ships)){
   edgeUnit(ship.id,'ships/hexland-sail-ship',ship.routeId,ship.ownerId);
   // A generic load communicates that the vessel is occupied without
   // exposing cargo contents through a resource-specific model.
   if(Object.values(map.state.cargo).some(c=>c.location.kind==='ship'&&c.location.id===ship.id)){
    const e=world.connections[ship.routeId];if(!e)continue;
    const a=world.nodes[e.fromNodeId]!,b=world.nodes[e.toNodeId]!;
    add('cargo:'+ship.id,'buildings/settlement-details/supply-sacks',(a.x+b.x)/2,(a.y+b.y)/2,.04,-1,165);
   }
  }
  // Match the web client's public mission markers. Never inspect a site's
  // type before its tile is revealed, and remove conquered lairs.
  for(const {tileId,kind,asset:key} of nativeMissionMarkers(map.state)){
   const tile=world.tiles[tileId];if(!tile)continue;
   const {x,y}=axialToWorld(tile.q,tile.r);
   add('mission:'+tileId,key,x,y,kind==='fish'?-.07:terrainSurfaceHeight(world,x,y,[tileId])+.015,-1,
    kind==='lair'?850:kind==='fish'?650:850);
  }
  const pirate=map.state.pirateTileId&&map.state.board.known[map.state.pirateTileId];
  if(pirate){
   const {x,y}=axialToWorld(pirate.q,pirate.r);
   add('expedition-pirate','seafarers/pirate',x,y,-.14,
    map.state.pirateOwnerId?map.state.players.indexOf(map.state.pirateOwnerId):-1,700);
  }
 }
 const ports=(state?.ports??[]).flatMap(port=>{
  const e=world.connections[port.connectionId];if(!e)return [];
  const a=world.nodes[e.fromNodeId]!,b=world.nodes[e.toNodeId]!,x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  return [{id:port.id,x,y,z:terrainSurfaceHeight(world,x,y,e.adjacentTileIds)+.03,label:port.ratio+':1'}];
 });
 const turnCommand=map.kind==='expedition' ?
  (map.state.phase==='awaitRoll'?{type:'rollProduction',playerId:map.state.activePlayerId}:
   map.state.phase==='tradeBuild'?{type:'beginMovement',playerId:map.state.activePlayerId}:
   map.state.phase==='movement'?{type:'endTurn',playerId:map.state.activePlayerId}:undefined) :
  actions.find(a=>a.type==='rollDice'||a.type==='endTurn');
 const player=state?.players.find(p=>p.id===(state.players.some(x=>x.controller==='ai')?'p1':playerId));
 const status=state&&player?{phase:state.phase,step:state.turnStep,active:currentPlayer(state).name,
  resources:player.resources,victoryPoints:player.victoryPoints,developmentCards:player.developmentCards.length,
  winner:state.players.find(p=>p.id===state.winnerId)?.name,
  ...(state.citiesKnights?{commodities:state.citiesKnights.commodities[player.id],
   improvements:state.citiesKnights.improvements[player.id],barbarianPosition:state.citiesKnights.barbarianPosition,
   progressCards:state.citiesKnights.hands[player.id]?.length}:{})}:
  map.kind==='expedition'?{phase:map.state.phase,step:'Turn '+map.state.turnNumber,active:map.state.activePlayerId,
   resources:map.state.wallets.p1!.resources,gold:map.state.wallets.p1!.gold,
   victoryPoints:expeditionVictoryPoints(map.state,'p1'),winner:map.state.winnerId}:undefined;
 const choices=state?gameChoices(state,state.players.some(p=>p.controller==='ai')?'p1':playerId):map.kind==='expedition'?expeditionChoices(map.state):[];
 const tradePlayer=state&&player?player.id:'p1';
 const tradeInfo=state&&state.phase==='playing'&&state.turnStep==='actions'&&currentPlayer(state).id===tradePlayer&&
   !state.pendingTrade&&!state.pendingGoodsTrade?{
    playerId:tradePlayer,mode:state.citiesKnights?'goods':'resources',
    gold:!!(state.rivers||state.barbarianAttack||state.tradersTrade),
    players:state.players.filter(p=>p.id!==tradePlayer).map(p=>({id:p.id,name:p.name}))
   }:map.kind==='expedition'&&map.state.phase==='tradeBuild'&&map.state.activePlayerId==='p1'&&!map.state.pendingTrade?
    {playerId:'p1',mode:'expedition',gold:true,players:map.state.players.filter(id=>id!=='p1').map(id=>({id,name:id}))}:undefined;
 const project=(p:number[])=>projectRegionalPoint(world,p[0]!,p[1]!,p[2]!);
 const projectedRoads=world.sphericalRegion?roads.map(r=>({...r,from:project(r.from!),to:project(r.to!),path:r.path?.map(project)})):roads;
 return {playerColors:state?.players.map(p=>p.color)??[],structures:structures.map(p=>projectPlacement(world,p)),roads:projectedRoads,
  units:units.map(p=>projectPlacement(world,p)),ports:ports.map(p=>projectPlacement(world,p)),actions,
  targets:targets.map(p=>projectPlacement(world,p)),turnCommand,status,tradeInfo,choices:choices.map(c=>{
   const second=state?secondaryChoice(c.command as GameCommand):undefined;
   return {...c,target:choiceTarget(world,c.command),...(second?{secondaryTarget:choiceTarget(world,second)}:{})};
  }),options:map.options};
}

const saveDirectory=resolve('experiments/engine-evaluation/unreal/Saved/HexLandSessions');
const saveFile=resolve(saveDirectory,'quick-save.json');
const profileFile=resolve(saveDirectory,'profile-fixture.json');
// Optional read-only capture fixture. Profile saves always use profileFile.
const profileReadFile=process.env.HEX_UNREAL_PROFILE_FIXTURE?resolve(process.env.HEX_UNREAL_PROFILE_FIXTURE):profileFile;
const server=createServer(async(req,res)=>{
 const reply=(status:number,data:unknown)=>{
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
 };
 if(req.method!=='POST'){reply(405,{error:'POST required'});return;}
 try{
  let body='';
  for await(const chunk of req){body+=chunk;if(body.length>8192){reply(413,{error:'Request too large'});return;}}
  const input=JSON.parse(body||'{}');
  if(req.url==='/catalog'){reply(200,standardCatalog);return;}
  if(req.url==='/session'){
   let restoredMap:StandardMap|undefined;
   if(input.loadQuickSave===true||input.loadProfileFixture===true){
    try{
     const saved=JSON.parse(readFileSync(input.loadProfileFixture===true?profileReadFile:saveFile,'utf8')) as {schema:string;map:StandardMap};
     if(saved.schema!=='hexland-unreal-save-v1'||!saved.map?.options||!['game','expedition'].includes(saved.map.kind))throw Error('Unsupported save');
     // Reconstruct through the same terrain response path used by new sessions.
     input.seed=saved.map.options.seed;input.radius=saved.map.options.radius;
     input.mode=saved.map.options.mode;input.scenario=saved.map.options.scenario;
     input.geographyPreset=saved.map.options.geography;input.spherical=saved.map.options.binding==='spherical';
     restoredMap=saved.map;
    }catch{reply(400,{error:'No compatible quick save is available.'});return;}
   }
   const seed=input.seed??42851;
   if(!Number.isSafeInteger(seed)){reply(400,{error:'Invalid seed'});return;}
   if(sessions.size>=16){
    const oldest=sessions.keys().next().value!;
    sessions.delete(oldest);testSuggestions.delete(oldest);
   }
   const radius=input.radius??3;
   if(![2,3,4,8].includes(radius)){reply(400,{error:'Invalid radius'});return;}
   let map:StandardMap;
   try {
    if(restoredMap){map=restoredMap;delete map.worldCache;}
    else if(input.mode){
     const options:StandardMapOptions={mode:input.mode,scenario:input.scenario??'standard',seed,radius,geography:input.geographyPreset??'legacy',binding:input.spherical?'spherical':'flat'};
   const interactive=input.interactiveSetup===true;
     map=createStandardMap(options,input.nativePairFixture===true||!interactive,interactive);
     if(input.nativePairFixture===true&&options.mode==='classic'&&map.kind==='game'){
      map.state.activePlayerIndex=0;map.state.phase='playing';map.state.turnStep='actions';map.state.turnCount=3;
      map.state.players[0]!.developmentCards.push({id:'native-pair-test',type:'roadBuilding',boughtTurn:0,played:false});
     }
    }else{
     const state=makeInteractiveFixture(radius,seed);
     if(input.spherical===true)bindClassicSphereRegion(state.world,{seed,resolution:3,radiusMeters:1000000});
     if(input.geographyPreset!==undefined){
      if(!GEOGRAPHY_PRESETS.includes(input.geographyPreset as GeographyPreset))throw Error('Invalid geography preset');
      Object.assign(state.world,applyGeographicalLayers(state.world,geographyPreset(input.geographyPreset)));
      if(state.rivers)attachRiverValleys(state.world,state.rivers.courses);
     }
     map={kind:'game',state,options:{mode:'classic',scenario:'fixture',seed,radius,geography:input.geographyPreset??'legacy',binding:input.spherical?'spherical':'flat'}};
    }
   }catch(error){reply(400,{error:String(error)});return;}
   const id=randomUUID(),world=standardWorld(map);
   const nodes=Object.values(world.nodes);
   const minX=Math.min(...nodes.map(n=>n.x)),maxX=Math.max(...nodes.map(n=>n.x));
   const minY=Math.min(...nodes.map(n=>n.y)),maxY=Math.max(...nodes.map(n=>n.y));
   const cameraBounds={x:(minX+maxX)/2,y:(minY+maxY)/2,extentX:(maxX-minX)/2+1,extentY:(maxY-minY)/2+1};
   const state=map.kind==='game'?map.state:undefined;
   const structures=standardStructures(map);
   sessions.set(id,map);
   if(input.mountainStudy===true)mountainStudies.add(map);
   if(input.nativeAutoplay===true)testSuggestions.set(id,undefined);
   const unknown=map.kind==='expedition'?new Set(Object.keys(map.state.board.concealed)):new Set(Object.keys(state?.expansion?.fogTiles??{}));
   if(process.env.HEX_HYDROLOGY==='1'&&state?.rivers){
    delete world.geographicalRivers;
    prepareRiverGeometry(world,state.rivers.courses,(x,y)=>{
     const tile=tileAtVegetationPoint(world,x,y);
     return nativeUncarvedSurfaceHeight(world,x,y,tile?[tile.id]:[]);
    },process.env.HEX_HEADWATER_COMPOSITION==='1'&&!world.sphericalRegion);
   }
   const terrain=input.terrain===true?Object.values(world.tiles).map(tile=>terrainTile(world,tile,unknown,mountainStudies.has(map))):undefined;
   const vegetation=input.terrain===true?nativeWoodland(world,{...(world.geographicalLayers?{transitions:TERRAIN_TRANSITION_PRESETS.natural}:{})}).filter(v=>!unknown.has(v.tileId)).filter(v=>!riverExcludes(world,v.x,v.y,.25)).filter(v=>
    structures.every(s=>{const n=world.nodes[s.nodeId]!;return Math.hypot(n.x-v.x,n.y-v.y)>.55;})
   ).map(v=>({...v,z:terrainSurfaceHeight(world,v.x,v.y,[v.tileId])})):undefined;
   const bankContact=process.env.HEX_RIVER_BANK_CONTACT==='1'&&terrain&&riverGeometry(world).length&&!world.sphericalRegion?
    createRiverBankContactSampler(terrain):undefined;
   const rivers=input.terrain===true&&riverGeometry(world).length?riverGeometry(world).map(river=>{
 const vertices:number[][]=[],water:number[][]=[],banks:number[][]=[];
 river.samples.forEach((s,i)=>{
  for(const side of [-1.6,-1,0,1,1.6]){
   const offset=side*s.halfWidth;
   const x=s.x-s.flow.y*offset,y=s.y+s.flow.x*offset;
   const outer=Math.abs(side)>1;
   const tile=tileAtVegetationPoint(world,x,y);
   // The material-only ribbon historically floats over the carved bank. Keep
   // the previous experiment intact; opt in to using the same surface sampler
   // as the terrain mesh for the outer bank edge.
   const z=outer?(bankContact?
     bankContact.height(x,y,terrainSurfaceHeight(world,x,y,tile?[tile.id]:[])):
     nativeUncarvedSurfaceHeight(world,x,y,tile?[tile.id]:[])+.012):s.water+.018;
   vertices.push(projectRegionalPoint(world,x,y,z));
  }
  if(i<river.samples.length-1)for(let j=0;j<4;j++){
   const a=i*5+j,faces:[[number,number,number],[number,number,number]]=[[a,a+5,a+1],[a+1,a+5,a+6]];
   (j===0||j===3?banks:water).push(...faces);
  }
 });
 return {vertices,water,banks};
 }):input.terrain===true?(state?.rivers?.courses??[]).filter(c=>c.length>=2).map(course=>{
    const curve=riverCourseCurve(world,course),vertices:number[][]=[],water:number[][]=[],banks:number[][]=[];
    const samples=72;
    for(let i=0;i<=samples;i++){
     const p=curve.getPoint(i/samples),d=curve.getTangent(i/samples),width=.15+.025*Math.sin(i*.37);
     for(const side of [-1.5,-1,0,1,1.5]){
      const x=p.x-side*d.y*width,y=p.y+side*d.x*width;
      const tile=tileAtVegetationPoint(world,x,y);
      vertices.push([x,y,terrainSurfaceHeight(world,x,y,tile?[tile.id]:[])+.025]);
     }
     if(i<samples)for(let j=0;j<4;j++){
      const a=i*5+j,faces=[[a,a+5,a+1],[a+1,a+5,a+6]];
      (j===0||j===3?banks:water).push(...faces);
     }
    }
    return {vertices:vertices.map(p=>projectRegionalPoint(world,p[0]!,p[1]!,p[2]!)),water,banks};
   }):undefined;
   bankContact?.dispose();
   const coast=input.terrain===true?createCoastalBeachGeometry(world,.24,(x,y,id)=>terrainSurfaceHeight(world,x,y,[id]),'#dfc582','#64b3b6',-.19):null;
   const shoreline=coast?decorationPrototype(coast,true):undefined;
   let shoreLand:ReturnType<typeof decorationPrototype>|undefined;
   if(input.terrain===true){
    const band=createCoastalLandColorTransitionGeometry(world,.30,(x,y,id)=>terrainSurfaceHeight(world,x,y,[id]));
    if(band){
     const p=band.getAttribute('position'),c=band.getAttribute('color'),land=Object.values(world.tiles).filter(t=>t.terrainId!=='lake');
     const palette:Record<string,number>={forest:0x507448,farmland:0xb99a48,pasture:0x93af62,clay:0xb77c51,desert:0xcbb17c,mountain:0x637b48};
     const linear=(v:number)=>{v/=255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4;};
     for(let i=0;i<p.count;i++){
      let nearest=land[0],distance=Infinity;
      for(const t of land){
       const d=(1.5*t.q-p.getX(i))**2+(Math.sqrt(3)*(t.r+t.q/2)-p.getY(i))**2;
       if(d<distance){distance=d;nearest=t;}
      }
      const hex=palette[nearest?.terrainId??'pasture']??0x85a55d,alpha=c.getW(i);
      c.setXYZ(i,linear(hex>>16&255)*(1-alpha)+c.getX(i)*alpha,linear(hex>>8&255)*(1-alpha)+c.getY(i)*alpha,linear(hex&255)*(1-alpha)+c.getZ(i)*alpha);
     }
     shoreLand=decorationPrototype(band,true);
    }
   }
   const decorations=input.terrain===true?[
    ...nativeCropCover(world,state?.structures,unknown).map(p=>{
     const tile=tileAtVegetationPoint(world,p.x,p.y);
     return {...p,z:terrainSurfaceHeight(world,p.x,p.y,tile?[tile.id]:[])+.012};
    }),
    ...Object.values(world.tiles).filter(t=>!unknown.has(t.id)&&['clay','mountain'].includes(t.terrainId)).flatMap(tile=>{
     const center=axialToWorld(tile.q,tile.r);
     const rocks=tile.terrainId==='clay'?composeClay(world,tile,{structures:state?.structures}).rubble
      .filter(r=>!r.faded).map(r=>({...r,x:center.x+r.x,y:center.y+r.y,
       color:['#9b6247','#aa6949','#b87550','#c17d54','#d09162','#a8664c','#d8a477'][r.colorIndex]!}))
      :composeMountain(world,tile,{structures:state?.structures}).boulders.filter(r=>!r.faded)
       .map(r=>({...r,x:center.x+r.x,y:center.y+r.y}));
     return rocks.map(r=>{
      const color=new Color(r.color).multiplyScalar(.55);
      return {kind:'rock',x:r.x,y:r.y,z:terrainSurfaceHeight(world,r.x,r.y,[tile.id])+r.size*.14,
       rotation:r.rotation,scale:r.size,height:r.size*.56,tint:[color.r,color.g,color.b]};
     });
    })
   ]:undefined;
   // Do not derive coastal tint from concealed terrain.
   const coastalSurface=input.coastalWaterStudy===true&&unknownTiles(map).size===0?
    coastalWaterSurface(world,cameraBounds):undefined;
   const waterSurface=world.sphericalRegion?(coastalSurface??(()=>{
    const vertices:number[][]=[],triangles:number[][]=[],steps=40;
    const span=Math.max(cameraBounds.extentX,cameraBounds.extentY)*3+6;
    for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){
     const x=cameraBounds.x-span+2*span*i/steps,y=cameraBounds.y-span+2*span*j/steps;
     vertices.push(projectRegionalPoint(world,x,y,-.185));
     if(i<steps&&j<steps){const a=j*(steps+1)+i;triangles.push([a,a+1,a+steps+1],[a+1,a+steps+2,a+steps+1]);}
    }
    return {vertices,triangles};
   })()):undefined;
   for(const shape of [shoreline,shoreLand])if(shape&&world.sphericalRegion)
    shape.vertices=shape.vertices.map(p=>projectRegionalPoint(world,p[0]!,p[1]!,p[2]!));
   const globeAnchor=input.continuousGlobe===true&&world.sphericalRegion?
    {radius:world.sphericalRegion.radiusMeters/(world.geographicalLayers?.config.metersPerBoardUnit??DEFAULT_GEOGRAPHY.metersPerBoardUnit)*1000}:undefined;
   reply(200,{schema:'hexland-runtime-v1',layered:!!world.geographicalLayers,id,seed,radius,cameraBounds,waterSurface,globeAnchor,
    coastalWaterSurface:world.sphericalRegion?undefined:coastalSurface,
    sphericalRegion:world.sphericalRegion,terrain,vegetation:vegetation?.map(p=>projectPlacement(world,p)),rivers,decorations:decorations?.filter(p=>!riverExcludes(world,p.x,p.y,Math.min(.3,p.scale??.1))).map(p=>projectPlacement(world,p)),shoreline,shoreLand,prototypes:input.terrain===true?(input.referenceWheat?{...prototypes,wheat:referenceWheat}:input.cropStudy?{...prototypes,wheat:studyWheat}:prototypes):undefined,...nativeResponse(id,map)});return;
  }
  const map=sessions.get(input.id);
  if(!map){reply(404,{error:'Unknown session'});return;}
  if(req.url==='/snapshot'){reply(200,snapshot(map));return;}
  if(req.url==='/planet'){reply(200,planetPresentation(standardWorld(map),unknownTiles(map),input.anchored===true&&!!standardWorld(map).sphericalRegion));return;}
  if(req.url==='/profile-save'){
   if(!testSuggestions.has(input.id)){reply(400,{error:'Profile fixtures require an automation session.'});return;}
   mkdirSync(saveDirectory,{recursive:true});
   const {worldCache:_,...persisted}=map;
   writeFileSync(profileFile+'.tmp',JSON.stringify({schema:'hexland-unreal-save-v1',map:persisted}));
   renameSync(profileFile+'.tmp',profileFile);
   reply(200,{saved:true});return;
  }
  if(req.url==='/save'){
   mkdirSync(saveDirectory,{recursive:true});
   const {worldCache:_,...persisted}=map;
   writeFileSync(saveFile+'.tmp',JSON.stringify({schema:'hexland-unreal-save-v1',map:persisted}));
   renameSync(saveFile+'.tmp',saveFile);
   reply(200,{...snapshot(map),saved:true});return;
  }
  if(map.kind==='expedition'){
   if(req.url!=='/command'){reply(404,{error:'Unknown route'});return;}
   const command=input.command as ExpeditionCommand;
   if(!command||command.playerId!==(map.state.pendingTrade?.to??Object.keys(map.state.pendingDiscards)[0]??map.state.activePlayerId)||
    (!['rollProduction','beginMovement','endTurn','offerTrade'].includes(command.type)&&
     !expeditionChoices(map.state).some(c=>sameCommand(c.command,command)))){
    reply(400,{error:'Unsupported expedition command'});return;
   }
   const previousUnknown=unknownTiles(map);
   const previousRoute=command.type==='move'?map.state.ships[command.shipId]?.routeId:undefined;
   const result=dispatchExpedition(map.state,command);
   if(!result.ok){reply(400,{error:result.reason});return;}
   map.state=result.state;map.worldCache=undefined;
   // The same visible-information policy used by the web client controls the
   // other expedition players. Yield at every decision belonging to p1.
   for(let i=0;i<250&&map.state.phase!=='finished';i++){
    const actor=map.state.pendingTrade?.to??Object.keys(map.state.pendingDiscards)[0]??map.state.activePlayerId;
    if(actor==='p1')break;
    const next=stepExpeditionAI(map.state);
    if(!next.command||next.state===map.state)break;
    map.state=next.state;map.worldCache=undefined;
   }
   const motionPaths=[];
   if(command.type==='move'&&previousRoute){
    const world=standardWorld(map);
    const points=[previousRoute,...(command.viaRouteIds??[]),command.routeId].flatMap(id=>{
     const edge=world.connections[id];if(!edge)return [];
     const a=world.nodes[edge.fromNodeId]!,b=world.nodes[edge.toNodeId]!,x=(a.x+b.x)/2,y=(a.y+b.y)/2;
     return [projectPlacement(world,{x,y,z:-.14})];
    });
    if(points.length>1){
     motionPaths.push({id:command.shipId,points,vessel:true});
     if(Object.values(map.state.cargo).some(c=>c.location.kind==='ship'&&c.location.id===command.shipId)){
      const cargoPoints=[previousRoute,...(command.viaRouteIds??[]),command.routeId].flatMap(id=>{
       const edge=world.connections[id];if(!edge)return [];
       const a=world.nodes[edge.fromNodeId]!,b=world.nodes[edge.toNodeId]!;
       return [projectPlacement(world,{x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:.04})];
      });
      motionPaths.push({id:'cargo:'+command.shipId,points:cargoPoints});
     }
    }
   }
   const terrain=revealedTerrain(map,previousUnknown);
   reply(200,{...nativeResponse(input.id,map),motionPaths,...(terrain.length?{revealedTerrain:terrain}:{})});return;
  }
  const state=map.state,playerId=Object.keys(state.pendingDiscards)[0]??standardPlayer(map);
  if(req.url==='/actions'){
   reply(200,{actions:legalActions(state,playerId).filter(a=>['upgrade','buildSettlement','buildRoad','buildShip'].includes(a.type))});return;
  }
  if(req.url==='/command'){
   const previousUnknown=unknownTiles(map);
   const command=input.command as GameCommand;
   const interactive=state.players.some(p=>p.controller==='ai');
   const customDiscard=(command?.type==='discardResources'||command?.type==='discardGoods')&&!commandRejectionReason(state,command);
   const customTrade=command?.type==='offerTrade'||command?.type==='offerGoodsTrade';
   const choice=customDiscard||customTrade||
    (command&&gameChoices(state,interactive?'p1':playerId).some(c=>sameCommand(c.command,command)));
   if(!command||command.playerId!==(interactive?'p1':playerId)||
    (!choice&&!['upgrade','buildSettlement','buildRoad','buildShip','rollDice','endTurn'].includes(command.type))){reply(400,{error:'Unsupported command'});return;}
   const result=dispatch(state,command);
   if(!result.ok){reply(400,{error:result.reason});return;}
   map.state=resolveAiWagonVotes(resolveAiCitiesDecisions(resolveAiDiscards(result.state)));
   if(interactive){
    for(let i=0;i<60&&map.state.phase!=='finished';i++){
     const response=evaluateTradeResponse(map.state)??evaluateGoodsTradeResponse(map.state);
     if(response){
      const resolved=dispatch(map.state,response);
      if(resolved.ok){map.state=resolved.state;continue;}
     }
     if(currentPlayer(map.state).controller!=='ai')break;
     const next=playAiTurn(map.state,20);
     if(next===map.state)break;
     map.state=next;
    }
   }
   const terrain=revealedTerrain(map,previousUnknown);
   const motionPaths=[];
   for(const movingKnight of Object.values(state.citiesKnights?.knights??{})){
    const finalKnight=map.state.citiesKnights?.knights[movingKnight.id];
    if(!finalKnight||finalKnight.nodeId===movingKnight.nodeId||finalKnight.strength!==movingKnight.strength)continue;
    const knightPath=cavalryRoadPath(state,movingKnight.ownerId,movingKnight.nodeId,finalKnight.nodeId);
    if(knightPath.length<2)continue;
    const world=state.world;
    for(const role of ['mount','rider'] as const){
     const key='assets/cities-knights/models/'+(role==='mount'?'horse-batched':'rider-tier-'+movingKnight.strength);
     const walk=walkingAnimations.get(key);
     if(!walk)continue;
     const points=knightPath.flatMap((nodeId,index)=>{
      const node=world.nodes[nodeId];if(!node)return [];
      const next=world.nodes[knightPath[index+1]??''];
      // Sample the same relief as the terrain mesh along each road segment.
      const tiles=[...new Set([...node.adjacentTileIds,...(next?.adjacentTileIds??[])])];
      return Array.from({length:next?8:1},(_,step)=>{
       const t=step/8,x=node.x+((next?.x??node.x)-node.x)*t,y=node.y+((next?.y??node.y)-node.y)*t;
       const z=terrainSurfaceHeight(world,x,y,tiles);
       const frame=cavalryPlacement(x,y,z,true);
       return projectPlacement(world,role==='mount'?frame.horse:frame.rider);
      });
     });
     const end=world.nodes[finalKnight.nodeId]!;
     const endZ=terrainSurfaceHeight(world,end.x,end.y,end.adjacentTileIds);
     const settled=cavalryPlacement(end.x,end.y,endZ,finalKnight.active,(x,y)=>terrainSurfaceHeight(world,x,y,end.adjacentTileIds));
     const settlePosition=projectPlacement(world,role==='mount'?settled.horse:settled.rider);
     const idle=role==='rider'&&!finalKnight.active?dismountedAnimations.get(key):animations.get(key);
     motionPaths.push({id:movingKnight.id+(role==='mount'?':mount':''),points,settlePosition,
      travelAnimation:walk,idleAnimation:idle,yawOffset:-90,duration:1.25});
    }
   }
   reply(200,{...nativeResponse(input.id,map),motionPaths,...(terrain.length?{revealedTerrain:terrain}:{}),events:result.state.events.slice(state.events.length)});return;
  }
  reply(404,{error:'Unknown route'});
 }catch{reply(400,{error:'Invalid request'});}
});
server.listen(Number(process.env.HEX_UNREAL_PORT??47933),'127.0.0.1',()=>console.log('HexLand Unreal bridge',server.address()));
