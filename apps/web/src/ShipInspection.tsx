import {shipMovementReason,navalCardEligible,convertibleShipIds,navalRoute,type GameCommand,type GameState} from '@hexlands/engine';
export function ShipInspection({game,connectionId,onMove,onCommand,onClose}:{game:GameState;connectionId:string;onMove:()=>void;onCommand:(c:GameCommand)=>void;onClose:()=>void}){
 const ship=game.expansion?.ships[connectionId];if(!ship||!game.expansion)return null;
 const owner=game.players.find(p=>p.id===ship.ownerId)!;
 const reason=shipMovementReason({world:game.world,structures:game.structures,roads:game.roads,ships:game.expansion.ships,pirateTileId:game.expansion.pirateTileId,turnCount:game.turnCount,neutralVillageNodeIds:game.expansion.cloth?.villages.filter(v=>!game.expansion?.fogTiles?.[v.tileId]).map(v=>v.nodeId)},owner.id,connectionId);
 const card=owner.developmentCards.find(c=>navalCardEligible(game,c)),convert=!!card&&!game.devCardPlayedThisTurn&&convertibleShipIds(game,owner.id).includes(connectionId);
 const route=game.naval?navalRoute(game,owner.id):undefined;
 return <div className="overlay" onClick={onClose}><section className="robber-victim-picker" role="dialog" aria-modal="true" aria-label="Ship route" onClick={e=>e.stopPropagation()}>
  <header className="popup-topbar">Ship route</header><div className="dialog-scroll-body">
   <p><i style={{display:'inline-block',width:12,height:12,borderRadius:'50%',background:owner.color}}/> {owner.name} · {ship.warship?'Warship':'Ship'}</p>
   <p>{reason??'Open route · eligible to move.'}</p>
   {game.naval&&<p>{route?.includes(connectionId)?'Part of the fortress route.':'Outside the completed fortress route.'}</p>}
   <button disabled={!!reason} onClick={onMove}>Move ship</button>
   {game.naval&&!ship.warship&&<button disabled={!convert} onClick={()=>{if(card)onCommand({type:'convertShip',playerId:owner.id,connectionId,cardId:card.id});onClose();}}>Convert ship</button>}
   {game.naval&&!ship.warship&&!convert&&<small>Conversion requires an eligible card and the closest normal ship to your starting network.</small>}
   <button onClick={onClose}>Close</button>
  </div>
 </section></div>;
}
