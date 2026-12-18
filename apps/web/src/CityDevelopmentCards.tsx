import {useEffect,useRef,useState} from 'react';
import {CITY_IMPROVEMENT_NAMES,CITY_IMPROVEMENT_RULEBOOK_NAMES,DEVELOPMENT_TRACKS,TRACK_COMMODITY,TRACK_INFO,cityImprovementArt,type DevelopmentTrack} from '@hexlands/content';
import {improvementCost,commandRejectionReason,type GameState,type GameCommand} from '@hexlands/engine';
import {CommodityIcon} from './CitiesKnightsIcons';
import {BuildingUpgradePopup,UpgradeComparison} from './BuildingUpgradePopup';
import {StyledDropdown} from './StyledDropdown';
import {cityLocationLabel} from './cityLocation';

export function developmentCardInfo(game:GameState,playerId:string,track:DevelopmentTrack){
 const ck=game.citiesKnights!,level=ck.improvements[playerId]![track],cost=improvementCost(track,level);
 const cityCommands=Object.values(game.structures).filter(s=>s.ownerId===playerId&&s.level===2)
  .map(s=>({type:'improveCity' as const,playerId,track,nodeId:s.nodeId}));
 const options=cityCommands.map(command=>({command,reason:commandRejectionReason(game,command)}));
 const available=options.filter(o=>!o.reason);
 return {level,cost,options,available,currentName:level?CITY_IMPROVEMENT_NAMES[track][level-1]:undefined,
  nextName:cost?CITY_IMPROVEMENT_NAMES[track][level]:undefined,
  commodity:TRACK_COMMODITY[track],owned:ck.commodities[playerId]![TRACK_COMMODITY[track]]};
}

export function DevelopmentBuildCards({game,playerId,enabled,onOpen,showInventory=true}:{game:GameState;playerId:string;enabled:boolean;onOpen:(track:DevelopmentTrack)=>void;showInventory?:boolean}){
 return <>{DEVELOPMENT_TRACKS.map(track=>{
  const info=developmentCardInfo(game,playerId,track);
  const restriction=!info.cost?'Complete':!info.options.length?'City required':info.owned<info.cost.amount?'Insufficient '+info.commodity:
   !info.available.length?info.options[0]?.reason:undefined;
  const status=info.cost?`Level ${info.level} to ${info.level+1}, ${info.cost.amount} ${info.commodity}${showInventory&&restriction?` · ${restriction}`:''}`:'Maximum level';
  return <button key={track} className={'build-tool ck-build-tool '+(restriction?'unaffordable':'affordable')} disabled={!enabled} onClick={()=>onOpen(track)} aria-label={TRACK_INFO[track].label+' development'} aria-description={status} title={status}>
   <img className="ck-build-art" src={cityImprovementArt(track,Math.max(1,info.level))} alt=""/>
   <span className="build-tool-info ck-build-info"><span className="build-tool-label">{info.currentName??info.nextName??TRACK_INFO[track].label}</span>
    <small className="ck-build-subtitle">{info.level?<LevelBadge level={info.level}/>:'Unbuilt'} · {info.cost?`Next Lv ${info.level+1} · ${info.nextName}`:'Complete'}{showInventory&&restriction&&restriction!=='Complete'?` · ${restriction}`:''}</small>
    {info.cost&&<span className="build-tool-costs" aria-hidden="true"><span className={'build-tool-cost '+(!showInventory||info.owned>=info.cost.amount?'ready':'missing')}><b>{info.cost.amount}</b><CommodityIcon good={info.commodity} size={24}/></span></span>}
   </span>
  </button>;
 })}</>;
}

export function LevelBadge({level}:{level:number}){
 return <span className="building-level-badge" aria-label={`Level ${level}`}>Lv {level}</span>;
}

function DevelopmentBenefits({track,level}:{track:DevelopmentTrack;level:number}){
 return <ul className="ck-development-benefits">
  <li>{level? `Progress cards on red die 1–${level+1} when the matching event is rolled.`:'No progress cards from this track yet.'}</li>
  {level>=3&&<li>{TRACK_INFO[track].ability}</li>}
  {level===4&&<li>Eligible to claim the track’s metropolis on an available city.</li>}
  {level===5&&<li>May claim the track’s metropolis from a level 4 owner if a city is available.</li>}
 </ul>;
}

