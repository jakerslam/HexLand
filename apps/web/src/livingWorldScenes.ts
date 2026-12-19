import {createGame,wagonDestinations} from '@hexlands/engine';
import {generateElevation,type TerrainId,type LightingScene,type WeatherMode} from '@hexlands/world';
import {createOceanScene} from './OceanLab';
import {createFlagshipScene} from './flagshipScene';
import {setPreviewTerrain} from './galleryWorld';

type GoldenDefinition={name:string;terrain?:TerrainId;layout:'woodland'|'pasture'|'fields'|'mountain'|'clay'|'coast'|'rocky'|'harbor'|'river'|'city'|'mixed'|'transport';lighting:LightingScene;weather:WeatherMode};
const scene=(name:string,layout:GoldenDefinition['layout'],lighting:LightingScene='midday',weather:WeatherMode='clear'):GoldenDefinition=>({name,layout,lighting,weather});
/** Fixed production-renderer fixtures for repeatable artistic review. */
export const GOLDEN_SCENES:readonly GoldenDefinition[]=[
 scene('Quiet woodland clearing','woodland'),scene('Dense mature forest','woodland','morning'),
 scene('Rolling pasture','pasture'),scene('Wheat village','fields'),
 scene('Mountain mining settlement','mountain'),scene('Clay-producing region','clay'),
 scene('Sandy coastline','coast'),scene('Rocky coastline','rocky'),
 scene('Developed harbor','harbor'),scene('River valley','river'),
 scene('Prosperous medieval city','city'),scene('Rainy village','mixed','rainfall','rainfall'),
 scene('Storm approaching an island','coast','storm','rainstorm'),
 scene('Golden-hour countryside','mixed','golden'),
 scene('Moonlit harbor','harbor','night'),scene('Nighttime city','city','night'),
 scene('Developed mixed board','mixed'),scene('Large transportation board','transport')
];

export function createGoldenScene(definition:GoldenDefinition,seed=42851){
 const {layout,name}=definition;
 let game=layout==='river'?createGame({seed,ruleset:'tradersBarbarians',tradersScenario:'rivers'}):
  layout==='transport'?createGame({seed,ruleset:'tradersBarbarians',tradersScenario:'merchantTrains'}):
  layout==='city'||layout==='mixed'||layout==='fields'?createFlagshipScene(seed):
  ['woodland','pasture','mountain','clay'].includes(layout)?createGame({seed,preview:true}):
  createOceanScene(layout==='harbor'?'Harbor':layout==='rocky'?'Rocky coastline':layout==='woodland'?'Forested coastline':layout==='mountain'?'Mountain coastline':'Sandy coastline',seed);
 const terrain:Partial<Record<GoldenDefinition['layout'],TerrainId>>={
  woodland:'forest',pasture:'pasture',fields:'farmland',mountain:'mountain',clay:'clay',coast:'pasture',rocky:'clay'
 };
 for(const tile of Object.values(game.world.tiles)){
  const center=Math.abs(tile.q)+Math.abs(tile.r);
  const t=terrain[layout];
  if(t){
   let selected=t;
   if(layout==='woodland'&&name==='Quiet woodland clearing'&&center<2)selected='pasture';
   if(layout==='pasture'&&tile.q<-1)selected='forest';
   if(layout==='fields'&&center>2)selected=tile.q<0?'forest':'pasture';
   if(layout==='mountain'&&tile.q<0)selected='clay';
   setPreviewTerrain(tile,selected);
  }
 }
 if(layout==='transport'){
  // Keep the scenario's train state on a larger, repeatable preview board.
  const large=createGame({seed,radius:4,preview:true});
  game.world=large.world;game.ports=large.ports;
 }
 if(layout==='city'||layout==='mixed')for(const s of Object.values(game.structures))if(layout==='city')s.level=2;
 if(['woodland','pasture','mountain','clay','transport','city','mixed'].includes(layout)){
  const nodes=Object.values(game.world.nodes).filter(n=>n.type==='vertex'&&n.buildable)
   .sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y)||a.id.localeCompare(b.id));
  const selected:(typeof nodes)[number][]=Object.values(game.structures).map(s=>game.world.nodes[s.nodeId]).filter((n):n is NonNullable<typeof n>=>!!n);
  const count=layout==='transport'?14:layout==='city'?9:layout==='mixed'?7:layout==='woodland'?0:4;
  for(const n of nodes){
   if(selected.length>=count)break;
   if(selected.some(p=>Math.hypot(p.x-n.x,p.y-n.y)<1.2))continue;
   selected.push(n);game.structures[n.id]={id:'golden:'+n.id,nodeId:n.id,ownerId:game.players[0]!.id,level:layout==='mountain'||layout==='city'?2:1};
  }
  // Connect neighboring settlements along actual graph edges.
  const edges=Object.values(game.world.connections).filter(e=>e.buildable&&e.kind==='perimeter');
  for(let i=1;i<selected.length;i++){
   const start=selected[i-1]!.id,goal=selected[i]!.id,previous=new Map<string,{node:string;edge:string}>(),queue=[start],seen=new Set([start]);
   for(let j=0;j<queue.length&&!seen.has(goal);j++){
    const id=queue[j]!;
    for(const edge of edges){
     const next=edge.fromNodeId===id?edge.toNodeId:edge.toNodeId===id?edge.fromNodeId:undefined;
     if(!next||seen.has(next))continue;
     seen.add(next);previous.set(next,{node:id,edge:edge.id});queue.push(next);
    }
   }
   for(let id=goal;id!==start;){const step=previous.get(id);if(!step)break;
    game.roads[step.edge]={id:'golden:'+step.edge,connectionId:step.edge,ownerId:game.players[0]!.id};id=step.node;
   }
  }
 }
 if(game.merchantTrains){
  for(let i=0;i<16;i++){
   const options=wagonDestinations(game.world,game.merchantTrains);
   const wagon=options[i%Math.max(1,options.length)];if(!wagon)break;
   game.merchantTrains.wagons[wagon.edgeId]=wagon;
  }
 }
 game.world.elevation=generateElevation(game.world);game.phase='playing';game.robberTileId='golden:none';
 return game;
}
