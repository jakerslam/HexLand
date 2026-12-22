import {generateElevation,attachRiverValleys} from '@hexlands/world';
import {useEffect,useLayoutEffect,useMemo,useState} from 'react';
import {createGame,createRiversState,type GameState} from '@hexlands/engine';
import {axialToWorld,type TerrainId} from '@hexlands/world';
import {LazyWorldView as WorldView} from './LazyPresentation';
import {setPreviewTerrain} from './galleryWorld';
import {resumeMenuAudio,silenceMenuLoading} from './audio';
import {stopGameAmbienceForMenu} from './environmentAudio';

const TERRAIN_COLORS:Record<TerrainId,string>={forest:'#477b46',farmland:'#d6ae49',mountain:'#86929b',clay:'#b57350',pasture:'#83a65c',lake:'#438da9',desert:'#d9bd80'};

/** A composed, non-playable coastal vignette using the production world assets. */
export function createMenuCoast(site:'valley'|'harbor'|'woodland'='valley'){
 const game=createGame({seed:42851,radius:4,preview:true,players:[{name:'Blue',controller:'human',color:'#427cc2'},{name:'Red',controller:'ai',color:'#b85d48'}]});
 const world=game.world;
 for(const [id,tile] of Object.entries(world.tiles)){
  const {x,y}=axialToWorld(tile.q,tile.r);
  // An irregular island, with open water to the south and east.
  const edge=((x+.7)/5.1)**2+((y-.5)/4.9)**2;
  if(edge>1+Math.sin(tile.q*2.1+tile.r*1.7)*.13){delete world.tiles[id];continue;}
  const terrain:TerrainId=y>2.4?(x<.5?'mountain':'forest')
   :x< -2.4?(y>-.8?'forest':'pasture')
   :y< -2.2?(x<.1?'farmland':'pasture')
   :x>2.5?(y>0?'forest':'clay')
   :x<-.8&&y>0?'forest':y<.1?'farmland':'pasture';
  setPreviewTerrain(tile,terrain);
 }
 for(const [id,node] of Object.entries(world.nodes)){
  node.adjacentTileIds=node.adjacentTileIds.filter(tile=>!!world.tiles[tile]);
  if(!node.adjacentTileIds.length)delete world.nodes[id];
 }
 for(const [id,edge] of Object.entries(world.connections)){
  edge.adjacentTileIds=edge.adjacentTileIds.filter(tile=>!!world.tiles[tile]);
  if(!edge.adjacentTileIds.length||!world.nodes[edge.fromNodeId]||!world.nodes[edge.toNodeId])delete world.connections[id];
 }
 const vertices=Object.values(world.nodes).filter(n=>n.type==='vertex');
 const nearest=(x:number,y:number)=>[...vertices].sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]!;
 const sites={valley:[[.2,-.4],[1.8,-.5],[.6,-2.2],[2.8,1.2]],harbor:[[2.8,-2],[1.5,-2.5],[3,-.5],[.6,-2.2]],woodland:[[-2,1],[-3,0],[-1.5,2],[-1,-.4]]};
 const anchors=sites[site].map(([x,y])=>nearest(x!,y!));
 for(const [i,n] of anchors.entries())game.structures[n.id]={id:'menu:'+n.id,nodeId:n.id,ownerId:'p1',level:i===0?2:1};
 // Connect nearby village nodes along the canonical perimeter graph.
 const edges=Object.values(world.connections).filter(e=>e.kind==='perimeter');
 const connected=new Set([anchors[0]!.id]);
 for(const destination of anchors.slice(1)){
  const queue=[...connected].map(id=>({id,path:[] as string[]})),seen=new Set(connected);
  let path:string[]=[];
  while(queue.length){const item=queue.shift()!;if(item.id===destination.id){path=item.path;break;}
   for(const e of edges){const next=e.fromNodeId===item.id?e.toNodeId:e.toNodeId===item.id?e.fromNodeId:null;if(next&&!seen.has(next)){seen.add(next);queue.push({id:next,path:[...item.path,e.id]});}}
  }
  for(const id of path){const e=world.connections[id]!;game.roads[id]={id:'menu:'+id,connectionId:id,ownerId:'p1'};connected.add(e.fromNodeId);connected.add(e.toNodeId);}
 }
 const coast=edges.filter(e=>e.adjacentTileIds.length===1).sort((a,b)=>{
  const mid=(e:typeof a)=>{const p=world.nodes[e.fromNodeId]!,q=world.nodes[e.toNodeId]!;return Math.hypot((p.x+q.x)/2-3,(p.y+q.y)/2+2);};return mid(a)-mid(b);
 });
 const docks=[coast[0],coast.filter(edge=>edge!==coast[0]).sort((a,b)=>{
  const distance=(edge:typeof a)=>{const p=world.nodes[edge.fromNodeId]!,q=world.nodes[edge.toNodeId]!;return Math.hypot((p.x+q.x)/2-4,(p.y+q.y)/2-.5);};
  return distance(a)-distance(b);
 })[0]].filter((edge):edge is NonNullable<typeof edge>=>!!edge);
 game.ports=docks.map((edge,index)=>({id:'menu-port-'+index,connectionId:edge.id,ratio:3}));
 for(const edge of docks){const n=world.nodes[edge.fromNodeId]!;game.structures[n.id]={id:'menu:'+n.id,nodeId:n.id,ownerId:'p1',level:1};}
 const riverTiles=Object.values(world.tiles);
 const riverCourse=[[-1,3],[-1.2,1.5],[-1.8,0],[-2.2,-1.5],[-2.8,-3.5],[-3,-4.5]]
  .map(([x,y])=>riverTiles.reduce((best,t)=>{
   const p=axialToWorld(t.q,t.r),q=axialToWorld(best.q,best.r);
   return Math.hypot(p.x-x!,p.y-y!)<Math.hypot(q.x-x!,q.y-y!)?t:best;
  }).id).filter((id,index,ids)=>index===0||id!==ids[index-1]);
 if(riverCourse.length>1){game.rivers={...createRiversState(world,['p1','p2']),courses:[riverCourse]};attachRiverValleys(world,game.rivers.courses);}
 game.phase='playing';game.robberTileId='menu:none';game.world.elevation=generateElevation(game.world);return game;
}

