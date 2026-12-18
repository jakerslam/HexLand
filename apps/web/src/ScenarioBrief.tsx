import {useMemo} from 'react';
import {createGame,createExplorationScenario,explorationView,EXPLORATION_SCENARIOS,victoryTargetForPlayer,type ExplorationScenario} from '@hexlands/engine';
import {axialToWorld,type TerrainId} from '@hexlands/world';
import {SEAFARERS_PRESETS,type SeafarersModules,type SeafarersPreset} from '@hexlands/content';
import {TerrainMark} from './TerrainMark';

type TradersScenario='rivers'|'merchantTrains'|'caravans'|'fishing'|'barbarianAttack'|'tradersTrade';
export type ScenarioChoice=
 | {mode:'seafarers';scenario:SeafarersPreset;modules:SeafarersModules}
 | {mode:'tradersBarbarians';scenario:TradersScenario}
 | {mode:'explorersPirates';scenario:ExplorationScenario};
type Brief={description:string;features:string;complexity:'Introductory'|'Intermediate'|'Advanced'};
const sea:Record<SeafarersPreset,Brief>={
 newShores:{description:'Settle new shores across the water.',features:'Ships · overseas settlements',complexity:'Introductory'},
 fourIslands:{description:'Connect islands with shipping routes.',features:'Ships · island settlement',complexity:'Introductory'},
 throughDesert:{description:'Cross the desert to settle marked regions.',features:'Land routes · regional rewards',complexity:'Intermediate'},
 forgottenTribe:{description:'Collect discoveries and recover lost ports.',features:'Discovery tokens · ports',complexity:'Intermediate'},
 fogIslands:{description:'Reveal hidden islands as your network expands.',features:'Fog · discovery rewards',complexity:'Intermediate'},
 newWorld:{description:'Build on a seeded archipelago with separate home islands.',features:'Custom islands · overseas rewards',complexity:'Intermediate'},
 integrated:{description:'Explore the combined HexLand maritime rules.',features:'Ships · fog · gold · wonders',complexity:'Advanced'},
 maritime:{description:'Build shipping routes on an archipelago.',features:'Ships · overseas rewards',complexity:'Introductory'},
 exploration:{description:'Discover hidden territory and gold fields.',features:'Fog · gold · ships',complexity:'Intermediate'},
 officialWonders:{description:'Claim and complete monumental projects.',features:'Wonders · gold · ships',complexity:'Advanced'},
 wonders:{description:'Complete HexLand’s adapted wonder projects.',features:'Wonders · exploration',complexity:'Advanced'},
 cloth:{description:'Connect to villages and collect cloth.',features:'Neutral villages · cloth',complexity:'Advanced'},
 pirate:{description:'Convert ships and conquer pirate fortresses.',features:'Warships · fleet encounters',complexity:'Advanced'},
 custom:{description:'Play with your selected maritime rules.',features:'Custom configuration',complexity:'Intermediate'}
};
const traders:Record<TradersScenario,Brief>={
 rivers:{description:'Cross rivers with bridges and earn gold from nearby settlements.',features:'Rivers · bridges · wealth',complexity:'Intermediate'},
 merchantTrains:{description:'Extend merchant trains and earn rewards along their routes.',features:'Merchant trains · roads',complexity:'Intermediate'},
 caravans:{description:'Guide camel caravans outward from the oasis and earn points along their paths.',features:'Camels · voting · roads',complexity:'Intermediate'},
 fishing:{description:'Collect fish and spend them on special actions.',features:'Fishing grounds · fish tokens',complexity:'Intermediate'},
 barbarianAttack:{description:'Defend settlements against approaching barbarians.',features:'Invasion · defense',complexity:'Advanced'},
 tradersTrade:{description:'Deliver cargo by wagon to trading posts.',features:'Wagons · cargo · deliveries',complexity:'Advanced'}
};
const expeditions:Record<ExplorationScenario,Brief>={
 landHo:{description:'Sail into unknown waters and establish new settlements.',features:'Settlers · harbors · discovery',complexity:'Introductory'},
 pirateLairs:{description:'Send crews to capture pirate lairs and earn mission points.',features:'Crews · pirate lairs',complexity:'Intermediate'},
 fish:{description:'Discover shoals and deliver fish to the Council.',features:'Fishing · cargo · missions',complexity:'Advanced'},
 spices:{description:' Befriend spice villages and deliver their cargo.',features:'Spice trade · fishing · missions',complexity:'Advanced'},
 explorersPirates:{description:'Explore islands and pursue all three Council missions.',features:'Pirates · fish · spices',complexity:'Advanced'}
};
const colors:Record<TerrainId,string>={forest:'#548348',farmland:'#dbb653',mountain:'#84919a',clay:'#bd7955',pasture:'#9bb660',desert:'#d4ae70',lake:'#397fa4'};
type PreviewTile={id:string;q:number;r:number;terrainId:TerrainId;numberToken?:number;hidden?:boolean};
type PreviewBoard={tiles:PreviewTile[];riverCourses?:string[][];victoryTarget?:number;victoryNote?:string};
function generatePreview(choice:ScenarioChoice):PreviewBoard{
 if(choice.mode==='explorersPirates'){
  const view=explorationView(createExplorationScenario(choice.scenario,42851,['p1','p2','p3']),'p1');
  return {victoryTarget:EXPLORATION_SCENARIOS[choice.scenario].victory,tiles:[...Object.values(view.board.known),...view.board.unknownTileIds.map(id=>{
   const [q,r]=id.split(',').map(Number);return {id,q:q!,r:r!,terrainId:'lake' as const,hidden:true};
  })]};
 }
 const game=choice.mode==='seafarers'
  ?createGame({seed:42851,ruleset:'seafarers',seafarersPreset:choice.scenario,seafarersModules:choice.modules})
  :createGame({seed:42851,ruleset:'tradersBarbarians',tradersScenario:choice.scenario});
 const fog=game.expansion?.fogTiles??{};
 return {tiles:Object.values(game.world.tiles).map(t=>fog[t.id]?{id:t.id,q:t.q,r:t.r,terrainId:'lake',hidden:true}:t),riverCourses:game.rivers?.courses,
  victoryTarget:victoryTargetForPlayer(game,'p1'),victoryNote:game.naval?'Also conquer your fortress':
   game.expansion?.preset==='officialWonders'?'Complete a qualifying wonder':game.fishing?'The Old Boot can raise your target to 11':undefined};
}
const previewCache=new Map<string,PreviewBoard>();
function preview(choice:ScenarioChoice):PreviewBoard{
 const key=JSON.stringify(choice),cached=previewCache.get(key);
 if(cached)return cached;
 const board=generatePreview(choice);
 if(previewCache.size>=32)previewCache.delete(previewCache.keys().next().value!);
 previewCache.set(key,board);return board;
}
/** Text for the single mode preview, using the same seeded board as its map. */
export function scenarioSummary(props:ScenarioChoice){
 const brief=props.mode==='seafarers'?sea[props.scenario]:props.mode==='tradersBarbarians'?traders[props.scenario]:expeditions[props.scenario];
 const board=preview(props);
 const names:Record<string,string>={custom:'Custom',rivers:'Rivers of Catan',merchantTrains:'Merchant Trains',caravans:'The Caravans',fishing:'The Fishermen of Catan',barbarianAttack:'Barbarian Attack',tradersTrade:'Traders & Barbarians',landHo:'Land Ho!',pirateLairs:'Pirate Lairs',fish:'Fish for Catan',spices:'Spices for Catan',explorersPirates:'Explorers & Pirates'};
 const name=props.mode==='seafarers'?(props.scenario==='custom'?'Custom':SEAFARERS_PRESETS[props.scenario].label):names[props.scenario];
 return {...brief,name,description:brief.description.trim(),victoryTarget:board.victoryTarget,victoryNote:board.victoryNote};
}
export function BoardPreview({board:{tiles,riverCourses},label='Seeded scenario board preview'}:{board:PreviewBoard;label?:string}){
 const points=tiles.map(t=>({...t,p:axialToWorld(t.q,t.r)}));
 const minX=Math.min(...points.map(t=>t.p.x))-1,maxX=Math.max(...points.map(t=>t.p.x))+1;
 const minY=Math.min(...points.map(t=>-t.p.y))-1,maxY=Math.max(...points.map(t=>-t.p.y))+1;
 const hex=Array.from({length:6},(_,i)=>`${Math.cos(i*Math.PI/3)},${Math.sin(i*Math.PI/3)}`).join(' ');
 return <svg viewBox={`${minX} ${minY} ${maxX-minX} ${maxY-minY}`} role="img" aria-label={label}>
  {points.map(t=><g key={t.id} transform={`translate(${t.p.x} ${-t.p.y})`}>
   <polygon points={hex} fill={t.hidden?'#829ca4':colors[t.terrainId]} stroke="#a5bbad" strokeWidth=".04"/>
   {t.hidden?<path d="M-.55 0q.1-.25.32-.18q.15-.32.4-.1q.3-.1.39.19q.17.2-.13.3H-.4q-.23 0-.15-.21Z" fill="#c5d3d0"/>:<TerrainMark terrain={t.terrainId}/>}
   {t.numberToken&&<g transform="translate(0 .48)"><circle r=".18" fill="#f0dfaf"/><text textAnchor="middle" dominantBaseline="central" fontSize=".22" fontWeight="bold" fill={t.numberToken===6||t.numberToken===8?'#a74635':'#4a3c29'}>{t.numberToken}</text></g>}
  </g>)}
  {riverCourses?.map((course,i)=><polyline key={i} points={course.map(id=>{const t=points.find(p=>p.id===id);return t?`${t.p.x},${-t.p.y}`:'';}).join(' ')} fill="none" stroke="#245e82" strokeWidth=".24" strokeLinejoin="round" strokeLinecap="round"/>)}
 </svg>;
}
export function ScenarioMapPreview(props:ScenarioChoice){
 const modules=props.mode==='seafarers'?JSON.stringify(props.modules):'';
 const board=useMemo(()=>preview(props),[props.mode,props.scenario,modules]);
 return <BoardPreview board={board} label="Current mode board preview"/>;
}
export function ScenarioBrief(props:ScenarioChoice){
 const {mode,scenario}=props;
 const brief=mode==='seafarers'?sea[props.scenario]:mode==='tradersBarbarians'?traders[props.scenario]:expeditions[props.scenario];
 const modules=mode==='seafarers'?JSON.stringify(props.modules):'';
 // Only the selected scenario and its configuration affect this preview.
 const board=useMemo(()=>preview(props),[mode,scenario,modules]);
 return <aside className="scenario-brief">
  <div className="scenario-brief-map"><BoardPreview board={board}/></div>
  <div><p>{brief.description.trim()}</p><small>{brief.features}</small><small>{brief.complexity} · Seeded preview</small>
   {board.victoryTarget!==undefined&&<small>Victory target · {board.victoryTarget} points{board.victoryNote?' · '+board.victoryNote:''}</small>}</div>
 </aside>;
}
