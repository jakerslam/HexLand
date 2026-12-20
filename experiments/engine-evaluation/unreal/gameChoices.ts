import {legalActions,commandRejectionReason,progressOptions,attackCardChoices,currentPlayer,wagonDecisionPlayer,type GameState,type GameCommand} from '../../../packages/engine/src/index';
import {wagonDestinations} from '../../../packages/engine/src/merchantTrains';
import {classicChoices} from './classicChoices';
import {pairedRoadChoices} from './pairedChoices';

/** Project engine-validated decisions into native menu entries. */
export function gameChoices(state:GameState,playerId:string){
 const base=classicChoices(state,playerId);
 const ballot=state.merchantTrains?.ballot,voter=wagonDecisionPlayer(state);
 if(ballot){
  if(voter?.id!==playerId)return [];
  const commands:GameCommand[]=[];
  if(ballot.chooserId||ballot.allocating){
   for(const {edgeId} of wagonDestinations(state.world,state.merchantTrains!))
    commands.push(ballot.chooserId?{type:'placeWagon',playerId,edgeId}:{type:'assignWagonVote',playerId,edgeId});
  }else if(voter){
   for(let wheat=0;wheat<=voter.resources.wheat;wheat++)
    for(let wool=0;wool<=voter.resources.wool;wool++)
     commands.push({type:'voteWagon',playerId,wheat,wool});
  }
  return commands.filter(c=>!commandRejectionReason(state,c)).map(command=>({command,
   label:command.type==='voteWagon'?`Bid ${command.wheat} wheat, ${command.wool} wool`:
    command.type==='placeWagon'||command.type==='assignWagonVote'?`${command.type==='placeWagon'?'Place wagon':'Assign votes'} · ${command.edgeId}`:''}));
 }
 const candidates:GameCommand[]=legalActions(state,playerId).filter(c=>
  !['buildSettlement','buildRoad','buildShip','upgrade','rollDice','endTurn'].includes(c.type));
 if(state.barbarianAttack&&state.turnStep==='attackCard'&&currentPlayer(state).id===playerId)
  candidates.push(...attackCardChoices(state.world,state.barbarianAttack,playerId)
   .map(c=>({type:'playAttackCard' as const,playerId,...c})));
 // The engine omits these two cards from its broad action enumeration.
 for(const card of state.citiesKnights?.hands[playerId]??[])
  if(card.type==='espionage'||card.type==='guildDues')candidates.push(...progressOptions(state,playerId,card));
 if(state.turnStep==='moveRobber'&&state.expansion){
  for(const tile of Object.values(state.world.tiles)){
   candidates.push({type:'movePirate',playerId,tileId:tile.id});
   for(const p of state.players)if(p.id!==playerId)
    candidates.push({type:'movePirate',playerId,tileId:tile.id,stealFromPlayerId:p.id});
  }
 }
 const seen=new Set(base.map(c=>JSON.stringify(c.command)));
 for(const command of candidates){
  const key=JSON.stringify(command);
  if(seen.has(key)||(command.type!=='playAttackCard'&&commandRejectionReason(state,command)))continue;
  seen.add(key);
  const {type,playerId:_,...details}=command;
  const card=type==='playProgress'?state.citiesKnights?.hands[playerId]?.find(c=>c.id===command.cardId):undefined;
  const label=card?'Play '+card.type:type.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
  const suffix=Object.entries(details).map(([k,v])=>`${k}: ${typeof v==='object'?JSON.stringify(v):v}`).join(' · ');
  base.push({command,label:label+(suffix?' · '+suffix:'')});
 }
 return [...base,...pairedRoadChoices(state,base)];
}
