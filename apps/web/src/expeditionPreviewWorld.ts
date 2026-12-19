import {useMemo} from 'react';
import {createGame,explorationView,type ExpeditionState,type GameState} from '@hexlands/engine';
import {createWorldFromTiles,applyGeographicalLayers,type HexTile} from '@hexlands/world';
import type {ExpeditionProfile} from './gameSaves';
const players=['p1','p2','p3','p4'];
/** A read-only adapter for the existing world renderer. Its terrain is built
 * exclusively from the player projection, including featureless unknowns. */
export function usePreviewWorld(state:ExpeditionState,viewerId:string,profiles?:ExpeditionProfile[]){
 const view=explorationView(state,viewerId);
 const key=JSON.stringify(view.board.known);
 const world=useMemo(()=>{
  const unknown:HexTile[]=view.board.unknownTileIds.map(id=>{
   const [q,r]=id.split(',').map(Number);return {id,q:q!,r:r!,terrainId:'lake',deposits:[]};
  });
  const world=createWorldFromTiles(state.geographySeed??0,[...Object.values(view.board.known),...unknown]);
  return state.geographyConfig?applyGeographicalLayers(world,state.geographyConfig):world;
 // The board's known tile set changes only on discovery.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[key,state.geographyConfig,state.geographySeed]);
 const neutralIds=view.setup?.neutralPlayerIds??[];
 const base=useMemo(()=>{
  const palette=['#376db6','#b54e43','#8b5bb2','#d08d39'];
  const active=players.slice(0,view.players.length).map((name,i)=>({name:profiles?.[i]?.name??name,color:profiles?.[i]?.color??palette[i],controller:'human' as const}));
  const colors=palette.filter(c=>!active.some(p=>p.color===c));
  return createGame({seed:1,preview:true,players:[...active,...neutralIds.map((_,i)=>({name:'Neutral '+(i+1),color:colors[i],controller:'human' as const}))]});
 },[view.players.length,neutralIds.length,profiles]);
 const renderOwner=(id:string)=>neutralIds.includes(id)?'p'+(view.players.length+neutralIds.indexOf(id)+1):id;
 const renderState:GameState={...base,world,phase:'playing',turnStep:'actions',activePlayerIndex:view.players.indexOf(view.activePlayerId),
  robberTileId:'',ports:[],structures:Object.fromEntries([
   ...Object.values(view.settlements).map(s=>[s.nodeId,{id:s.nodeId,nodeId:s.nodeId,ownerId:renderOwner(s.ownerId),level:1 as const}]),
   ...Object.values(view.harbors).map(s=>[s.nodeId,{id:s.id,nodeId:s.nodeId,ownerId:renderOwner(s.ownerId),level:2 as const}])
  ]),roads:Object.fromEntries(Object.entries(view.roads).map(([id,ownerId])=>[id,{id,connectionId:id,ownerId:renderOwner(ownerId)}])),
  expansion:{id:'seafarers-world-v1',ships:{},
   pirateTileId:view.pirateTileId??'',awardedIslands:{},fogTiles:Object.fromEntries(view.board.unknownTileIds.map(id=>[id,world.tiles[id]!]))}
 };
 const harborRotations:Record<string,number>={};
 for(const harbor of Object.values(view.harbors)){
  const node=world.nodes[harbor.nodeId];if(!node)continue;
  const sea=node.adjacentTileIds.map(id=>view.board.known[id]).filter(t=>t?.terrainId==='lake');
  if(!sea.length)continue;
  const dx=sea.reduce((n,t)=>n+1.5*t!.q-node.x,0);
  const dy=sea.reduce((n,t)=>n+Math.sqrt(3)*(t!.r+t!.q/2)-node.y,0);
  harborRotations[harbor.nodeId]=Math.atan2(dy,dx)+Math.PI/2;
 }
 return {view,renderState,harborRotations};
}

