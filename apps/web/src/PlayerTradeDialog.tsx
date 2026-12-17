import {useState} from 'react';
import {RESOURCE_IDS,RESOURCE_INFO} from '@hexlands/content';
import {currentPlayer,type GameState,type GameCommand,type TradeBundle} from '@hexlands/engine';
import {ResourceIcon} from './ResourceIcon';
export function PlayerTradeDialog({game,onCommand,onClose,counter=false}:{game:GameState;onCommand:(command:GameCommand)=>void;onClose:()=>void;counter?:boolean}){
 const offer=game.pendingTrade,actor=counter&&offer?game.players.find(p=>p.id===offer.to)!:currentPlayer(game);
 const opponents=game.players.filter(p=>p.id!==actor.id);
 const [target,setTarget]=useState(counter&&offer?offer.from:opponents[0]!.id);
 const [give,setGive]=useState<TradeBundle>(counter&&offer?{...offer.receive}:{}),[receive,setReceive]=useState<TradeBundle>(counter&&offer?{...offer.give}:{});
 const valid=RESOURCE_IDS.some(id=>(give[id]??0)>0)&&RESOURCE_IDS.some(id=>(receive[id]??0)>0)&&RESOURCE_IDS.every(id=>!(give[id]&&receive[id])&&(give[id]??0)<=actor.resources[id]);
 const group=(label:string,values:TradeBundle,update:(v:TradeBundle)=>void,own:boolean)=><section><h3>{label}</h3><div className="trade-resource-grid">{RESOURCE_IDS.map(id=><div key={id}><ResourceIcon resource={id} size={29}/><div><button aria-label={`Remove ${id}`} onClick={()=>update({...values,[id]:Math.max(0,(values[id]??0)-1)})}>−</button><b>{values[id]??0}</b><button aria-label={`Add ${id}`} disabled={(values[id]??0)>=(own?actor.resources[id]:19)} onClick={()=>update({...values,[id]:(values[id]??0)+1})}>+</button></div><small>{RESOURCE_INFO[id].label}</small></div>)}</div></section>;
 return <div className="overlay"><section className="trade-modal" role="dialog" aria-modal="true" aria-label="Player trade"><header className="popup-topbar"><h2>{counter?'Counteroffer':'Trade with player'}</h2><button onClick={onClose}>×</button></header><div className="dialog-scroll-body">
 {!counter&&<label>Player <select value={target} onChange={e=>setTarget(e.target.value)}>{opponents.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
 {group('You offer',give,setGive,true)}{group('You request',receive,setReceive,false)}
 </div><footer className="dialog-footer"><button className="primary" disabled={!valid} onClick={()=>{onCommand(counter?{type:'counterTrade',playerId:actor.id,give,receive}:{type:'offerTrade',playerId:actor.id,toPlayerId:target,give,receive});onClose();}}>Send offer</button></footer></section></div>;
}
export function TradeResponseDialog({game,onCommand,onCounter}:{game:GameState;onCommand:(command:GameCommand)=>void;onCounter:()=>void}){
 const offer=game.pendingTrade!,from=game.players.find(p=>p.id===offer.from)!,to=game.players.find(p=>p.id===offer.to)!;
 const bundle=(values:TradeBundle)=><span>{RESOURCE_IDS.flatMap(id=>Array.from({length:values[id]??0},(_,i)=><ResourceIcon key={`${id}-${i}`} resource={id} size={25}/>))}</span>;
 return <div className="overlay"><section className="trade-modal" role="dialog" aria-modal="true" aria-label="Trade offer"><header className="popup-topbar"><h2>{from.name} → {to.name}</h2></header><div className="dialog-scroll-body">{bundle(offer.give)} ⇢ {bundle(offer.receive)}</div><footer className="dialog-footer">
 <button onClick={()=>onCommand({type:'respondTrade',playerId:to.id,response:'reject'})}>Reject</button><button onClick={onCounter}>Counter</button><button className="primary" disabled={!RESOURCE_IDS.every(id=>to.resources[id]>=(offer.receive[id]??0))} onClick={()=>onCommand({type:'respondTrade',playerId:to.id,response:'accept'})}>Accept</button></footer></section></div>;
}
