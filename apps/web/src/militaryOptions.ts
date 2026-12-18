import {commandRejectionReason,type GameCommand,type GameState} from '@hexlands/engine';
import type {ResourceId} from '@hexlands/world';

export type MilitaryBuildKind='wall'|'knight';
type MilitaryCommand=Extract<GameCommand,{type:'buildWall'|'recruitKnight'|'activateKnight'|'promoteKnight'}>;

export function militaryCost(command:MilitaryCommand):Partial<Record<ResourceId,number>>{
 if(command.type==='buildWall')return {brick:2};
 if(command.type==='activateKnight')return {wheat:1};
 return {ore:1,wool:1};
}

/** Include unaffordable actions when their location and other prerequisites are valid. */
export function militaryOptions(game:GameState,playerId:string,kind:MilitaryBuildKind){
 const ck=game.citiesKnights;if(!ck)return [];
 const commands:MilitaryCommand[]=kind==='wall'
  ?Object.values(game.structures).filter(s=>s.ownerId===playerId&&s.level===2)
   .map(s=>({type:'buildWall',playerId,nodeId:s.nodeId}))
  :[
   ...Object.values(game.world.nodes).filter(n=>n.buildable).map(n=>({type:'recruitKnight' as const,playerId,nodeId:n.id})),
   ...Object.values(ck.knights).filter(k=>k.ownerId===playerId).flatMap(k=>[
    {type:'promoteKnight' as const,playerId,knightId:k.id},
    ...(!k.active?[{type:'activateKnight' as const,playerId,knightId:k.id}]:[])
   ])
  ];
 const affordabilityReasons=new Set(['You need one ore and one wool.','You need two brick.','An inactive knight and one wheat are required.']);
 return commands.map(command=>({command,reason:commandRejectionReason(game,command),cost:militaryCost(command)}))
  .filter(option=>!option.reason||affordabilityReasons.has(option.reason));
}
