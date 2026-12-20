import {constructionSiteReason,type GameCommand,type GameState} from '../../../packages/engine/src/index';

type Choice={command:GameCommand;label:string};
/** Expand legal single-road card choices into sequentially legal pairs.
 * The second road may connect to the first, even if it was initially illegal. */
export function pairedRoadChoices(state:GameState,singles:Choice[]):Choice[]{
 const out:Choice[]=[];
 for(const {command} of singles){
  const dev=command.type==='playDevelopmentCard'&&state.players.find(p=>p.id===command.playerId)
   ?.developmentCards.find(c=>c.id===command.cardId)?.type==='roadBuilding';
  const progress=command.type==='playProgress'&&state.citiesKnights?.hands[command.playerId]
   ?.find(c=>c.id===command.cardId)?.type==='roadBuilding';
  if(!dev&&!progress)continue;
  const first=command.type==='playDevelopmentCard'?command.roadConnectionIds?.[0]:
   command.type==='playProgress'?command.choices.connectionIds?.[0]:undefined;
  if(!first||!state.world.connections[first])continue;
  const projected={...state,roads:{...state.roads,[first]:{id:'preview:'+first,connectionId:first,ownerId:command.playerId}}};
  for(const second of Object.keys(state.world.connections)){
   if(second===first||constructionSiteReason(projected,{type:'buildRoad',playerId:command.playerId,connectionId:second}))continue;
   const paired=command.type==='playDevelopmentCard'?{...command,roadConnectionIds:[first,second]}:
    command.type==='playProgress'?{...command,choices:{...command.choices,connectionIds:[first,second]}}:undefined;
   if(paired)out.push({command:paired,label:'Road Building · '+first+' → '+second});
  }
 }
 return out;
}

/** Secondary map location for a multi-location card. */
export function secondaryChoice(command:GameCommand){
 if(command.type==='playDevelopmentCard'&&command.roadConnectionIds?.length===2)
  return {connectionId:command.roadConnectionIds[1]!};
 if(command.type==='playProgress'){
  const c=command.choices;
  if(c.connectionIds?.length===2)return {connectionId:c.connectionIds[1]!};
  if(c.tileIds?.length===2)return {tileId:c.tileIds[1]!};
 }
 return undefined;
}
