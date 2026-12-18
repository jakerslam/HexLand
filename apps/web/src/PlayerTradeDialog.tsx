import {useState} from 'react';
import {RESOURCE_IDS,RESOURCE_INFO} from '@hexlands/content';
import {currentPlayer,type GameState,type GameCommand,type TradeBundle} from '@hexlands/engine';
import {ResourceIcon} from './ResourceIcon';
export function PlayerTradeDialog({game,onCommand,onClose,counter=false}:{game:GameState;onCommand:(command:GameCommand)=>void;onClose:()=>void;counter?:boolean}){
 const offer=game.pendingTrade,actor=counter&&offer?game.players.find(p=>p.id===offer.to)!:currentPlayer(game);
 const opponents=game.players.filter(p=>p.id!==actor.id);
 const [target,setTarget]=useState(counter&&offer?offer.from:opponents[0]!.id);
 const [give,setGive]=useState<TradeBundle>(counter&&offer?{...offer.receive}:{}),[receive,setReceive]=useState<TradeBundle>(counter&&offer?{...offer.give}:{});
 const [giveGold,setGiveGold]=useState(counter?offer?.receiveGold??0:0),[receiveGold,setReceiveGold]=useState(counter?offer?.giveGold??0:0);
 const gold=game.rivers?.gold[actor.id]??game.barbarianAttack?.gold[actor.id]??game.tradersTrade?.gold[actor.id]??0;
 const valid=(giveGold>0||RESOURCE_IDS.some(id=>(give[id]??0)>0))&&(receiveGold>0||RESOURCE_IDS.some(id=>(receive[id]??0)>0))&&!(giveGold&&receiveGold)&&giveGold<=gold&&RESOURCE_IDS.every(id=>!(give[id]&&receive[id])&&(give[id]??0)<=actor.resources[id]);
 const goldControl=(own:boolean)=><div className="trade-gold-control"><ResourceIcon resource="gold" size={26}/><b>Gold</b><button aria-label={own?'Remove offered gold':'Remove requested gold'} onClick={()=>own?setGiveGold(Math.max(0,giveGold-1)):setReceiveGold(Math.max(0,receiveGold-1))}>−</button><b>{own?giveGold:receiveGold}</b><button aria-label={own?'Add offered gold':'Add requested gold'} disabled={own?giveGold>=gold||receiveGold>0:receiveGold>=100||giveGold>0} onClick={()=>own?setGiveGold(giveGold+1):setReceiveGold(receiveGold+1)}>+</button></div>;
 const group=(label:string,values:TradeBundle,update:(v:TradeBundle)=>void,own:boolean)=><section><h3>{label}</h3><div className="trade-resource-grid">{RESOURCE_IDS.map(id=><div key={id}><ResourceIcon resource={id} size={29}/><div><button aria-label={`Remove ${id}`} onClick={()=>update({...values,[id]:Math.max(0,(values[id]??0)-1)})}>−</button><b>{values[id]??0}</b><button aria-label={`Add ${id}`} disabled={(values[id]??0)>=(own?actor.resources[id]:19)} onClick={()=>update({...values,[id]:(values[id]??0)+1})}>+</button></div><small>{RESOURCE_INFO[id].label}</small></div>)}</div></section>;
 return <div className="overlay"><section className="trade-modal" role="dialog" aria-modal="true" aria-label="Player trade"><header className="popup-topbar"><h2>{counter?'Counteroffer':'Trade with player'}</h2><button onClick={onClose}>×</button></header><div className="dialog-scroll-body">
 {!counter&&<label>Player <select value={target} onChange={e=>setTarget(e.target.value)}>{opponents.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
 {group('You offer',give,setGive,true)}{(game.rivers||game.barbarianAttack||game.tradersTrade)&&goldControl(true)}{group('You request',receive,setReceive,false)}{(game.rivers||game.barbarianAttack||game.tradersTrade)&&goldControl(false)}
 </div><footer className="dialog-footer"><button className="primary" disabled={!valid} onClick={()=>{onCommand(counter?{type:'counterTrade',playerId:actor.id,give,receive,giveGold,receiveGold}:{type:'offerTrade',playerId:actor.id,toPlayerId:target,give,receive,giveGold,receiveGold});onClose();}}>Send offer</button></footer></section></div>;
}
export function TradeResponseDialog({game,onCommand,onCounter}:{game:GameState;onCommand:(command:GameCommand)=>void;onCounter:()=>void}){
 const offer=game.pendingTrade!,from=game.players.find(p=>p.id===offer.from)!,to=game.players.find(p=>p.id===offer.to)!;
 const bundle=(values:TradeBundle,gold=0)=><span>{RESOURCE_IDS.flatMap(id=>Array.from({length:values[id]??0},(_,i)=><ResourceIcon key={`${id}-${i}`} resource={id} size={25}/>))}{gold>0&&<><ResourceIcon resource="gold" size={25}/><b>×{gold}</b></>}</span>;
 return <div className="overlay"><section className="trade-modal" role="dialog" aria-modal="true" aria-label="Trade offer"><header className="popup-topbar"><h2>{from.name} → {to.name}</h2></header><div className="dialog-scroll-body">{bundle(offer.give,offer.giveGold)} ⇢ {bundle(offer.receive,offer.receiveGold)}</div><footer className="dialog-footer">
 <button onClick={()=>onCommand({type:'respondTrade',playerId:to.id,response:'reject'})}>Reject</button><button onClick={onCounter}>Counter</button><button className="primary" disabled={!RESOURCE_IDS.every(id=>to.resources[id]>=(offer.receive[id]??0))||(game.rivers?.gold[to.id]??game.barbarianAttack?.gold[to.id]??game.tradersTrade?.gold[to.id]??0)<(offer.receiveGold??0)} onClick={()=>onCommand({type:'respondTrade',playerId:to.id,response:'accept'})}>Accept</button></footer></section></div>;
}
