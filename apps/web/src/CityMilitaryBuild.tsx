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

export function MilitaryBuildCards({game,playerId,enabled,onOpen}:{game:GameState;playerId:string;enabled:boolean;onOpen:(kind:MilitaryBuildKind)=>void}){
 const player=game.players.find(p=>p.id===playerId)!;
 const cities=Object.values(game.structures).filter(s=>s.ownerId===playerId&&s.level===2);
 const wallCount=game.citiesKnights?.walls.filter(id=>game.structures[id]?.ownerId===playerId).length??0;
 const knights=Object.values(game.citiesKnights?.knights??{}).filter(k=>k.ownerId===playerId);
 return <>{(['wall','knight'] as const).map(kind=>{
  const cost=kind==='wall'?['brick','brick'] as const:['ore','wool'] as const;
  const affordable=kind==='wall'?player.resources.brick>=2:player.resources.ore>=1&&player.resources.wool>=1;
  const restriction=kind==='wall'?(wallCount>=3?'Wall limit reached':!cities.length?'City required':wallCount===cities.length?'Cities already fortified':undefined):undefined;
  return <button className={'build-tool ck-military-tool '+(affordable&&!restriction?'affordable':'unaffordable')} key={kind} disabled={!enabled} onClick={()=>onOpen(kind)}>
   <MilitarySymbol kind={kind}/><span className="ck-build-tool-name"><b>{kind==='wall'?'City wall':'Knights'}</b>
    <small>{restriction??(!affordable?'Resources needed':kind==='wall'?`Fortifications · ${wallCount}/3`:`Recruit or promote · ${knights.length} owned`)}</small>
    <span className="build-tool-costs" aria-label={kind==='wall'?'2 brick':'1 ore and 1 wool'}>{cost.map((r,i)=><ResourceIcon key={i} resource={r} size={20}/>)}</span>
   </span>
  </button>;
 })}</>;
}

export function MilitaryPopup({game,playerId,kind,onClose,onCommand}:{game:GameState;playerId:string;kind:MilitaryBuildKind;onClose:()=>void;onCommand:(c:GameCommand)=>void}){
 const [choice,setChoice]=useState('');
 const candidates:GameCommand[]=kind==='wall'?
  Object.values(game.structures).filter(s=>s.ownerId===playerId&&s.level===2).map(s=>({type:'buildWall',playerId,nodeId:s.nodeId})):
  [...Object.values(game.world.nodes).filter(n=>n.buildable).map(n=>({type:'recruitKnight' as const,playerId,nodeId:n.id})),
   ...Object.values(game.citiesKnights!.knights).filter(k=>k.ownerId===playerId).flatMap(k=>[
    {type:'promoteKnight' as const,playerId,knightId:k.id},...(!k.active?[{type:'activateKnight' as const,playerId,knightId:k.id}]:[])])];
 // Include structurally valid actions that lack resources so their costs and
 // restrictions can still be inspected before the player can afford them.
 const options=candidates.map(command=>({command,reason:commandRejectionReason(game,command)}))
  .filter(o=>!o.reason||o.reason==='You need one ore and one wool.'||o.reason==='You need two brick.'||o.reason==='An inactive knight and one wheat are required.');
 const selected=options[Number(choice)]?.command??options[0]?.command;
 const selectedReason=selected?commandRejectionReason(game,selected):undefined;
 const cost=selected?.type==='activateKnight'?['wheat'] as const:kind==='wall'?['brick','brick'] as const:['ore','wool'] as const;
 const player=game.players.find(p=>p.id===playerId)!;
 const inventory=[...new Set(cost)].map(resource=>`${player.resources[resource]} ${resource}`).join(' · ');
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
 return <BuildingUpgradePopup title={title} onClose={onClose} footer={<button className="primary upgrade-confirm" disabled={!selected||!!selectedReason} onClick={()=>{if(selected&&!selectedReason){onCommand(selected);onClose();}}}>{selected?label(selected):'Unavailable'}</button>}>
  <UpgradeComparison current={current} next={next}/>
  <div className="ck-popup-details">
   <p>{kind==='wall'?'Walls increase the number of cards you may keep when a 7 is rolled.':'Recruit, activate or promote knights on your road network.'}</p>
   <p>{cost.map((r,i)=><ResourceIcon key={i} resource={r} size={22}/>)} Required for {selected?label(selected).toLowerCase():kind==='wall'?'a wall':'the next action'}</p>
   <p>In hand · {inventory}</p>
   {options.length>0?<div><span>Action location</span><StyledDropdown label="Action location" value={String(options.findIndex(o=>o.command===selected))}
     options={options.map((o,i)=>({value:String(i),label:label(o.command)+' · '+(i+1)}))} onChange={setChoice}/></div>:
    <p role="status">{reason??(kind==='wall'?'You need a city.':'You need an empty intersection on your road.')}</p>}
   {selectedReason&&<p role="status">{selectedReason}</p>}
  </div>
 </BuildingUpgradePopup>;
}
