import {useState} from 'react';
import {type GameState,type GameCommand} from '@hexlands/engine';
import {BuildingUpgradePopup,UpgradeComparison} from './BuildingUpgradePopup';
import {BuildingModelPreview} from './BuildingModelPreview';
import {ResourceIcon} from './ResourceIcon';
import {StyledDropdown} from './StyledDropdown';
import {militaryOptions,type MilitaryBuildKind} from './militaryOptions';
import {RESOURCE_IDS} from '@hexlands/content';
import {nodeTerrainLabel} from './cityLocation';

export type {MilitaryBuildKind} from './militaryOptions';

export function MilitaryBuildCards({game,playerId,enabled,onOpen}:{game:GameState;playerId:string;enabled:boolean;onOpen:(kind:MilitaryBuildKind)=>void}){
 const player=game.players.find(p=>p.id===playerId)!;
 const cities=Object.values(game.structures).filter(s=>s.ownerId===playerId&&s.level===2);
 const wallCount=game.citiesKnights?.walls.filter(id=>game.structures[id]?.ownerId===playerId).length??0;
 const knights=Object.values(game.citiesKnights?.knights??{}).filter(k=>k.ownerId===playerId);
 return <>{(['wall','knight'] as const).map(kind=>{
  const options=militaryOptions(game,playerId,kind),available=options.find(option=>!option.reason);
  const cost=available?.cost??options[0]?.cost??(kind==='wall'?{brick:2}:{ore:1,wool:1});
  const restriction=kind==='wall'?(wallCount>=3?'Wall limit reached':!cities.length?'City required':wallCount===cities.length?'Cities already fortified':undefined):undefined;
  const tiers=[1,2,3].map(tier=>knights.filter(k=>k.strength===tier).length);
  const action=available?.command.type==='activateKnight'?'Activate':available?.command.type==='promoteKnight'?'Promote':'Recruit';
  return <button className={'build-tool ck-military-tool '+(available?'affordable':'unaffordable')} key={kind} disabled={!enabled} onClick={()=>onOpen(kind)}>
   <BuildingModelPreview kind="city" color={player.color} modelUrl={`/assets/cities-knights/models/${kind==='knight'?'rider-tier-1':'city-walls'}.glb`} size={64} height={60} modelScale={2.25}/><span className="ck-build-tool-name"><b>{kind==='wall'?'City wall':'Knights'}</b>
    <small>{restriction??(kind==='wall'?`Fortifications · ${wallCount}/3`:`Basic ${tiers[0]} · Strong ${tiers[1]} · Mighty ${tiers[2]}`)}</small>
    {!restriction&&<small>{available?(kind==='wall'?'Fortify city':action+' knight'):options.length?'Resources needed':'No eligible location'}</small>}
   </span><span className="build-tool-costs" aria-label="Required resources">{RESOURCE_IDS.filter(r=>(cost[r]??0)>0).map(r=><span key={r} className={'build-tool-cost '+(player.resources[r]>=(cost[r]??0)?'ready':'missing')}><b>{cost[r]}</b><ResourceIcon resource={r} size={20}/></span>)}</span>
  </button>;
 })}</>;
}

export function MilitaryPopup({game,playerId,kind,onClose,onCommand}:{game:GameState;playerId:string;kind:MilitaryBuildKind;onClose:()=>void;onCommand:(c:GameCommand)=>void}){
 const [choice,setChoice]=useState('');
 const options=militaryOptions(game,playerId,kind);
 const selectedOption=choice!==''?options[Number(choice)]??options[0]:options.find(option=>!option.reason)??options[0];
 const selected=selectedOption?.command,selectedReason=selectedOption?.reason;
 const player=game.players.find(p=>p.id===playerId)!;
 const cost=selectedOption?.cost??{};
 const inventory=RESOURCE_IDS.filter(resource=>(cost[resource]??0)>0)
  .map(resource=>`${player.resources[resource]} / ${cost[resource]} ${resource}`).join(' · ');
 const label=(c:GameCommand)=>c.type==='promoteKnight'?'Promote knight':c.type==='activateKnight'?'Activate knight':c.type==='buildWall'?'Fortify city':'Recruit basic knight';
 const locations=[...new Set(options.map(o=>o.command.type==='buildWall'||o.command.type==='recruitKnight'?o.command.nodeId:game.citiesKnights!.knights[o.command.knightId]?.nodeId).filter((id):id is string=>!!id))].sort();
 const locationLabel=(c:(typeof options)[number]['command'])=>{
  const nodeId=c.type==='buildWall'||c.type==='recruitKnight'?c.nodeId:game.citiesKnights!.knights[c.knightId]?.nodeId;
  return nodeId?`Intersection ${locations.indexOf(nodeId)+1}${nodeTerrainLabel(game,nodeId)}`:'';
 };
 const title=kind==='wall'?'City wall':'Knights';
 const knight=selected&&(selected.type==='promoteKnight'||selected.type==='activateKnight')?game.citiesKnights!.knights[selected.knightId]:undefined;
 const tier=knight?.strength??1;
 const color=game.players.find(p=>p.id===playerId)!.color;
 const tierName=(level:number)=>['','Basic knight','Strong knight','Mighty knight'][level]??'Knight';
 const preview=(level:number,name:string)=><><BuildingModelPreview kind="city" color={color}
  modelUrl={`/assets/cities-knights/models/${kind==='wall'?'city-walls':'rider-tier-'+level}.glb`} size={125} height={90}/><b>{name}</b></>;
 const current=!selected?<><span className="upgrade-empty-art" aria-hidden="true">—</span><b>No available action</b></>:selected.type==='buildWall'?<><BuildingModelPreview kind="city" color={color} size={125} height={90}/><b>City</b></>:
  selected?.type==='recruitKnight'?<><span className="upgrade-empty-art" aria-hidden="true">—</span><b>Available intersection</b></>:preview(tier,tierName(tier));
 const next=selected?.type==='buildWall'?preview(1,'Walled city'):
  selected?.type==='recruitKnight'?preview(1,'Basic knight'):
  selected?.type==='promoteKnight'?preview(tier+1,tierName(tier+1)):undefined;
 const reason=kind==='wall'?'Choose an unwalled city with a wall available.':'You need an eligible intersection or knight on your road.';
 return <BuildingUpgradePopup title={title} onClose={onClose} footer={<button className="primary upgrade-confirm" disabled={!selected||!!selectedReason} onClick={()=>{if(selected&&!selectedReason){onCommand(selected);onClose();}}}>{selected?label(selected):'Unavailable'}</button>}>
  <UpgradeComparison current={current} next={next}/>
  <div className="ck-popup-details">
   <p>{kind==='wall'?'Walls increase the number of cards you may keep when a 7 is rolled.':'Recruit, activate or promote knights on your road network.'}</p>
   <p>{RESOURCE_IDS.filter(r=>(cost[r]??0)>0).map(r=><span key={r}>{cost[r]} <ResourceIcon resource={r} size={22}/></span>)} Required for {selected?label(selected).toLowerCase():kind==='wall'?'a wall':'the next action'}</p>
   <p>In hand · {inventory}</p>
   {options.length>0?<div><span>Action location</span><StyledDropdown label="Action location" value={String(options.findIndex(o=>o.command===selected))}
     options={options.map((o,i)=>({value:String(i),label:label(o.command)+' · '+locationLabel(o.command)}))} onChange={setChoice}/></div>:
    <p role="status">{reason}</p>}
   {selectedReason&&<p role="status">{selectedReason}</p>}
  </div>
 </BuildingUpgradePopup>;
}
