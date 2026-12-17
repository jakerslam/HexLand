import {useMemo,useState} from 'react';
import {CITIES_SCENARIOS,createCitiesScenario,dispatch,legalActions,citiesDecisionActions,type CitiesScenario,type GameCommand} from '@hexlands/engine';
import {WorldView} from '@hexlands/renderer';
import {CitiesKnightsPanel} from './CitiesKnightsPanel';
import {CitiesArchitectureStudio} from './CitiesArchitectureStudio';

export function CitiesKnightsStudio({onBack}:{onBack:()=>void}){
 const [architecture,setArchitecture]=useState(false);
 const [scenario,setScenario]=useState<CitiesScenario>('Commodity production'),[seed,setSeed]=useState(42851);
 const [game,setGame]=useState(()=>createCitiesScenario('Commodity production')),[panel,setPanel]=useState(false),[error,setError]=useState('');
 const playerId=game.players[game.activePlayerIndex]!.id,decision=game.citiesKnights!.decisions[0];
 const actions=useMemo(()=>decision?citiesDecisionActions(game,decision.playerId):legalActions(game,playerId),[game,playerId,decision]);
 const featured:Record<CitiesScenario,GameCommand['type'][]>={
  'Commodity production':['rollDice'],'City improvements':['improveCity'],'Knight recruitment':['recruitKnight'],
  'Knight activation':['activateKnight'],'Knight promotion':['promoteKnight'],'Knight movement':['moveKnight'],
  'Knight displacement':['moveKnight','retreatKnight'],'Robber eviction':['chaseRobber','moveRobber'],
  'Barbarian advancement':['rollDice'],'Successful defense':['rollDice','chooseReward'],'Failed defense':['rollDice','choosePillage'],
  'City downgrade':['rollDice','choosePillage'],'City walls':['buildWall'],'Metropolis construction':['improveCity'],
  'Merchant placement':['playProgress'],'Progress cards':['playProgress']
 };
 const visible=actions.filter(a=>featured[scenario].includes(a.type));
 const run=(command:GameCommand)=>{const result=dispatch(game,command);if(result.ok){setGame(result.state);setError('');}else setError(result.reason);};
 const reset=(name:CitiesScenario,nextSeed:number)=>{setScenario(name);setGame(createCitiesScenario(name,nextSeed));setError('');};
 if(architecture)return <CitiesArchitectureStudio onBack={()=>setArchitecture(false)}/>;
 return <main className="ck-studio">
 <header><button onClick={onBack}>‹ Art Studio</button><h2>Cities & Knights Studio</h2><button onClick={()=>setArchitecture(true)}>Architecture library</button><button onClick={()=>setPanel(true)}>Open development panel</button></header>
 <div className="ck-studio-body"><aside><label>Scenario<select value={scenario} onChange={e=>reset(e.target.value as CitiesScenario,seed)}>{CITIES_SCENARIOS.map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Seed<input type="number" value={seed} onChange={e=>setSeed(Number(e.target.value)||0)}/></label>
 <button onClick={()=>reset(scenario,seed)}>Reset scene</button>
 <h3>Engine actions</h3><p>Commands use the same validation as a match.</p>
 {error&&<p role="alert">{error}</p>}
 <div className="ck-studio-actions">{visible.slice(0,100).map((a,i)=><button key={i} onClick={()=>run(a)}>{a.type} {'nodeId' in a?a.nodeId:'knightId' in a?a.knightId:'track' in a?a.track:''}</button>)}</div>
 <p>Barbarian position {game.citiesKnights!.barbarianPosition}/7 · Round {game.round}</p>
 </aside><section className="ck-studio-world"><WorldView state={game} mode="inspect" onPick={()=>{}} showRobber={game.citiesKnights!.firstInvasion}/></section></div>
 <CitiesKnightsPanel key={decision?.playerId??playerId} game={game} playerId={decision?.playerId??playerId} open={panel} onClose={()=>setPanel(false)} onCommand={run}/>
 </main>;
}
