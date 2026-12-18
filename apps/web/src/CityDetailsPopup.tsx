import {DEVELOPMENT_TRACKS,TRACK_INFO} from '@hexlands/content';
import {commandRejectionReason,currentPlayer,type GameCommand,type GameState} from '@hexlands/engine';
import {BuildingUpgradePopup} from './BuildingUpgradePopup';
import {BuildingModelPreview} from './BuildingModelPreview';
import {DevelopmentBuildCards} from './CityDevelopmentCards';
import {ResourceIcon} from './ResourceIcon';
import type {DevelopmentTrack} from '@hexlands/content';

export function CityDetailsPopup({game,nodeId,onClose,onTrack,onCommand,readOnly=false}:{
 game:GameState;nodeId:string;readOnly?:boolean;onClose:()=>void;onTrack:(track:DevelopmentTrack)=>void;onCommand:(command:GameCommand)=>void
}){
 const city=game.structures[nodeId]!,ck=game.citiesKnights!,owner=game.players.find(p=>p.id===city.ownerId)!;
 const wall=ck.walls.includes(nodeId),metro=DEVELOPMENT_TRACKS.find(t=>ck.metropolises[t]?.nodeId===nodeId);
 const command:GameCommand={type:'buildWall',playerId:owner.id,nodeId};
 const reason=commandRejectionReason(game,command);
 return <BuildingUpgradePopup title={metro?TRACK_INFO[metro].label+' metropolis':'City details'} onClose={onClose}
  footer={!readOnly&&!wall&&<button className="primary" disabled={!!reason} title={reason} onClick={()=>{onCommand(command);onClose();}}>Build city wall · <ResourceIcon resource="brick" size={20}/><ResourceIcon resource="brick" size={20}/></button>}>
  <div className="ck-popup-details">
   <BuildingModelPreview kind="city" color={owner.color} size={128} height={88} pastureBackground/>
   <p><b>{owner.name}’s {metro?'metropolis':'city'}</b> · {wall?'Wall built':'No city wall'}</p>
   {!readOnly&&!wall&&reason&&<p role="status">{reason}</p>}
   <h3>Player developments</h3><p>These levels apply to all of {owner.name}’s cities.</p>
   <div className="ck-city-development-list"><DevelopmentBuildCards game={game} playerId={owner.id} enabled={true} showInventory={!readOnly&&owner.id===currentPlayer(game).id} onOpen={onTrack}/></div>
   {metro&&<p>Metropolis · two additional victory points and protection from pillaging.</p>}
  </div>
 </BuildingUpgradePopup>;
}
