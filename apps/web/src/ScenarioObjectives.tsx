import {ISLAND_CROSSING,WONDERS_SCENARIO,resolveWonderBalance,resolveSeafarersModules} from '@hexlands/content';
import {wonderDefinitions,forgottenPortOptions,convertibleShipIds,navalCardEligible,navalAttackReason,navalWarshipCount,seafarersVictoryTarget,type GameState,type GameCommand} from '@hexlands/engine';
import {useState} from 'react';
export function ScenarioObjectives({game,playerId,onClose,canAct,onCommand}:{game:GameState;playerId:string;onClose:()=>void;canAct:boolean;onCommand:(command:GameCommand)=>void}){
 const [chosenShip,setChosenShip]=useState('');
 const expansion=game.expansion;if(!expansion)return null;
 const modules=resolveSeafarersModules(expansion.modules),balance=resolveWonderBalance(game.wonderBalance);
 const player=game.players.find(p=>p.id===playerId)!;
 const wonder=Object.entries(expansion.wonders??{}).find(([,w])=>w.ownerId===playerId);
 const cloth=expansion.cloth?.holdings[playerId]??0;
 return <div className="overlay" onClick={onClose}><section className="wonder-panel" role="dialog" aria-modal="true" aria-label="Scenario objectives" onClick={e=>e.stopPropagation()}>
  <header className="popup-topbar"><b>Scenario objectives</b><button aria-label="Close objectives" onClick={onClose}>×</button></header>
  <div className="dialog-scroll-body manual-body">
   <h3>Victory</h3><p>{player.name} · {player.victoryPoints} / {seafarersVictoryTarget(game)} points</p>
   {game.naval&&<><h3>Naval warfare</h3>
    <p>Fortress defenses · {game.naval.fortresses[playerId]?.remaining??0} · Warships · {navalWarshipCount(game,playerId)}</p>
    <p>Build one shortest, nonbranching shipping line from a coastal building to your marked beachhead and fortress. You may settle your beachhead after reaching it. Convert the nearest eligible ship with a knight card, or a victory card in four-player games.</p>
    {canAct&&<>{(()=>{
      const ships=convertibleShipIds(game,playerId),ship=ships.includes(chosenShip)?chosenShip:ships[0];
      const card=player.developmentCards.find(c=>navalCardEligible(game,c));
      return <>{ships.length>1&&<select aria-label="Ship to convert" value={ship} onChange={e=>setChosenShip(e.target.value)}>{ships.map((id,i)=><option key={id} value={id}>Eligible ship {i+1}</option>)}</select>}
       {ship&&card&&<button disabled={game.devCardPlayedThisTurn} onClick={()=>onCommand({type:'convertShip',playerId,connectionId:ship,cardId:card.id})}>Convert ship</button>}</>;
    })()}
    {!navalAttackReason(game,playerId)&&<button onClick={()=>onCommand({type:'attackFortress',playerId})}>Resolve fortress</button>}</>}
   </>}
   {modules.overseasRewards&&<><h3>Overseas settlement</h3><p>{expansion.awardedIslands[playerId]?.length??0} islands credited · {['newWorld','officialWonders'].includes(expansion.preset??'')?1:ISLAND_CROSSING.overseasFirstSettlementPoints} points per qualifying island.</p></>}
   {modules.exploration&&<><h3>Exploration</h3><p>Extend a route to reveal nearby terrain and collect its discovery reward.</p></>}
   {game.forgotten&&<><h3>Forgotten Tribe</h3><p>{game.forgotten.points[playerId]??0} expedition victory tokens. Ships can collect tokens, cards and ports.</p>
    {(game.forgotten.heldPorts[playerId]??[]).map(port=><div key={port.id}><p>Port · {port.ratio}:1 {port.resourceId??'any resource'}</p>
     {canAct&&forgottenPortOptions(game,playerId,port.id).length>0?<select aria-label="Place collected port" value="" onChange={e=>onCommand({type:'placeForgottenPort',playerId,portId:port.id,connectionId:e.target.value})}>
      <option value="" disabled>Choose a coastal edge</option>{forgottenPortOptions(game,playerId,port.id).map((id,i)=><option key={id} value={id}>Coastal edge {i+1}</option>)}
     </select>:<small>Keep until you have an available coastal settlement.</small>}</div>)}</>}
   {expansion.preset==='throughDesert'&&<><h3>Unexplored regions</h3><p>Your first settlement in each marked region earns 2 additional points.</p></>}
   {modules.wonders&&<><h3>Wonders</h3><p>{wonder?`${wonderDefinitions(game).find(w=>w.id===wonder[0])?.name} · level ${wonder[1].level}/${WONDERS_SCENARIO.levels}`:'No wonder claimed.'}</p>
    <p>Complete a wonder{balance.completedVictoryPoints?` with at least ${balance.completedVictoryPoints} points`:''}.{balance.allowLeadVictory&&` Or lead all other wonders with at least ${balance.leadVictoryPoints} points.`}</p></>}
   {modules.cloth&&<><h3>Cloth</h3><p>{cloth} cloth · {Math.floor(cloth/2)} points. Connect ships to a revealed village to establish trade.</p>
    <ul>{expansion.cloth?.villages.filter(v=>!expansion.fogTiles?.[v.tileId]).map(v=><li key={v.nodeId}>Village · {v.remaining} cloth · number {v.number} · {v.connectedPlayerIds.includes(playerId)?'Connected':'Not connected'}</li>)}</ul></>}
  </div>
 </section></div>;
}
