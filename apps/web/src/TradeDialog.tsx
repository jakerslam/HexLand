import {useState} from 'react';
import {bankTradeRatioForPlayer,currentPlayer,type GameCommand,type GameState} from '@hexlands/engine';
import {RESOURCE_IDS,RESOURCE_INFO} from '@hexlands/content';
import type {ResourceId} from '@hexlands/world';
import {ResourceIcon} from './ResourceIcon';

type TradeLine={resource:ResourceId;amount:number};

export function TradeDialog({game,onCommands,onClose,onPlayerTrade,preferredGive}:{game:GameState;onCommands:(commands:GameCommand[])=>void;onClose:()=>void;onPlayerTrade?:()=>void;preferredGive?:ResourceId}){
 const player=currentPlayer(game),defaultGive=preferredGive??(RESOURCE_IDS.find(resource=>player.resources[resource]>=bankTradeRatioForPlayer(game,player.id,resource)&&RESOURCE_IDS.some(target=>target!==resource&&game.bank[target]>0))??RESOURCE_IDS.reduce((best,resource)=>player.resources[resource]>player.resources[best]?resource:best,RESOURCE_IDS[0])),defaultReceive=RESOURCE_IDS.find(resource=>resource!==defaultGive&&game.bank[resource]>0)??RESOURCE_IDS.find(resource=>resource!==defaultGive)??defaultGive,[giveLines,setGiveLines]=useState<TradeLine[]>([{resource:defaultGive,amount:1}]),[receive,setReceive]=useState<ResourceId>(defaultReceive),[addMenuOpen,setAddMenuOpen]=useState(false);
 const totalReceive=giveLines.reduce((sum,line)=>sum+line.amount,0),affordable=giveLines.every(line=>player.resources[line.resource]>=bankTradeRatioForPlayer(game,player.id,line.resource)*line.amount),bankAvailable=game.bank[receive]>=totalReceive;
 const tradeLabel=`Trade ${giveLines.map(line=>`${line.amount*bankTradeRatioForPlayer(game,player.id,line.resource)} ${RESOURCE_INFO[line.resource].label}`).join(' and ')} for ${totalReceive} ${RESOURCE_INFO[receive].label}`;
 const bundle=(resource:ResourceId,count:number,className:string)=> <span className={className} aria-label={`${count} ${RESOURCE_INFO[resource].label}`}>{Array.from({length:count},(_,index)=><ResourceIcon key={`${resource}-${index}`} resource={resource} size={25}/>)}</span>;
 const addResource=(resource:ResourceId)=>{setGiveLines(lines=>[...lines,{resource,amount:1}]);setAddMenuOpen(false);};
 const changeAmount=(resource:ResourceId,delta:number)=>setGiveLines(lines=>lines.map(line=>line.resource===resource?{...line,amount:Math.max(1,line.amount+delta)}:line));
 const removeResource=(resource:ResourceId)=>setGiveLines(lines=>lines.filter(line=>line.resource!==resource));
 const trades:GameCommand[]=giveLines.map(line=>({type:'bankTrade',playerId:player.id,give:line.resource,receive,amount:line.amount}));
 return <div className="overlay" onClick={onClose}><section className="trade-modal bank-trade-modal symbol-trade-modal mixed-trade-modal" onClick={event=>event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Trade resource cards">
  <header className="popup-topbar"><span className="trade-bank-mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M4 12 16 5l12 7M7 13h18M8 13v11m5-11v11m6-11v11m5-11v11M5 25h22M3 28h26"/></svg></span><button onClick={onClose} aria-label="Close trading">×</button></header>
  <div className="dialog-scroll-body">{onPlayerTrade&&<button className="player-trade-open" onClick={onPlayerTrade}>Trade with player</button>}<div className="mixed-trade-layout">
   <section className="mixed-trade-offer" aria-label="Resource cards to trade">
    {giveLines.map(line=>{const rate=bankTradeRatioForPlayer(game,player.id,line.resource),owned=player.resources[line.resource],needs=rate*line.amount;return <div className={`mixed-trade-line ${owned<needs?'short-on-cards':''}`} key={line.resource} aria-label={`${needs} ${RESOURCE_INFO[line.resource].label}; you have ${owned}`}>
     {bundle(line.resource,needs,'trade-icon-bundle')}<div className="mixed-trade-quantity"><button aria-label={`Trade fewer ${RESOURCE_INFO[line.resource].label}`} disabled={line.amount<=1} onClick={()=>changeAmount(line.resource,-1)}>−</button><b>{line.amount}</b><button aria-label={`Trade more ${RESOURCE_INFO[line.resource].label}`} disabled={owned<needs+rate} onClick={()=>changeAmount(line.resource,1)}>+</button></div><button className="mixed-trade-remove" aria-label={`Remove ${RESOURCE_INFO[line.resource].label}`} onClick={()=>removeResource(line.resource)}>×</button>
    </div>})}
    <div className="mixed-trade-add-wrap"><button className="mixed-trade-add" aria-label="Add a resource to trade" aria-expanded={addMenuOpen} onClick={()=>setAddMenuOpen(open=>!open)}>＋</button>{addMenuOpen&&<div className="mixed-trade-add-menu" role="group" aria-label="Available resources to add">{RESOURCE_IDS.filter(resource=>!giveLines.some(line=>line.resource===resource)).map(resource=><button key={resource} aria-label={`Add ${RESOURCE_INFO[resource].label}; you have ${player.resources[resource]}`} onClick={()=>addResource(resource)}><ResourceIcon resource={resource} size={24}/><b>{player.resources[resource]}</b></button>)}</div>}</div>
   </section>
   <span className="mixed-trade-arrow" aria-hidden="true">⇢</span>
   <section className="trade-resource-group trade-resource-group-receive" aria-label="Choose resource to receive"><div className="trade-resource-grid">{RESOURCE_IDS.map(resource=><button type="button" key={`receive-${resource}`} className={`trade-resource-choice ${receive===resource?'selected':''}`} aria-label={`Receive ${RESOURCE_INFO[resource].label}; bank has ${game.bank[resource]}`} aria-pressed={receive===resource} onClick={()=>setReceive(resource)}><ResourceIcon resource={resource} size={29}/><b>{game.bank[resource]}</b></button>)}</div></section>
  </div></div>
  <footer className="dialog-footer"><button className="primary trade-symbol-submit" disabled={player.controller!=='human'||game.turnStep!=='actions'||!giveLines.length||!affordable||!bankAvailable||giveLines.some(line=>line.resource===receive)} onClick={()=>onCommands(trades)} aria-label={tradeLabel}>{giveLines.map(line=><span className="trade-icon-bundle" key={line.resource} aria-label={`${line.amount*bankTradeRatioForPlayer(game,player.id,line.resource)} ${RESOURCE_INFO[line.resource].label}`}>{Array.from({length:line.amount*bankTradeRatioForPlayer(game,player.id,line.resource)},(_,index)=><ResourceIcon key={index} resource={line.resource} size={23}/>)}</span>)}<span aria-hidden="true">⇢</span>{bundle(receive,totalReceive,'trade-icon-bundle')}</button></footer>
 </section></div>;
}

export function GoldTradeDialog({game,onCommand}:{game:GameState;onCommand:(command:GameCommand)=>void}){
 const player=game.players.find(player=>player.controller==='human'&&(game.pendingGold?.[player.id]??0)>0);
 const [receive,setReceive]=useState<ResourceId>(RESOURCE_IDS.find(resource=>game.bank[resource]>0)??'wood');
 if(!player)return null;
 const count=game.pendingGold?.[player.id]??0;
 return <div className="overlay"><section className="trade-modal bank-trade-modal symbol-trade-modal mixed-trade-modal" role="dialog" aria-modal="true" aria-label="Trade gold bars">
  <header className="popup-topbar"><b>Trade gold · 1 for 1</b></header>
  <div className="dialog-scroll-body"><p>{player.name} has {count} gold bar{count===1?'':'s'}. Exchange every bar to continue.</p>
   <div className="mixed-trade-layout"><section className="mixed-trade-offer" aria-label="Gold bars to trade"><div className="mixed-trade-line"><ResourceIcon resource="gold" size={48}/><b>{count}</b></div></section>
    <span className="mixed-trade-arrow" aria-hidden="true">⇢</span>
    <section className="trade-resource-group trade-resource-group-receive" aria-label="Choose resource to receive"><div className="trade-resource-grid">{RESOURCE_IDS.map(resource=><button type="button" key={resource} className={`trade-resource-choice ${receive===resource?'selected':''}`} disabled={game.bank[resource]<=0} aria-label={`Receive ${RESOURCE_INFO[resource].label}; bank has ${game.bank[resource]}`} aria-pressed={receive===resource} onClick={()=>setReceive(resource)}><ResourceIcon resource={resource} size={29}/><b>{game.bank[resource]}</b></button>)}</div></section>
   </div></div>
  <footer className="dialog-footer"><button className="primary trade-symbol-submit" disabled={game.bank[receive]<=0} onClick={()=>onCommand({type:'chooseGold',playerId:player.id,resource:receive})} aria-label={`Trade one gold bar for one ${RESOURCE_INFO[receive].label}`}><ResourceIcon resource="gold" size={28}/><span>1 ⇢ 1</span><ResourceIcon resource={receive} size={28}/></button></footer>
 </section></div>;
}
