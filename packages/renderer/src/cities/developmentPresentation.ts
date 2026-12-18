import {DEVELOPMENT_TRACKS,type DevelopmentTrack} from '@hexlands/content';
import type {GameState} from '@hexlands/engine';

export type DevelopmentDisplay={ownerId:string;nodeId:string;track:DevelopmentTrack;level:number;slot:number};

/**
 * Each player's tracks are represented once, beside a stable owned city.
 * These displays are decorative and never create structures or change rules.
 */
export function developmentDisplays(state:GameState):DevelopmentDisplay[]{
 const ck=state.citiesKnights;
 if(!ck)return [];
 return state.players.flatMap(player=>{
  const city=Object.values(state.structures)
   .filter(s=>s.ownerId===player.id&&s.level===2)
   .sort((a,b)=>a.nodeId.localeCompare(b.nodeId))[0];
  if(!city)return [];
  return DEVELOPMENT_TRACKS.flatMap((track,slot)=>{
   const level=ck.improvements[player.id]?.[track]??0;
   return level>0?[{ownerId:player.id,nodeId:city.nodeId,track,level,slot}]:[];
  });
 });
}
