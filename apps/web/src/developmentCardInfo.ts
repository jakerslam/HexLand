import {CITY_IMPROVEMENT_NAMES,TRACK_COMMODITY,type DevelopmentTrack} from '@hexlands/content';
import {improvementCost,commandRejectionReason,type GameState} from '@hexlands/engine';

export function developmentCardInfo(game:GameState,playerId:string,track:DevelopmentTrack){
 const ck=game.citiesKnights!,level=ck.improvements[playerId]![track],cost=improvementCost(track,level);
 const cityCommands=Object.values(game.structures).filter(s=>s.ownerId===playerId&&s.level===2)
  .map(s=>({type:'improveCity' as const,playerId,track,nodeId:s.nodeId}));
 const options=cityCommands.map(command=>({command,reason:commandRejectionReason(game,command)}));
 const available=options.filter(o=>!o.reason);
 return {level,cost,options,available,currentName:level?CITY_IMPROVEMENT_NAMES[track][level-1]:undefined,
  nextName:cost?CITY_IMPROVEMENT_NAMES[track][level]:undefined,
  commodity:TRACK_COMMODITY[track],owned:ck.commodities[playerId]![TRACK_COMMODITY[track]]};
}

export function developmentCardPresentation(info:ReturnType<typeof developmentCardInfo>,showInventory:boolean){
 const restriction=!info.cost?'Complete':!info.options.length?'City required':showInventory&&info.owned<info.cost.amount?'Insufficient '+info.commodity:
  showInventory&&!info.available.length?info.options[0]?.reason:undefined;
 const status=info.cost?`Level ${info.level} to ${info.level+1}, ${info.cost.amount} ${info.commodity}${showInventory&&restriction?' · '+restriction:''}`:'Maximum level';
 return {restriction,status,unaffordable:showInventory&&!!restriction};
}
