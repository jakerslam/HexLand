import {useState} from 'react';
import {bankTradeRatioForPlayer,currentPlayer,type GameCommand,type GameState} from '@hexlands/engine';
import {RESOURCE_IDS,RESOURCE_INFO} from '@hexlands/content';
import type {ResourceId} from '@hexlands/world';
import {ResourceIcon} from './ResourceIcon';

export function TradeDialog({game,onCommand,onClose}:{game:GameState;onCommand:(command:GameCommand)=>void;onClose:()=>void}){
 const player=currentPlayer(game),[give,setGive]=useState<ResourceId>('wood'),[receive,setReceive]=useState<ResourceId>('ore');
 const ratio=bankTradeRatioForPlayer(game,player.id,give),affordable=player.resources[give]>=ratio,bankAvailable=game.bank[receive]>0;
 const hasSpecificPort=game.ports.some(port=>port.resourceId===give&&[game.world.connections[port.connectionId]!.fromNodeId,game.world.connections[port.connectionId]!.toNodeId].some(nodeId=>game.structures[nodeId]?.ownerId===player.id));
 const hasGenericPort=game.ports.some(port=>!port.resourceId&&[game.world.connections[port.connectionId]!.fromNodeId,game.world.connections[port.connectionId]!.toNodeId].some(nodeId=>game.structures[nodeId]?.ownerId===player.id));
 const trade=()=>onCommand({type:'bankTrade',playerId:player.id,give,receive,amount:1});
 return <div className="overlay" onClick={onClose}><section className="trade-modal bank-trade-modal" onClick={event=>event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Trade with the bank"><header><span>Bank &amp; Ports</span><button onClick={onClose} aria-label="Close trading">×</button></header>
  <p className="trade-copy">Trade resource cards with the bank. Settlements on ports give you better exchange rates.</p>
  <div className="trade-select"><label>You give<span className="trade-selected-resource"><ResourceIcon resource={give} size={19}/>{player.resources[give]} owned · {ratio} required</span><select value={give} onChange={event=>setGive(event.target.value as ResourceId)}>{RESOURCE_IDS.map(resource=><option value={resource} key={resource}>{RESOURCE_INFO[resource].label} · {player.resources[resource]} owned · {bankTradeRatioForPlayer(game,player.id,resource)}:1</option>)}</select></label><span aria-hidden="true">⇄</span><label>You receive<span className="trade-selected-resource"><ResourceIcon resource={receive} size={19}/>{game.bank[receive]} in bank</span><select value={receive} onChange={event=>setReceive(event.target.value as ResourceId)}>{RESOURCE_IDS.map(resource=><option value={resource} key={resource}>{RESOURCE_INFO[resource].label} · bank has {game.bank[resource]}</option>)}</select></label></div>
  <div className="port-rate"><b>{ratio}:1 exchange</b><span>{hasSpecificPort?'Your settlement is on this resource port.':hasGenericPort?'Your settlement is on a 3:1 port.':'Standard bank rate is 4:1.'}</span></div>
  <button className="primary" disabled={player.controller!=='human'||game.turnStep!=='actions'||!affordable||!bankAvailable||give===receive} onClick={trade}>Trade {ratio} <ResourceIcon resource={give} size={18}/> for 1 <ResourceIcon resource={receive} size={18}/></button>
 </section></div>;
}
