import {describeGameEvent,type GameState,type GameEvent} from '@hexlands/engine';
/** Public events omit private resource quantities and hidden card identities. */
export function publicEventSummary(game:GameState,event:GameEvent,viewerId?:string){
 const own=event.playerId===viewerId||event.otherPlayerId===viewerId;
 if(event.type==='DevelopmentCardBought'&&!own)return `${game.players.find(p=>p.id===event.playerId)?.name??'A player'} bought a development card.`;
 if(event.type==='ResourcesProduced'&&!own)return `${game.players.find(p=>p.id===event.playerId)?.name??'A player'} received resources.`;
 if(event.type==='ResourceStolen'&&!own)return 'A resource card was stolen.';
 return describeGameEvent(game,event);
}
export function MatchHistory({game,viewerId,onClose}:{game:GameState;viewerId?:string;onClose:()=>void}){
 const events=game.events.filter(e=>!['TurnEnded','ResourcesShortage'].includes(e.type)).slice(-100).reverse();
 return <div className="overlay" onClick={onClose}><section className="development-modal" role="dialog" aria-modal="true" aria-label="Match history" onClick={e=>e.stopPropagation()}><header className="popup-topbar"><b>Match history</b><button onClick={onClose} aria-label="Close history">×</button></header><div className="dialog-scroll-body">{events.map(e=><div key={e.sequence} className="settings-row"><small>Round {e.round}</small><span>{publicEventSummary(game,e,viewerId)}</span></div>)}</div></section></div>;
}
