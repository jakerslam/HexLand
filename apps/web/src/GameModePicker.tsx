import {matchLength} from './matchLength';
import {TerrainMark} from './TerrainMark';
import {ScenarioMapPreview,scenarioSummary,type ScenarioChoice} from './ScenarioBrief';
import {generateWorld,axialToWorld,type TerrainId} from '@hexlands/world';
import {RULESET} from '@hexlands/content';

export type GameMode='classic'|'seafarers'|'citiesKnights'|'tradersBarbarians'|'explorersPirates';
type ModeId=GameMode;
const modes:{id:ModeId;title:string;description:string;disabled?:boolean}[]=[
 {id:'classic',title:'Classic',description:'Standard game · Build and trade on one island.'},
 {id:'seafarers',title:'Seafarers',description:'Explore fog-covered islands, pirate shores and wonders.'},
 {id:'citiesKnights',title:'Cities & Knights',description:'Develop cities, trade commodities and defend the island.'},
 {id:'tradersBarbarians',title:'Traders & Barbarians',description:'Experimental scenarios'},
 {id:'explorersPirates',title:'Explorers & Pirates',description:'Experimental · five scenarios'}
];
const modeDetails:Record<GameMode,{players:string;complexity:string;features:string}>= {
 classic:{players:'3–4 players',complexity:'Introductory',features:'Resources · building · trade'},
 seafarers:{players:'3–4 players',complexity:'Intermediate',features:'Ships · islands · discovery'},
 citiesKnights:{players:'3–4 players',complexity:'Advanced',features:'Commodities · knights · research'},
 tradersBarbarians:{players:'3–4 players',complexity:'Advanced',features:'Scenario-specific trade and defense'},
 explorersPirates:{players:'2–4 players',complexity:'Advanced',features:'Movable ships · cargo · missions'}
};
const islandWorld=generateWorld(42851,RULESET.world.defaultRadius,RULESET.generation);
const colors:Record<TerrainId,string>={forest:'#548348',farmland:'#dbb653',mountain:'#84919a',clay:'#bd7955',pasture:'#9bb660',desert:'#d4ae70',lake:'#397fa4'};
const hex=(x:number,y:number,r:number)=>Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return `${x+r*Math.cos(a)},${y+r*Math.sin(a)}`;}).join(' ');
function ModeMap(){
 const world=islandWorld,radius=world.radius+1,extent=radius*1.75+1;
 const ocean=[];
 for(let q=-radius;q<=radius;q++)for(let r=Math.max(-radius,-q-radius);r<=Math.min(radius,-q+radius);r++){
  if(world.tiles[`${q},${r}`])continue;
  const p=axialToWorld(q,r);ocean.push(<polygon key={`${q},${r}`} points={hex(p.x,-p.y,1)} fill="#397fa4" stroke="#397fa4" strokeWidth=".04"/>);
 }
 return <svg viewBox={`${-extent} ${-extent*.76} ${extent*2} ${extent*1.52}`} role="img" aria-label="Preview of a single island board">
  <g>{ocean}</g>
  {Object.values(world.tiles).map(tile=>{
   const p=axialToWorld(tile.q,tile.r);
   return <g key={tile.id} transform={`translate(${p.x} ${-p.y})`}>
    <polygon points={hex(0,0,1)} fill={colors[tile.terrainId]} stroke={tile.terrainId==='lake'?colors.lake:'#c2ad76'} strokeWidth=".035"/>
    <TerrainMark terrain={tile.terrainId}/>
    {tile.numberToken&&<g transform="translate(0 .48)"><circle r=".18" fill="#f0dfaf"/><text textAnchor="middle" dominantBaseline="central" fontSize=".22" fontWeight="bold" fill={tile.numberToken===6||tile.numberToken===8?'#a74635':'#4a3c29'}>{tile.numberToken}</text></g>}
   </g>;
  })}

 </svg>;
}
function ModeTileArt({mode}:{mode:GameMode}){
 return <svg viewBox="0 0 64 48" aria-hidden="true" className="mode-tile-art">
  <path d="M3 36 15 30 32 27 51 30 61 36 48 42 21 43Z" fill="#477d87" stroke="#365b68" strokeWidth="1.5"/>
  {mode==='classic'?<><path d="M9 34 19 25 39 24 55 33 44 38 20 39Z" fill="#86a95a"/><path d="m18 28 7-9 7 9v8H18Z" fill="#e6ca92" stroke="#735236"/><path d="m15 28 10-13 10 13Z" fill="#a75e40" stroke="#71452f"/><path d="m35 29 6-8 7 8v6H35Z" fill="#dfbd83" stroke="#735236"/></>:
   mode==='seafarers'?<><path d="M12 31 48 31 42 38H21Z" fill="#91613e" stroke="#62462e"/><path d="M32 8v23" stroke="#775538" strokeWidth="2"/><path d="M30 9 15 27h15Z" fill="#f4dfab" stroke="#a88759"/><path d="m35 13 12 14H35Z" fill="#e6bc75"/></>:
   mode==='citiesKnights'?<><path d="M17 35 17 20 24 20 24 35M39 35V18h7v17" fill="#d1b587" stroke="#73583b" strokeWidth="2"/><path d="m14 20 7-8 7 8m8-2 7-9 7 9" fill="#557e9a" stroke="#456478"/><path d="M24 36V24h15v12" fill="#dfc99b" stroke="#73583b"/></>:
   mode==='tradersBarbarians'?<><path d="M12 25h34l-3 9H16Z" fill="#a56e42" stroke="#65472f" strokeWidth="2"/><path d="M16 22h25l3 4H14Z" fill="#cfa36b"/><circle cx="20" cy="35" r="5" fill="#715335" stroke="#d3a16b"/><circle cx="40" cy="35" r="5" fill="#715335" stroke="#d3a16b"/><path d="M47 27 56 23" stroke="#735236" strokeWidth="3"/></>:
   <><path d="M9 32 22 26 33 31 24 36Z" fill="#8da85d"/><path d="m32 34 21-2-4 6H38Z" fill="#90603d" stroke="#63462e"/><path d="M42 9v23" stroke="#775538" strokeWidth="2"/><path d="M40 10 28 28h12Z" fill="#f3dba3" stroke="#a88759"/><path d="m44 15 8 12h-8Z" fill="#e6bc75"/></>}
 </svg>;
}
export function GameModePicker({value,onChange,previewChoice}:{value:GameMode;onChange:(mode:GameMode)=>void;previewChoice?:ScenarioChoice}){
 const current=modes.find(mode=>mode.id===value)!;
 const details=modeDetails[value];
 const scenario=previewChoice?.mode===value?previewChoice.scenario:undefined;
 const summary=previewChoice?.mode===value?scenarioSummary(previewChoice):undefined;
 const duration=matchLength(value,scenario??(value==='seafarers'?'default':undefined));
 return <fieldset className="game-mode-picker"><legend>Game mode</legend>
  <div className="game-mode-tiles" role="group" aria-label="Game modes">
   {modes.map(mode=><button key={mode.id} type="button" className={'game-mode-tile'+(value===mode.id?' selected':'')}
    aria-pressed={value===mode.id} disabled={mode.disabled} onClick={()=>onChange(mode.id)}>
    <ModeTileArt mode={mode.id}/><span>{mode.title}{mode.id==='classic'&&<small>Standard game</small>}{(mode.id==='tradersBarbarians'||mode.id==='explorersPirates')&&<small>Experimental</small>}</span>
   </button>)}
  </div>
  <div className="game-mode-preview">
   {(value==='classic'||value==='citiesKnights')&&<span className="game-mode-map"><ModeMap/></span>}
   {previewChoice&&previewChoice.mode===value&&<span className="game-mode-map"><ScenarioMapPreview {...previewChoice}/></span>}
   <div className="game-mode-description">
    <b>{current.title}{(value==='tradersBarbarians'||value==='explorersPirates')&&<em className="mode-experimental"> · Experimental</em>}</b>
    {summary&&<strong className="game-mode-scenario-name">{summary.name}</strong>}
    <small>{summary?.description??current.description}</small>
    <small className="game-mode-details">{details.players} · {summary?.complexity??details.complexity}</small>
    {duration&&<small className="game-mode-duration" title={duration.explanation}>
     {duration.label} estimated · {Math.round(duration.rounds)} rounds in AI tests
     <span>{duration.explanation}</span>
    </small>}
    <small>{summary?.features??details.features}</small>
    {summary?.victoryTarget!==undefined&&<small>Victory target · {summary.victoryTarget} points{summary.victoryNote?' · '+summary.victoryNote:''}</small>}
   </div>
  </div>
 </fieldset>;
}
