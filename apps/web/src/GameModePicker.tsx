import {createRiversWorld,createExplorationScenario,explorationView} from '@hexlands/engine';
import {DEV_TOOLS} from './buildInfo';
import {StyledDropdown} from './StyledDropdown';
import {generateWorld,axialToWorld,type TerrainId} from '@hexlands/world';
import {ISLAND_CROSSING,RULESET,createSeafarersWorldGeneration} from '@hexlands/content';

export type GameMode='classic'|'seafarers'|'citiesKnights'|'tradersBarbarians'|'explorersPirates';
type ModeId=GameMode|'tradersBarbarians';
const modes:{id:ModeId;title:string;description:string;disabled?:boolean}[]=[
 {id:'classic',title:'Classic',description:'Build and trade on one island.'},
 {id:'seafarers',title:'Seafarers',description:'Explore fog-covered islands, pirate shores and wonders.'},
 {id:'citiesKnights',title:'Cities & Knights',description:'Develop cities, trade commodities and defend the island.'},
 {id:'tradersBarbarians',title:'Traders & Barbarians',description:DEV_TOOLS?'Experimental · Rivers of Catan':'In development',disabled:!DEV_TOOLS},
 {id:'explorersPirates',title:'Explorers & Pirates',description:DEV_TOOLS?'Experimental · five scenarios':'In development',disabled:!DEV_TOOLS}
];
const islandWorld=generateWorld(42851,RULESET.world.defaultRadius,RULESET.generation);
const maritimeWorld=generateWorld(42851,ISLAND_CROSSING.radius,createSeafarersWorldGeneration(42851).generation);
const worlds={classic:islandWorld,citiesKnights:islandWorld,tradersBarbarians:createRiversWorld(42851),seafarers:maritimeWorld};

