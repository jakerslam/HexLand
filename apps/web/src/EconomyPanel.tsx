import {expectedProductionPerRound,type GameEvent,type GameState,type Player} from '@hexlands/engine';
import {RESOURCE_IDS,RESOURCE_INFO} from '@hexlands/content';
import type {ResourceId} from '@hexlands/world';
import {ResourceIcon} from './ResourceIcon';

type Delta={resource:ResourceId;amount:number};
const transactions=new Set<GameEvent['type']>(['ResourcesProduced','StartingResourcesGranted','RoadConstructed','SettlementConstructed','SettlementUpgraded','BankTradeCompleted','ResourcesDiscarded','ResourceStolen','DevelopmentCardPlayed']);
function eventLabel(event:GameEvent,player:Player):{label:string;deltas:Delta[]} {
 const raw=(event.resources??{}) as Partial<Record<ResourceId,number>>;
 const deltas=RESOURCE_IDS.map(resource=>({resource,amount:raw[resource]??0})).filter(item=>item.amount!==0);
 switch(event.type){
  case 'ResourcesProduced':return{label:'Production · dice roll',deltas};
  case 'StartingResourcesGranted':return{label:'Opening grant',deltas};
  case 'RoadConstructed':return{label:'Built road',deltas:deltas.map(item=>({...item,amount:-Math.abs(item.amount)}))};
  case 'SettlementConstructed':return{label:'Built settlement',deltas:deltas.map(item=>({...item,amount:-Math.abs(item.amount)}))};
  case 'SettlementUpgraded':return{label:'Upgraded to city',deltas:deltas.map(item=>({...item,amount:-Math.abs(item.amount)}))};
  case 'BankTradeCompleted':return{label:'Bank trade',deltas};
  case 'ResourcesDiscarded':return{label:'Discarded for robber',deltas:deltas.map(item=>({...item,amount:-Math.abs(item.amount)}))};
  case 'ResourceStolen':return{label:event.cardType==='monopoly'?(player.id===event.playerId?'Monopoly collected':'Lost to Monopoly'):(player.id===event.playerId?'Robber steal':'Lost to robber'),deltas:deltas.map(item=>({...item,amount:player.id===event.playerId?Math.abs(item.amount):-Math.abs(item.amount)}))};
  case 'DevelopmentCardPlayed':return{label:event.cardType==='yearOfPlenty'?'Year of Plenty':event.cardType==='monopoly'?'Monopoly':'Development card',deltas};
  default:return{label:'Resource change',deltas};
 }
}

export function EconomyPanel({game,player,spectator}:{game:GameState;player:Player;spectator:boolean}){
 const totals:Partial<Record<ResourceId,number>>={};
 const structures=Object.values(game.structures).filter(structure=>structure.ownerId===player.id);
 for(const structure of structures)for(const [resource,amount]of Object.entries(expectedProductionPerRound(game,structure.nodeId,structure.level)))totals[resource as ResourceId]=(totals[resource as ResourceId]??0)+amount;
 const history=game.events.filter(event=>transactions.has(event.type)&&(event.playerId===player.id||event.otherPlayerId===player.id)).slice(-10).reverse();
 return <aside className="economy-panel"><details><summary><b>{spectator?`${player.name} economy`:'Your economy'}</b><span>Expected production · each dice roll</span></summary><div className="economy-content"><div className="production-summary"><b>Average per roll</b><div>{RESOURCE_IDS.map(resource=><span key={resource} title={RESOURCE_INFO[resource].label}><ResourceIcon resource={resource} size={17}/>{(totals[resource]??0).toFixed(2)}</span>)}</div></div><b className="owned-sites-title">Owned sites · expected output</b><div className="owned-sites">{structures.length?structures.map(structure=>{const node=game.world.nodes[structure.nodeId],output=expectedProductionPerRound(game,structure.nodeId,structure.level);return <div key={structure.id}><b>{structure.level===2?'City':'Settlement'} · {node.type==='center'?'hex center':'hex corner'}</b><span className="owned-site-rates">{RESOURCE_IDS.filter(resource=>(output[resource]??0)>0).map(resource=><span key={resource}><ResourceIcon resource={resource} size={15}/>{(output[resource]??0).toFixed(2)}</span>)}</span></div>}):<p>No settlements or cities yet.</p>}</div><div className="economy-history"><b>Resource transactions</b>{history.length?history.map(event=>{const entry=eventLabel(event,player);return <p key={event.sequence}><b>{entry.label}</b><span className="transaction-deltas">{entry.deltas.map(({resource,amount})=><span className={amount>0?'gain':'deduction'} key={resource}><ResourceIcon resource={resource} size={15}/>{amount>0?'+':''}{amount}</span>)}</span></p>}):<p>No resource changes recorded yet.</p>}</div><small>Each settlement produces when its adjacent number is rolled, unless the robber blocks that hex. Cities collect two cards. Production depends on the dice roll; there is no scheduled round payout.</small></div></details></aside>;
}
