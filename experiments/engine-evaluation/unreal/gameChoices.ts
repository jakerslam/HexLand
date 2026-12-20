import {legalActions,commandRejectionReason,type GameState,type GameCommand} from '../../../packages/engine/src/index';
import {classicChoices} from './classicChoices';

/** Project engine-validated decisions into native menu entries. */
export function gameChoices(state:GameState,playerId:string){
 const base=classicChoices(state,playerId);
 const candidates:GameCommand[]=legalActions(state,playerId).filter(c=>
  !['buildSettlement','buildRoad','buildShip','upgrade','rollDice','endTurn'].includes(c.type));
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
  if(seen.has(key)||commandRejectionReason(state,command))continue;
  seen.add(key);
  const {type,playerId:_,...details}=command;
  const suffix=Object.entries(details).map(([k,v])=>`${k}: ${typeof v==='object'?JSON.stringify(v):v}`).join(' · ');
  base.push({command,label:type.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase())+(suffix?' · '+suffix:'')});
 }
 return base;
}
