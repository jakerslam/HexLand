import type {GameState,Player} from '@hexlands/engine';
import {expectedProductionNextRound,expectedProductionPerRound} from '@hexlands/engine';
import {RESOURCE_IDS,RESOURCE_INFO,RULESET,TERRAIN_INFO} from '@hexlands/content';
import type {ResourceId,WorldNode} from '@hexlands/world';
import {ResourceIcon} from './ResourceIcon';
import {BuildingArt,type BuildingKind} from './BuildingArt';

export type BuildMode='road'|'settlement'|'upgrade';
const rulesKey=(kind:BuildMode)=>kind==='upgrade'?'city':kind;
const buildingKind=(kind:BuildMode):BuildingKind=>kind==='upgrade'?'city':kind;
const costFor=(kind:BuildMode)=>RULESET.construction[rulesKey(kind)];
const configFor=(kind:BuildMode)=>RULESET.buildings[rulesKey(kind)];

export function ResourceCost({cost,player,showOwned=true}:{cost:Partial<Record<ResourceId,number>>;player:Player;showOwned?:boolean}){
 const entries=RESOURCE_IDS.filter(resource=>(cost[resource]??0)>0);
 if(!entries.length)return <span className="cost-free">Free</span>;
 return <div className="cost-grid">{entries.map(resource=>{const required=cost[resource]??0,owned=player.resources[resource],missing=showOwned?Math.max(0,required-owned):0;return <div className={`cost-token ${showOwned?(missing?'cost-missing':'cost-ready'):'cost-reference'}`} key={resource}><b>{showOwned?`${owned} / ${required}`:required}</b><ResourceIcon resource={resource} size={20}/><span className="cost-name">{RESOURCE_INFO[resource].label}</span><small>{showOwned?(missing?`Missing ${missing}`:'Available'):'Required'}</small></div>})}</div>;
}

export function ConstructionCard({game,player,kind,site,developerId,hasLocation=false,locationLabel,locationValid,reason,developerMode=false}:{game:GameState;player:Player;kind:BuildMode;site?:WorldNode;developerId?:string;hasLocation?:boolean;locationLabel?:string;locationValid?:boolean;reason?:string;developerMode?:boolean}){
 const setup=game.phase==='setup',config=configFor(kind),cost:Partial<Record<ResourceId,number>>=setup?{}:costFor(kind),affordable=RESOURCE_IDS.every(resource=>player.resources[resource]>=(cost[resource]??0));
 const locationName=site?(site.type==='center'?'Hex center':'Hex corner'):undefined;
 const nextRate=site&&kind==='settlement'?expectedProductionPerRound(game,site.id,1):undefined;
 const currentCity=site&&kind==='upgrade'?expectedProductionNextRound(game,site.id,1):undefined;
 const upgradedCity=site&&kind==='upgrade'?expectedProductionNextRound(game,site.id,2):undefined;
 return <section className="construction-card" aria-label={`${config.name} construction preview`}>
  <header className="construction-card-head"><BuildingArt kind={buildingKind(kind)} size={36}/><div><h3>{config.name}</h3><p>{config.function}</p></div></header>
  <section className="construction-cost"><b>{setup?'Setup placement · no resource cost':'Resource cost'}</b>{!setup&&<ResourceCost cost={cost} player={player}/>}</section>
  <div className="construction-benefit"><span>★ {config.victoryPoints} victory point{config.victoryPoints===1?'':'s'}</span>{kind==='settlement'&&<span>Produces resources</span>}{kind==='upgrade'&&<span>Village becomes a city</span>}</div>
  {(site||hasLocation)&&<section className="construction-location"><div className="construction-section-title">{locationLabel??locationName} · {kind==='upgrade'?'Production change':kind==='settlement'?'Production preview':'Connection details'}</div>
   {kind==='settlement'&&site&&<><div className="adjacent-deposits">{site.adjacentTileIds.map(tileId=>{const tile=game.world.tiles[tileId],deposit=tile.deposits[0];if(!deposit)return null;return <span className="deposit-chip" key={tileId} title={`${TERRAIN_INFO[tile.terrainId].label} · number ${tile.numberToken}`}><ResourceIcon resource={deposit.resourceId} size={17}/><b>{tile.numberToken}</b></span>})}</div><div className="production-line"><span>Average resources per dice roll</span><strong>{formatRates(nextRate??{})}</strong></div></>}
   {kind==='upgrade'&&<div className="city-production"><span><small>Village</small><b>{formatRates(currentCity??{})}</b></span><span className="production-arrow">→</span><span><small>City · next cycle</small><b>{formatRates(upgradedCity??{})}</b></span></div>}
  </section>}
  {setup&&kind==='road'&&<p className="setup-road-rule">During setup, each free road must touch the village just placed. After setup, roads can branch from any of your roads or villages.</p>}
  <section className="construction-status"><div className={`status-row ${hasLocation?(locationValid?'status-good':'status-bad'):'status-neutral'}`}><span>{hasLocation?(locationValid?'✓':'!'):'◎'}</span><b>{hasLocation?(locationValid?'Geographically valid':'Invalid location'):'Hover a location to check legality'}</b></div>{hasLocation&&!locationValid&&reason&&<small className="status-reason">{reason}</small>}<div className={`status-row ${setup||affordable?'status-good':'status-bad'}`}><span>{setup||affordable?'✓':'!'}</span><b>{setup?'Setup placement · free':affordable?'Resources available':'Insufficient resources'}</b></div>{!setup&&!affordable&&<div className="missing-list">{RESOURCE_IDS.filter(resource=>player.resources[resource]<(cost[resource]??0)).map(resource=><span key={resource}>−{(cost[resource]??0)-player.resources[resource]} <ResourceIcon resource={resource} size={15}/> {RESOURCE_INFO[resource].label}</span>)}</div>}{hasLocation&&locationValid&&!affordable&&reason&&<small className="status-reason">{reason}</small>}</section>
  {developerMode&&(site||developerId)&&<small className="developer-id">Developer inspection · {site?.id??developerId}</small>}
 </section>;
}

export function BuildingReference({player,onClose}:{player:Player;onClose:()=>void}){
 const kinds:BuildMode[]=['road','settlement','upgrade'];
 return <div className="overlay building-reference-overlay" onClick={onClose}><section className="building-reference" onClick={event=>event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Building reference"><header className="popup-topbar"><span>Building reference</span><button onClick={onClose} aria-label="Close reference">×</button></header><div className="dialog-scroll-body"><div className="reference-cards">{kinds.map(kind=>{const config=configFor(kind);return <article className="reference-card" key={kind}><div className="reference-title"><BuildingArt kind={buildingKind(kind)} size={44}/><div><h3>{config.name}</h3><span>★ {config.victoryPoints} VP</span></div></div><ResourceCost cost={costFor(kind)} player={player} showOwned={false}/><p>{config.function}</p></article>})}</div></div></section></div>;
}

export function formatRates(rates:Partial<Record<ResourceId,number>>){const parts=RESOURCE_IDS.filter(resource=>(rates[resource]??0)>0).map(resource=><span className="rate-item" key={resource}><ResourceIcon resource={resource} size={16}/>{(rates[resource]??0).toFixed(1)}</span>);return parts.length?<span className="rate-items">{parts}</span>:<span className="rate-none">No production</span>;}
