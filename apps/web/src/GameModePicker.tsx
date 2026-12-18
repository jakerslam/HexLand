import {StyledDropdown} from './StyledDropdown';
import {TerrainMark} from './TerrainMark';
import {ScenarioMapPreview,type ScenarioChoice} from './ScenarioBrief';
import {generateWorld,axialToWorld,type TerrainId} from '@hexlands/world';
import {RULESET} from '@hexlands/content';

export type GameMode='classic'|'seafarers'|'citiesKnights'|'tradersBarbarians'|'explorersPirates';
type ModeId=GameMode|'tradersBarbarians';
const modes:{id:ModeId;title:string;description:string;disabled?:boolean}[]=[
 {id:'classic',title:'Classic',description:'Build and trade on one island.'},
 {id:'seafarers',title:'Seafarers',description:'Explore fog-covered islands, pirate shores and wonders.'},
 {id:'citiesKnights',title:'Cities & Knights',description:'Develop cities, trade commodities and defend the island.'},
 {id:'tradersBarbarians',title:'Traders & Barbarians',description:'Experimental · five scenarios'},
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
export function GameModePicker({value,onChange,previewChoice}:{value:GameMode;onChange:(mode:GameMode)=>void;previewChoice?:ScenarioChoice}){
 const current=modes.find(mode=>mode.id===value)!;
 const details=modeDetails[value];
 return <fieldset className="game-mode-picker"><legend>Game mode</legend>
  <StyledDropdown<ModeId> label="Game mode" value={value}
   options={modes.map(mode=>({value:mode.id,label:mode.title,description:mode.description,disabled:mode.disabled}))}
   onChange={onChange}/>
  <div className={'game-mode-preview'+(previewChoice?' game-mode-preview--scenario':'')}>
   {(value==='classic'||value==='citiesKnights')&&<span className="game-mode-map"><ModeMap/></span>}
   {previewChoice&&previewChoice.mode===value&&<span className="game-mode-map"><ScenarioMapPreview {...previewChoice}/></span>}
   <div className="game-mode-description">
    <b>{current.title}{value!=='classic'&&<em className="mode-experimental"> · Experimental</em>}</b>
    <small>{current.description}</small>
    <small className="game-mode-details">{details.players} · {details.complexity}</small>
    <small>{details.features}</small>
   </div>
  </div>
 </fieldset>;
}