export function DevelopmentUpgrade({game,playerId,track,onCommand}:{game:GameState;playerId:string;track:DevelopmentTrack;onCommand:(c:GameCommand)=>void}){
 const info=developmentCardInfo(game,playerId,track);
 const [city,setCity]=useState('');
 const selected=info.available.find(o=>o.command.nodeId===city)??info.available[0];
 const benefit=TRACK_INFO[track].ability;
 return <section className={'ck-upgrade-detail '+track}>
  <h3>{TRACK_INFO[track].label} development</h3>
  <div className="ck-upgrade-flow">
   <div><img src={cityImprovementArt(track,Math.max(1,info.level))} alt=""/><b>{info.currentName??'Unbuilt'}</b><small>{info.level?<LevelBadge level={info.level}/>:'No improvements'}</small></div>
   {info.cost&&<><span aria-hidden="true">→</span><div><img src={cityImprovementArt(track,info.level+1)} alt=""/><b>{info.nextName}</b><small>Level {info.level+1}</small></div></>}
  </div>
  <p>{info.level>=3?'Current benefit':info.level===2?'New level 3 benefit':'Level 3 benefit'} · {benefit}</p>
  {info.level>=3&&<p>Levels 4 and 5 can establish or claim a metropolis, subject to city availability.</p>}
  {info.cost?<><p><CommodityIcon good={info.commodity} size={24}/> Cost {info.cost.amount} · In hand {info.owned}</p>
   {info.available.length>1&&<label>City <StyledDropdown label="City" value={selected?.command.nodeId??''} onChange={setCity} options={info.available.map((o,i)=>({value:o.command.nodeId,label:'City '+(i+1)}))}/></label>}
   {!selected&&<p role="status">{info.options[0]?.reason??'You need a city to improve.'}</p>}
   <button disabled={!selected} onClick={()=>{if(selected)onCommand(selected.command);}}>Upgrade to {info.nextName}</button></>:<p>Maximum level reached.</p>}
 </section>;
}

export function DevelopmentPopup({game,playerId,track,onCommand,onClose,readOnly=false}:{game:GameState;playerId:string;track:DevelopmentTrack;onCommand:(c:GameCommand)=>void;onClose:()=>void;readOnly?:boolean}){
 const info=developmentCardInfo(game,playerId,track);
 const [city,setCity]=useState('');
 const pendingLevel=useRef<{level:number;metropolisOwner?:string}|null>(null);
 const [announcement,setAnnouncement]=useState('');
 const metropolisOwner=game.citiesKnights!.metropolises[track]?.ownerId;
 useEffect(()=>{
  if(pendingLevel.current===null||info.level<=pendingLevel.current.level)return;
  const previous=pendingLevel.current;
  pendingLevel.current=null;
  const unlocked=previous.level<3&&info.level>=3?' '+TRACK_INFO[track].ability:'';
  const metropolis=previous.metropolisOwner!==playerId&&metropolisOwner===playerId?' Your metropolis is established.':'';
  setAnnouncement(`${info.currentName} completed · Level ${info.level}.${unlocked}${metropolis}`);
 },[info.level,info.currentName,metropolisOwner,playerId,track]);
 const selected=info.available.find(o=>o.command.nodeId===city)??info.available[0];
 const owner=game.citiesKnights!.metropolises[track];
 const nextLevel=info.level+1;
 const claimsMetropolis=nextLevel>=4&&(!owner||owner.ownerId!==playerId&&nextLevel===5&&game.citiesKnights!.improvements[owner.ownerId]![track]<5);
 const cityIds=info.options.map(o=>o.command.nodeId);
 const model=(level:number,name:string)=> <>{level?<img className="upgrade-art" src={cityImprovementArt(track,level)} alt=""/>:<span className="upgrade-empty-art" aria-hidden="true">—</span>}<b>{name}</b><small>{level?<LevelBadge level={level}/>:'Available to build'}</small>{level>0&&CITY_IMPROVEMENT_RULEBOOK_NAMES[track][level-1]!==name&&<small>Rulebook: {CITY_IMPROVEMENT_RULEBOOK_NAMES[track][level-1]}</small>}</>;
 return <BuildingUpgradePopup title={TRACK_INFO[track].label+' development'} onClose={onClose}
  footer={!readOnly&&info.cost&&<button className="primary upgrade-confirm" disabled={!selected} onClick={()=>{if(selected){pendingLevel.current={level:info.level,metropolisOwner};setAnnouncement('');onCommand(selected.command);}}}>Upgrade to {info.nextName}</button>}>
  <UpgradeComparison current={model(info.level,info.currentName??'No improvements')} next={info.cost?model(info.level+1,info.nextName!):undefined}/>
  <div className="ck-popup-details">
   {announcement&&<p className="ck-upgrade-announcement" role="status">{announcement}</p>}
   <div className="ck-benefit-comparison">
    <section><b>Current benefits</b><DevelopmentBenefits track={track} level={info.level}/></section>
    {info.cost&&<section><b>After upgrade</b><DevelopmentBenefits track={track} level={info.level+1}/></section>}
   </div>
   {info.cost?<><p><CommodityIcon good={info.commodity}/><b>{info.cost.amount} required</b>{!readOnly&&` · ${info.owned} in hand`}</p>
    {!readOnly&&claimsMetropolis&&selected&&<label>Metropolis location {info.available.length>1?
     <StyledDropdown label="Metropolis location" value={selected.command.nodeId} onChange={setCity} options={info.available.map(o=>({value:o.command.nodeId,label:cityLocationLabel(game,o.command.nodeId,cityIds)}))}/>:
     <span>{cityLocationLabel(game,selected.command.nodeId,cityIds)}</span>}</label>}
    {readOnly?<p>Viewing another player’s development.</p>:!selected&&<p role="status">{info.options[0]?.reason??'You need a city to improve.'}</p>}</>:<p>Maximum level reached.</p>}
  </div>
 </BuildingUpgradePopup>;
}
