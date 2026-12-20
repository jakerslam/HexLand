import {legalActions,currentPlayer,commandRejectionReason,type GameState,type GameCommand} from '../../../packages/engine/src/index';
import {GOODS_IDS} from '../../../packages/engine/src/index';
import {RESOURCE_IDS} from '../../../packages/content/src/index';

export function classicChoices(state:GameState,playerId="p1"){
 const player=state.players.find(p=>p.id===playerId)!;
 const candidates:GameCommand[]=[];
 if(state.pendingDiscards[playerId]&&state.citiesKnights){
  for(let offset=0;offset<GOODS_IDS.length;offset++){
   let remaining=state.pendingDiscards[playerId]!;
   const goods:Partial<Record<typeof GOODS_IDS[number],number>>={};
   for(let i=0;i<GOODS_IDS.length;i++){
    const good=GOODS_IDS[(i+offset)%GOODS_IDS.length]!;
    const n=Math.min(remaining,(good==='paper'||good==='cloth'||good==='coin'?state.citiesKnights!.commodities[playerId]![good]:player.resources[good]));if(n)goods[good]=n;remaining-=n;
   }
   candidates.push({type:'discardGoods',playerId,goods});
  }
 }else if(state.pendingDiscards[playerId]){
  for(let offset=0;offset<RESOURCE_IDS.length;offset++){
   let remaining=state.pendingDiscards[playerId]!;
   const resources:Partial<Record<typeof RESOURCE_IDS[number],number>>={};
   for(let i=0;i<RESOURCE_IDS.length;i++){
    const r=RESOURCE_IDS[(i+offset)%RESOURCE_IDS.length]!;
    const n=Math.min(remaining,player.resources[r]);if(n)resources[r]=n;remaining-=n;
   }
   candidates.push({type:'discardResources',playerId,resources});
  }
 }else if(currentPlayer(state).id===playerId){
  if(state.turnStep==='moveRobber')for(const tile of Object.values(state.world.tiles)){
   candidates.push({type:'moveRobber',playerId,tileId:tile.id});
   for(const p of state.players)if(p.id!==playerId)candidates.push({type:'moveRobber',playerId,tileId:tile.id,stealFromPlayerId:p.id});
  }
  candidates.push(...legalActions(state,playerId).filter(c=>c.type==='bankTrade'||c.type==='buyDevelopmentCard'));
  for(const card of player.developmentCards){
   const base={type:'playDevelopmentCard' as const,playerId,cardId:card.id};
   if(card.type==='monopoly')for(const resource of RESOURCE_IDS)candidates.push({...base,resource});
   else if(card.type==='yearOfPlenty')for(const a of RESOURCE_IDS)for(const b of RESOURCE_IDS)candidates.push({...base,resources:[a,b]});
   else if(card.type==='roadBuilding')for(const edge of Object.keys(state.world.connections))candidates.push({...base,roadConnectionIds:[edge]});
   else candidates.push(base);
  }
 }
 const seen=new Set<string>();
 return candidates.filter(c=>{const key=JSON.stringify(c);if(seen.has(key)||commandRejectionReason(state,c))return false;seen.add(key);return true;})
  .map(command=>({command,label:command.type==='bankTrade'?`Trade ${command.give} for ${command.receive}`:
   command.type==='moveRobber'?`Move robber to ${command.tileId}${command.stealFromPlayerId?' · steal from '+command.stealFromPlayerId:''}`:
   command.type==='discardGoods'?`Discard ${Object.entries(command.goods).map(([r,n])=>`${n} ${r}`).join(', ')}`:
   command.type==='discardResources'?`Discard ${Object.entries(command.resources).map(([r,n])=>`${n} ${r}`).join(', ')}`:
   command.type==='playDevelopmentCard'?`Play ${player.developmentCards.find(c=>c.id===command.cardId)?.type??'card'}${command.resource?' · '+command.resource:command.resources?' · '+command.resources.join(', '):command.roadConnectionIds?' · '+command.roadConnectionIds.join(', '):''}`:
   'Buy development card'}));
}
