import {WONDERS_SCENARIO,RESOURCE_IDS} from '@hexlands/content';
import {wonderBuildReason,wonderRequirement,wonderCost,type GameState} from '@hexlands/engine';
import {ResourceIcon} from './ResourceIcon';
import {useState} from 'react';
import {BuildingUpgradePopup,UpgradeComparison} from './BuildingUpgradePopup';
import {BuildingModelPreview} from './BuildingModelPreview';
import {LevelBadge} from './CityDevelopmentCards';

const requirements={port:'Control a port',cities:'Own a city',settlements:'Own 3 buildings',ships:'Own 3 ships',roads:'Own 5 roads'};
export function WonderPanel({game,playerId,onBuild,onClose}:{game:GameState;playerId:string;onBuild:(id:string)=>void;onClose:()=>void}){
 const player=game.players.find(p=>p.id===playerId)!;
 const [selected,setSelected]=useState<string|null>(null);
 const wonder=WONDERS_SCENARIO.wonders.find(w=>w.id===selected);
 if(wonder){
  const entry=game.expansion?.wonders?.[wonder.id],level=entry?.level??0;
  const reason=wonderBuildReason(game,playerId,wonder.id),cost=wonderCost(game,level);
  const model=(stage:number)=><>{stage?<BuildingModelPreview kind="city" color={player.color} modelUrl={`/assets/monuments/${wonder.id}-${stage}.glb`} size={125} height={90}/>:<span className="upgrade-empty-art">—</span>}
   <b>{stage?wonder.name:'Unclaimed'}</b><small>{stage?<LevelBadge level={stage}/>:'Available to claim'}</small></>;
  return <BuildingUpgradePopup title={wonder.name} onClose={()=>setSelected(null)}
   footer={level<WONDERS_SCENARIO.levels&&<button className="primary" disabled={!!reason} onClick={()=>onBuild(wonder.id)}>{level?'Build next stage':'Claim & build'}</button>}>
   <UpgradeComparison current={model(level)} next={level<WONDERS_SCENARIO.levels?model(level+1):undefined}/>
   <div className="ck-popup-details">
    {!entry&&<p>{requirements[wonder.requirement]}</p>}
    {level<WONDERS_SCENARIO.levels?<p>{RESOURCE_IDS.filter(r=>(cost[r]??0)>0).map(r=><span key={r} className={player.resources[r]>=(cost[r]??0)?'ready':'missing'}>{cost[r]} <ResourceIcon resource={r} size={20}/></span>)}</p>:<p>Construction complete.</p>}
    {reason&&<p role="status">{reason}</p>}
    <button onClick={()=>setSelected(null)}>All wonders</button>
   </div>
  </BuildingUpgradePopup>;
 }

 return <div className="overlay" onClick={onClose}><section className="wonder-panel" role="dialog" aria-modal="true" aria-label="Wonders" onClick={e=>e.stopPropagation()}>
  <header className="popup-topbar"><b>Wonders</b><button onClick={onClose} aria-label="Close wonders">×</button></header>
  <div className="wonder-list">{WONDERS_SCENARIO.wonders.map((wonder,index)=>{
   const entry=game.expansion?.wonders?.[wonder.id],reason=wonderBuildReason(game,playerId,wonder.id),cost=wonderCost(game,entry?.level??0);
   return <article className="wonder-card" key={wonder.id}>
    <div className="wonder-art" aria-hidden="true"><svg viewBox="0 0 72 52" fill="none">
     <path d="M5 45h62v5H5zM12 39h48v6H12z" fill="#aa895e" stroke="#705338" strokeWidth="1.5"/>
     <path d="M17 39V23h8v16m7 0V18h8v21m7 0V23h8v16" fill="#e9ce92" stroke="#886747" strokeWidth="2"/>
     <path d={index%2?'M10 23 36 5 62 23z':'M13 23 36 8 59 23z'} fill={['#508d9e','#a75c42','#78659d','#54866a','#b1833c'][index]} stroke="#6e5139" strokeWidth="2"/>
     <path d="M36 8V2l9 3-9 3" fill="#d4a14a" stroke="#795c38"/>
    </svg></div>
    <div className="wonder-details"><b>{wonder.name}</b><small>{entry?`Level ${entry.level} / ${WONDERS_SCENARIO.levels} · ${game.players.find(p=>p.id===entry.ownerId)?.name}`:requirements[wonder.requirement]}</small>
     {!entry&&<small>{wonderRequirement(game,playerId,wonder.requirement)?'Requirement met':'Requirement pending'}</small>}
     <span className="wonder-cost">{RESOURCE_IDS.filter(r=>(cost[r]??0)>0).map(r=><span key={r} style={{color:player.resources[r]>=(cost[r]??0)?'inherit':'#a74639'}}><b>{cost[r]}</b><ResourceIcon resource={r} size={20}/></span>)}</span>
     <button title={reason} onClick={()=>setSelected(wonder.id)}>View stages</button>
    </div>
   </article>;
  })}</div>
 </section></div>;
}
