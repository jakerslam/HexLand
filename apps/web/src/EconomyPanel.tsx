import {expectedProductionPerRound,type GameEvent,type GameState,type Player} from '@hexlands/engine';
import {RESOURCE_IDS,RESOURCE_INFO} from '@hexlands/content';
import type {ResourceId} from '@hexlands/world';
import {ResourceIcon} from './ResourceIcon';

type Delta={resource:ResourceId;amount:number};
function eventLabel(game:GameState,event:GameEvent,player:Player):{label:string;deltas:Delta[]} {
 const raw=(event.resources??{}) as Partial<Record<ResourceId,number>>;
 let deltas=RESOURCE_IDS.map(resource=>({resource,amount:raw[resource]??0})).filter(item=>item.amount!==0);
 switch(event.type){
  case 'ResourcesProduced': return {label:'Production · settlement',deltas};
  case 'StartingResourcesGranted': return {label:'Opening grant',deltas};
  case 'RoadConstructed': return {label:'Built road',deltas};
  case 'SettlementConstructed': return {label:'Founded village',deltas};
  case 'SettlementUpgraded': return {label:'Upgraded to city',deltas};
  case 'BankTradeCompleted': return {label:'Bank trade',deltas};
  case 'ResourcesExchanged': {
   const other=(event.otherResources??{}) as Partial<Record<ResourceId,number>>;
   if(event.playerId===player.id)return {label:`Trade with ${game.players.find(p=>p.id===event.otherPlayerId)?.name??'player'}`,deltas:RESOURCE_IDS.map(resource=>({resource,amount:(other[resource]??0)-(raw[resource]??0)})).filter(item=>item.amount!==0)};
   return {label:`Trade with ${game.players.find(p=>p.id===event.playerId)?.name??'player'}`,deltas:RESOURCE_IDS.map(resource=>({resource,amount:(raw[resource]??0)-(other[resource]??0)})).filter(item=>item.amount!==0)};
  }
  default:return {label:'Resource change',deltas};
 }
}

export function EconomyPanel({game,player,spectator}:{game:GameState;player:Player;spectator:boolean}){
 const totals:Partial<Record<ResourceId,number>>={};
 const structures=Object.values(game.structures).filter(structure=>structure.ownerId===player.id);
 for(const structure of structures)for(const [resource,amount]of Object.entries(expectedProductionPerRound(game,structure.nodeId,structure.level)))totals[resource as ResourceId]=(totals[resource as ResourceId]??0)+amount;
 const roundEndIndex=game.startingPlayerIndex===0?game.players.length-1:game.startingPlayerIndex-1;
 const nextCycle=`After ${game.players[roundEndIndex]?.name??'the last player'} ends round ${game.round}`;
 const history=game.events.filter(event=>event.playerId===player.id||event.otherPlayerId===player.id).filter(event=>['ResourcesProduced','StartingResourcesGranted','RoadConstructed','SettlementConstructed','SettlementUpgraded','BankTradeCompleted','ResourcesExchanged'].includes(event.type)).slice(-8).reverse();
 return <aside className="economy-panel"><details><summary><b>{spectator?`${player.name} economy`:'Your economy'}</b><span>Expected production · {nextCycle}</span></summary><div className="economy-content"><div className="production-summary"><b>Per production cycle</b><div>{RESOURCE_IDS.map(resource=><span key={resource} title={RESOURCE_INFO[resource].label}><ResourceIcon resource={resource} size={17}/>{(totals[resource]??0).toFixed(1)}</span>)}</div></div><b className="owned-sites-title">Owned sites · expected output</b><div className="owned-sites">{structures.length?structures.map(structure=>{const node=game.world.nodes[structure.nodeId],output=expectedProductionPerRound(game,structure.nodeId,structure.level);return <div key={structure.id}><b>{structure.level===2?'City':'Village'} · {node.type==='center'?'hex center':'hex corner'}</b><span className="owned-site-rates">{RESOURCE_IDS.filter(resource=>(output[resource]??0)>0).map(resource=><span key={resource}><ResourceIcon resource={resource} size={15}/>{(output[resource]??0).toFixed(1)}</span>)}</span></div>}):<p>No villages or cities yet.</p>}</div><div className="economy-history"><b>Resource transactions</b>{history.length?history.map(event=>{const entry=eventLabel(game,event,player);return <p key={event.sequence}><b>{entry.label}</b><span className="transaction-deltas">{entry.deltas.map(({resource,amount})=><span className={amount>0?'gain':'deduction'} key={resource}><ResourceIcon resource={resource} size={15}/>{amount>0?'+':''}{amount}</span>)}</span></p>}):<p>No resource changes recorded yet.</p>}</div><small>Production credits accrue independently at each settlement until a resource is awarded. Next cycle: {nextCycle}.</small></div></details></aside>;
}