// Preview only the information visible at the start of Land Ho!
const expeditionPreview=explorationView(createExplorationScenario('landHo',42851,['p1','p2','p3']),'p1');
const expeditionTiles=[
 ...Object.values(expeditionPreview.board.known),
 ...expeditionPreview.board.unknownTileIds.map(id=>{
  const [q,r]=id.split(',').map(Number);
  return {id,q:q!,r:r!,terrainId:'lake' as const,unknown:true,numberToken:undefined};
 })
];
const colors:Record<TerrainId,string>={forest:'#548348',farmland:'#dbb653',mountain:'#84919a',clay:'#bd7955',pasture:'#9bb660',desert:'#d4ae70',lake:'#397fa4'};
const hex=(x:number,y:number,r:number)=>Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return `${x+r*Math.cos(a)},${y+r*Math.sin(a)}`;}).join(' ');
function TerrainMark({terrain}:{terrain:TerrainId}){
 switch(terrain){
  case 'forest':return <g fill="#29583a" stroke="#386644" strokeWidth=".035"><path d="M-.62 .29l.22-.59.22.59zM-.19 .15l.23-.68.23.68zM.16 .38l.22-.63.22.63z"/></g>;
  case 'mountain':return <g><path fill="#5d6c76" d="M-.65 .4l.4-.7.22.26.26-.55.43.99z"/><path fill="#c9d1cf" d="M.23-.59l-.19.4.2-.1.16.11zM-.25-.3l-.17.29.17-.08.12.06z"/></g>;
  case 'farmland':return <g stroke="#b1852d" strokeWidth=".075" strokeLinecap="round"><path d="M-.55 .31l.25-.58M-.27 .38l.25-.65M.02 .4l.24-.63M.3 .37l.23-.57"/></g>;
  case 'clay':return <g fill="#99573e"><path d="M-.58 .22l.26-.44.27.44zM-.12 .24l.25-.51.34.51zM.24 .36l.22-.35.2.35z"/></g>;
  case 'pasture':return <g fill="#e4e6bd"><ellipse cx="-.22" cy=".09" rx=".25" ry=".15"/><ellipse cx=".29" cy="-.12" rx=".22" ry=".14"/><circle cx="-.46" cy=".08" r=".07" fill="#4c5542"/><circle cx=".08" cy="-.12" r=".07" fill="#4c5542"/></g>;
  case 'desert':return <path d="M-.6 .2Q-.18-.3.18 .02T.64 .16Q.2 .35-.6 .2" fill="#bb9255"/>;
  case 'lake':return null;
 }
}
function ExpeditionMap(){
 const tiles=expeditionTiles.map(tile=>({...tile,position:axialToWorld(tile.q,tile.r)}));
 const minX=Math.min(...tiles.map(t=>t.position.x))-1, maxX=Math.max(...tiles.map(t=>t.position.x))+1;
 const minY=Math.min(...tiles.map(t=>-t.position.y))-1, maxY=Math.max(...tiles.map(t=>-t.position.y))+1;
 return <svg viewBox={`${minX} ${minY} ${maxX-minX} ${maxY-minY}`} role="img" aria-label="Land Ho! starting board with unexplored territory">
  {tiles.map(tile=><g key={tile.id} transform={`translate(${tile.position.x} ${-tile.position.y})`}>
   <polygon points={hex(0,0,1)} fill={'unknown' in tile?'#7899a4':colors[tile.terrainId]} stroke="#adc3b7" strokeWidth=".04"/>
   {'unknown' in tile?<path d="M-.55 0q.1-.25.32-.18q.15-.32.4-.1q.3-.1.39.19q.17.2-.13.3H-.4q-.23 0-.15-.21Z" fill="#c5d3d0"/>:<TerrainMark terrain={tile.terrainId}/>}
   {tile.numberToken&&<g transform="translate(0 .48)"><circle r=".18" fill="#f0dfaf"/><text textAnchor="middle" dominantBaseline="central" fontSize=".22" fontWeight="bold" fill="#4a3c29">{tile.numberToken}</text></g>}
  </g>)}
 </svg>;
}
function ModeMap({mode}:{mode:GameMode}){
 if(mode==='explorersPirates')return <ExpeditionMap/>;
 const world=worlds[mode],radius=world.radius+1,extent=radius*1.75+1;
 const ocean=[];
 for(let q=-radius;q<=radius;q++)for(let r=Math.max(-radius,-q-radius);r<=Math.min(radius,-q+radius);r++){
  if(world.tiles[`${q},${r}`])continue;
  const p=axialToWorld(q,r);ocean.push(<polygon key={`${q},${r}`} points={hex(p.x,-p.y,1)} fill="#397fa4" stroke="#397fa4" strokeWidth=".04"/>);
 }
 const shipTiles=Object.values(world.tiles).filter(tile=>tile.terrainId==='lake').slice(0,3);
 return <svg viewBox={`${-extent} ${-extent*.76} ${extent*2} ${extent*1.52}`} role="img" aria-label={mode==='seafarers'?'Illustrative maritime board preview':'Preview of a single island board'}>
  <g>{ocean}</g>
  {Object.values(world.tiles).map(tile=>{
   const p=axialToWorld(tile.q,tile.r);
   return <g key={tile.id} transform={`translate(${p.x} ${-p.y})`}>
    <polygon points={hex(0,0,1)} fill={colors[tile.terrainId]} stroke={tile.terrainId==='lake'?colors.lake:'#c2ad76'} strokeWidth=".035"/>
    <TerrainMark terrain={tile.terrainId}/>
    {tile.numberToken&&<g transform="translate(0 .48)"><circle r=".18" fill="#f0dfaf"/><text textAnchor="middle" dominantBaseline="central" fontSize=".22" fontWeight="bold" fill={tile.numberToken===6||tile.numberToken===8?'#a74635':'#4a3c29'}>{tile.numberToken}</text></g>}
   </g>;
  })}
  {(mode==='seafarers')&&shipTiles.map(tile=>{const p=axialToWorld(tile.q,tile.r);return <g key={tile.id} transform={`translate(${p.x} ${-p.y})`}><path d="M-.34 .17h.68l-.14 .16h-.4z" fill="#735035"/><path d="M0-.44v.58h-.32zM.06-.32l.25 .44H.06z" fill="#f2dfb7"/></g>})}
 </svg>;
}
export function GameModePicker({value,onChange}:{value:GameMode;onChange:(mode:GameMode)=>void}){
 const current=modes.find(mode=>mode.id===value)!;
 return <fieldset className="game-mode-picker"><legend>Game mode</legend>
  <StyledDropdown<ModeId> label="Game mode" value={value}
   options={modes.map(mode=>({value:mode.id,label:mode.title,description:mode.description,disabled:mode.disabled}))}
   onChange={onChange}/>
  <div className="game-mode-preview">
   <span className="game-mode-map"><ModeMap mode={value}/></span>
   <b>{current.title}{value!=='classic'&&<em className="mode-experimental"> · Experimental</em>}</b>
   <small>{current.description}</small>
  </div>
 </fieldset>;
}
