import {useState} from 'react';
import {convertibleShipIds,navalCardEligible,commandRejectionReason,type GameCommand,type GameState} from '@hexlands/engine';
import {WarshipPreview} from './WarshipPreview';

export function WarshipDialog({game,playerId,onCommand,onClose}:{game:GameState;playerId:string;onCommand:(command:GameCommand)=>void;onClose:()=>void}){
 const [selected,setSelected]=useState('');
 const player=game.players.find(p=>p.id===playerId);
 const ships=convertibleShipIds(game,playerId);
 const ship=ships.includes(selected)?selected:ships[0];
 const card=player?.developmentCards.find(c=>navalCardEligible(game,c));
 const command:GameCommand|undefined=ship&&card?{type:'convertShip',playerId,connectionId:ship,cardId:card.id}:undefined;
 const reason=command?commandRejectionReason(game,command):!card?'An eligible development card is required.':'No eligible ship is connected to your starting network.';
 return <div className="overlay" onClick={onClose}><section className="robber-victim-picker" role="dialog" aria-modal="true" aria-label="Convert to warship" onClick={e=>e.stopPropagation()}>
  <header className="popup-topbar"><b>Warship</b><button onClick={onClose} aria-label="Close warship dialog">×</button></header>
  <div className="dialog-scroll-body">
   <div style={{height:240,overflow:'hidden'}}><WarshipPreview/></div>
   <p>Convert an existing ship using a Knight card, or a Victory Point card in a four-player game.</p>
   {ships.length>0&&<label>Eligible ship <select value={ship} onChange={e=>setSelected(e.target.value)}>{ships.map((id,i)=><option key={id} value={id}>Ship {i+1}</option>)}</select></label>}
   {reason&&<p role="status">{reason}</p>}
  </div>
  <footer className="dialog-footer"><button className="primary" disabled={!command||!!reason} onClick={()=>{if(command&&!reason){onCommand(command);onClose();}}}>Convert ship</button></footer>
 </section></div>;
}
