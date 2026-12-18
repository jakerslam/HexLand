import {useState} from 'react';
import {commandRejectionReason,type GameState,type GameCommand} from '@hexlands/engine';
import {BuildingUpgradePopup,UpgradeComparison} from './BuildingUpgradePopup';
import {BuildingModelPreview} from './BuildingModelPreview';
import {ResourceIcon} from './ResourceIcon';
import {StyledDropdown} from './StyledDropdown';

export type MilitaryBuildKind='wall'|'knight';

function MilitarySymbol({kind}:{kind:MilitaryBuildKind}){
 return <svg className="military-build-symbol" viewBox="0 0 48 48" aria-hidden="true">
  {kind==='wall'?<g stroke="#514638" strokeWidth="2" strokeLinejoin="round"><path fill="#b4a083" d="M5 19h5v-8h7v8h5v-8h7v8h5v-8h8v29H5z"/><path fill="none" d="M5 26h37M5 33h37M14 19v7m15-7v7m-10 0v7m16-7v7m-21 0v7m15-7v7"/></g>:
   <g stroke="#514638" strokeWidth="2" strokeLinejoin="round"><path fill="#a9b4b9" d="M12 25V17c0-9 6-13 13-13s13 6 13 15l-4 9-10 7-11-6z"/><path fill="#65737e" d="m14 19 23-3-3 8-13 3-7-3z"/><path fill="#b6925c" d="m22 5 2-4 5 5-3 11zM15 31l8 5 10-8 5 12H9z"/></g>}
 </svg>;
}

export function MilitaryBuildCards({enabled,onOpen}:{enabled:boolean;onOpen:(kind:MilitaryBuildKind)=>void}){
 return <>{(['wall','knight'] as const).map(kind=><button className="build-tool ck-military-tool" key={kind} disabled={!enabled} onClick={()=>onOpen(kind)}>
  <MilitarySymbol kind={kind}/><span className="ck-build-tool-name"><b>{kind==='wall'?'City wall':'Knights'}</b><small>{kind==='wall'?'Fortification':'Recruit or promote'}</small></span>
 </button>)}</>;
}

export function MilitaryPopup({game,playerId,kind,onClose,onCommand}:{game:GameState;playerId:string;kind:MilitaryBuildKind;onClose:()=>void;onCommand:(c:GameCommand)=>void}){
 const [choice,setChoice]=useState('');
 const candidates:GameCommand[]=kind==='wall'?
  Object.values(game.structures).filter(s=>s.ownerId===playerId&&s.level===2).map(s=>({type:'buildWall',playerId,nodeId:s.nodeId})):
  [...Object.values(game.world.nodes).filter(n=>n.buildable).map(n=>({type:'recruitKnight' as const,playerId,nodeId:n.id})),
   ...Object.values(game.citiesKnights!.knights).filter(k=>k.ownerId===playerId).flatMap(k=>[
    {type:'promoteKnight' as const,playerId,knightId:k.id},{type:'activateKnight' as const,playerId,knightId:k.id}])];
 const legal=candidates.filter(c=>!commandRejectionReason(game,c));
 const selected=legal[Number(choice)]??legal[0];
 const cost=selected?.type==='activateKnight'?['wheat'] as const:kind==='wall'?['brick','brick'] as const:['ore','wool'] as const;
 const label=(c:GameCommand)=>c.type==='promoteKnight'?'Promote knight':c.type==='activateKnight'?'Activate knight':c.type==='buildWall'?'Fortify city':'Recruit basic knight';
 const title=kind==='wall'?'City wall':'Knights';
 const knight=selected&&(selected.type==='promoteKnight'||selected.type==='activateKnight')?game.citiesKnights!.knights[selected.knightId]:undefined;
 const tier=knight?.strength??1;
 const color=game.players.find(p=>p.id===playerId)!.color;
 const tierName=(level:number)=>['','Basic knight','Strong knight','Mighty knight'][level]??'Knight';
 const preview=(level:number,name:string)=><><BuildingModelPreview kind="city" color={color}
  modelUrl={`/assets/cities-knights/models/${kind==='wall'?'city-walls':'rider-tier-'+level}.glb`} size={125} height={90}/><b>{name}</b></>;
 const current=selected?.type==='buildWall'?<><BuildingModelPreview kind="city" color={color} size={125} height={90}/><b>City</b></>:
  selected?.type==='recruitKnight'?<><span className="upgrade-empty-art" aria-hidden="true">—</span><b>Available intersection</b></>:preview(tier,tierName(tier));
 const next=selected?.type==='buildWall'?preview(1,'Walled city'):
  selected?.type==='recruitKnight'?preview(1,'Basic knight'):
  selected?.type==='promoteKnight'?preview(tier+1,tierName(tier+1)):undefined;
 const reason=candidates.map(c=>commandRejectionReason(game,c)).find(r=>r);
 return <BuildingUpgradePopup title={title} onClose={onClose} footer={<button className="primary upgrade-confirm" disabled={!selected} onClick={()=>{if(selected){onCommand(selected);onClose();}}}>{selected?label(selected):'Unavailable'}</button>}>
  <UpgradeComparison current={current} next={next}/>
  <div className="ck-popup-details">
   <p>{kind==='wall'?'Walls increase the number of cards you may keep when a 7 is rolled.':'Recruit, activate or promote knights on your road network.'}</p>
   <p>{cost.map((r,i)=><ResourceIcon key={i} resource={r} size={22}/>)} Required for {selected?label(selected).toLowerCase():kind==='wall'?'a wall':'the next action'}</p>
   {legal.length>0?<div><span>Action location</span><StyledDropdown label="Action location" value={String(legal.indexOf(selected!))}
     options={legal.map((c,i)=>({value:String(i),label:label(c)+' · '+(i+1)}))} onChange={setChoice}/></div>:
    <p role="status">{reason??(kind==='wall'?'You need a city.':'You need an empty intersection on your road.')}</p>}
  </div>
 </BuildingUpgradePopup>;
}