export function MenuShowcase({staticScene}:{staticScene:boolean}){
 return <MenuShowcaseScene key={String(staticScene)} staticScene={staticScene}/>;
}

function MenuShowcaseScene({staticScene}:{staticScene:boolean}){
 const game=useMemo(createMenuCoast,[]);
 const [ready,setReady]=useState(false),[fallback,setFallback]=useState(false);
 useLayoutEffect(()=>{
  if(ready){resumeMenuAudio();return;}
  stopGameAmbienceForMenu();
  return silenceMenuLoading();
 },[ready]);
 useEffect(()=>{
  if(ready||staticScene||fallback)return;
  // Keep the menu usable if WebGL cannot produce a frame.
  const timeout=window.setTimeout(()=>setFallback(true),15000);
  return()=>window.clearTimeout(timeout);
 },[ready,staticScene,fallback]);
 return <><div className="menu-showcase" aria-hidden="true">
  {staticScene||fallback?<img className="menu-still" src="/menu-coast.webp" alt="" onLoad={()=>setReady(true)} onError={()=>setReady(true)}/>:
   <WorldView state={game} mode="inspect" showWindGusts ambientOceanFish onPick={()=>{}} showIndicators={false} showRoadOutlines={false} showRoadPlayerColors={false} showCompass={false} showPortIndicators={false} showPlacementOptions={false}
    onFirstFrame={()=>setReady(true)}
    forestOptions={{cameraTilt:50,cameraRotation:18,backgroundColor:'#487f97',showBoundaries:false,showProductivity:false}}
    oceanOptions={{quality:'medium'}} environmentOptions={{dynamicSun:true,dynamicWind:true,speed:1,minWind:.8,maxWind:1.5,gustStrength:.35,calmProbability:0}}
    cinematicCamera/>}
 </div>{!ready&&<div className="menu-loading-screen">
  <div className="menu-wordmark"><h1>HexLand</h1></div>
  <div className="menu-loading-label" role="status">Loading...</div>
 </div>}</>;
}

export function SavePreview({game}:{game:GameState}){
 const tiles=Object.values(game.world.tiles);
 return <svg className="menu-save-preview" viewBox="-6 -6 12 12" aria-hidden="true">
  {tiles.map(tile=>{const {x,y}=axialToWorld(tile.q,tile.r);return <polygon key={tile.id} points={Array.from({length:6},(_,i)=>`${x+Math.cos(i*Math.PI/3)*.95},${-y+Math.sin(i*Math.PI/3)*.95}`).join(' ')} fill={TERRAIN_COLORS[tile.terrainId]}/>;})}
 </svg>;
}

export function MenuWordmark(){
 return <div className="menu-wordmark"><span className="menu-wordmark-rule" aria-hidden="true"/><h1>HexLand</h1><span className="menu-wordmark-rule" aria-hidden="true"/></div>;
}
