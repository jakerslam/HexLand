import {useState} from 'react';
import {CITY_IMPROVEMENT_NAMES,DEVELOPMENT_TRACKS,TRACK_COMMODITY,TRACK_INFO,cityImprovementArt,type DevelopmentTrack} from '@hexlands/content';
import {improvementCost,commandRejectionReason,type GameState,type GameCommand} from '@hexlands/engine';
import {CommodityIcon} from './CitiesKnightsIcons';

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

export function DevelopmentBuildCards({game,playerId,enabled,onOpen}:{game:GameState;playerId:string;enabled:boolean;onOpen:(track:DevelopmentTrack)=>void}){
 return <>{DEVELOPMENT_TRACKS.map(track=>{
  const info=developmentCardInfo(game,playerId,track);
  return <button key={track} className="build-tool ck-build-tool" disabled={!enabled} onClick={()=>onOpen(track)} aria-label={TRACK_INFO[track].label+' development'}>
   <img src={cityImprovementArt(track,Math.max(1,info.level))} alt=""/>
   <span className="ck-build-tool-name"><b>{info.currentName??TRACK_INFO[track].label}</b><small>{info.level?'Level '+info.level:'Unbuilt'} · {TRACK_INFO[track].label}</small></span>
   {info.cost&&<span className={'ck-build-cost '+(info.owned>=info.cost.amount?'ready':'missing')}><b>{info.cost.amount}</b><CommodityIcon good={info.commodity} size={21}/></span>}
  </button>;
 })}</>;
}

export function DevelopmentUpgrade({game,playerId,track,onCommand}:{game:GameState;playerId:string;track:DevelopmentTrack;onCommand:(c:GameCommand)=>void}){
 const info=developmentCardInfo(game,playerId,track);
 const [city,setCity]=useState('');
 const selected=info.available.find(o=>o.command.nodeId===city)??info.available[0];
 const benefit=TRACK_INFO[track].ability;
 return <section className={'ck-upgrade-detail '+track}>
  <h3>{TRACK_INFO[track].label} development</h3>
  <div className="ck-upgrade-flow">
   <div><img src={cityImprovementArt(track,Math.max(1,info.level))} alt=""/><b>{info.currentName??'Unbuilt'}</b><small>{info.level?'Level '+info.level:'Current'}</small></div>
   {info.cost&&<><span aria-hidden="true">→</span><div><img src={cityImprovementArt(track,info.level+1)} alt=""/><b>{info.nextName}</b><small>Level {info.level+1}</small></div></>}
  </div>
  <p>{info.level>=3?'Unlocked benefit':'Level 3 benefit'} · {benefit}</p>
  {info.cost?<><p><CommodityIcon good={info.commodity} size={24}/> Cost {info.cost.amount} · In hand {info.owned}</p>
   {info.available.length>1&&<label>City <select value={selected?.command.nodeId??''} onChange={e=>setCity(e.target.value)}>{info.available.map(o=><option key={o.command.nodeId} value={o.command.nodeId}>{o.command.nodeId}</option>)}</select></label>}
   {!selected&&<p role="status">{info.options[0]?.reason??'You need a city to improve.'}</p>}
   <button disabled={!selected} onClick={()=>{if(selected)onCommand(selected.command);}}>Upgrade to {info.nextName}</button></>:<p>Maximum level reached.</p>}
 </section>;
}
