import {useMemo,useState} from 'react';
import {createGame,createExplorationScenario,dispatchExpedition,explorationView,expeditionVictoryPoints,expeditionSetupTargets,EXPLORATION_SCENARIOS,
 type ExpeditionState,type ExpeditionCommand,type ExplorationScenario,type ExpeditionResource,type CargoLocation,type GameState} from '@hexlands/engine';
import {createWorldFromTiles,type HexTile} from '@hexlands/world';
import {WorldView} from '@hexlands/renderer';
import './exploration-test-table.css';

const resources:ExpeditionResource[]=['wood','brick','ore','wheat','wool'];
const players=['p1','p2','p3','p4'];
const names:Record<ExplorationScenario,string>={landHo:'Land Ho!',pirateLairs:'Pirate Lairs',fish:'Fish for Catan',spices:'Spices for Catan',explorersPirates:'Explorers & Pirates'};
type Action=Exclude<ExpeditionCommand['type'],'setupPlace'|'rollProduction'|'discard'|'placePirate'|'beginMovement'|'endTurn'>;
const buildActions:Action[]=['buildRoad','buildSettlement','buildHarbor','buildShip','buildSettler','buildCrew','tradeResource','buyResource','fastGold'];
const moveActions:Action[]=['move','finishShip','boost','transfer','swap','deploySettler','placeCrew','recoverCrew','rollFish','catchFish','deliverCargo','chasePirate'];

/** A read-only adapter for the existing world renderer. Its terrain is built
 * exclusively from the player projection, including featureless unknowns. */
function usePreviewWorld(state:ExpeditionState){
 const view=explorationView(state,state.activePlayerId);
 const key=JSON.stringify(view.board.known);
 const world=useMemo(()=>{
  const unknown:HexTile[]=view.board.unknownTileIds.map(id=>{
   const [q,r]=id.split(',').map(Number);return {id,q:q!,r:r!,terrainId:'lake',deposits:[]};
  });
  return createWorldFromTiles(0,[...Object.values(view.board.known),...unknown]);
 // The board's known tile set changes only on discovery.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[key]);
 const base=useMemo(()=>createGame({seed:1,preview:true,players:players.slice(0,view.players.length).map(name=>({name,controller:'human' as const}))}),[view.players.length]);
 const renderState:GameState={...base,world,phase:'playing',turnStep:'actions',activePlayerIndex:view.players.indexOf(view.activePlayerId),
  robberTileId:'',ports:[],structures:Object.fromEntries([
   ...Object.values(view.settlements).map(s=>[s.nodeId,{id:s.nodeId,nodeId:s.nodeId,ownerId:s.ownerId,level:1 as const}]),
   ...Object.values(view.harbors).map(s=>[s.nodeId,{id:s.id,nodeId:s.nodeId,ownerId:s.ownerId,level:2 as const}])
  ]),roads:Object.fromEntries(Object.entries(view.roads).map(([id,ownerId])=>[id,{id,connectionId:id,ownerId}])),
  expansion:{id:'seafarers-world-v1',ships:Object.fromEntries(Object.values(view.ships).map(s=>[s.routeId,{connectionId:s.routeId,ownerId:s.ownerId,builtTurn:0}])),
   pirateTileId:view.pirateTileId??'',awardedIslands:{},fogTiles:Object.fromEntries(view.board.unknownTileIds.map(id=>[id,world.tiles[id]!]))}
 };
 return {view,renderState};
}

export function ExplorationTestTable({onBack}:{onBack:()=>void}){
 const [scenario,setScenario]=useState<ExplorationScenario>('landHo'),[seed,setSeed]=useState(42);
 const [state,setState]=useState(()=>createExplorationScenario('landHo',42,players));
 const [action,setAction]=useState<Action>('move'),[target,setTarget]=useState(''),[ship,setShip]=useState(''),[cargo,setCargo]=useState('');
 const [location,setLocation]=useState<'ship'|'harbor'>('ship'),[locationId,setLocationId]=useState('');
 const [give,setGive]=useState<ExpeditionResource>('wood'),[receive,setReceive]=useState<ExpeditionResource|'gold'>('gold');
 const [discard,setDiscard]=useState<Record<ExpeditionResource,number>>({wood:0,brick:0,ore:0,wheat:0,wool:0});
 const [victim,setVictim]=useState(''),[message,setMessage]=useState('Choose a starting intersection to begin.');
 const {view,renderState}=usePreviewWorld(state),pid=state.activePlayerId;
 const reset=()=>{setState(createExplorationScenario(scenario,seed,players));setTarget('');setShip('');setCargo('');setMessage('New test table created.');};
 const submit=(command:ExpeditionCommand)=>{
  const result=dispatchExpedition(state,command);
  if(!result.ok){setMessage(result.reason);return;}
  setState(result.state);setTarget('');setMessage(result.state.winnerId?`${result.state.winnerId} wins.`:'Action completed.');
 };
 const setup=state.setup?.queue[state.setup.index];
 const effectiveAction=state.phase==='tradeBuild'?(buildActions.includes(action)?action:'buildRoad'):
  (moveActions.includes(action)?action:'move');
 const targetKind=state.phase==='setup'?(setup?.kind==='road'||setup?.kind==='ship'?'route':'node'):
  ['move','buildShip','buildRoad','deploySettler','chasePirate'].includes(effectiveAction)?(effectiveAction==='deploySettler'?'node':effectiveAction==='chasePirate'?'tile':'route'):
  ['buildHarbor','buildSettlement'].includes(effectiveAction)?'node':
  ['placeCrew','recoverCrew','catchFish'].includes(effectiveAction)?'tile':'none';
 const targets=targetKind==='route'?Object.keys(view.board.routes):
  targetKind==='node'?Object.keys(view.board.corners):
  targetKind==='tile'?Object.keys(view.board.known):[];
 const filteredTargets=state.phase==='setup'?expeditionSetupTargets(state):targets;
 const hints=state.phase==='setup'?filteredTargets.map(id=>({id,anchor:setup?.kind==='road'||setup?.kind==='ship'?
   {type:'connection' as const,connectionId:id}:{type:'node' as const,nodeId:id},radius:.22,color:'#ffe36c',pulse:false})): [];
 const ownedShips=Object.values(view.ships).filter(s=>s.ownerId===pid);
 const ownedCargo=Object.values(view.cargo).filter(c=>c.ownerId===pid);
 const ownedHarbors=Object.values(view.harbors).filter(h=>h.ownerId===pid);
 const selectedShip=ownedShips.some(s=>s.id===ship)?ship:ownedShips[0]?.id??'';
 const selectedCargo=ownedCargo.some(c=>c.id===cargo)?cargo:ownedCargo[0]?.id??'';
 const selectedLocation:CargoLocation={kind:location,id:locationId||(location==='ship'?selectedShip:ownedHarbors[0]?.id??'')};
 const run=()=>{
  if(state.phase==='setup'&&setup){submit({type:'setupPlace',playerId:pid,kind:setup.kind,targetId:target});return;}
  const c=(value:Omit<ExpeditionCommand,'playerId'>)=>submit({...value,playerId:pid} as ExpeditionCommand);
  if(state.phase==='awaitRoll'){c({type:'rollProduction'});return;}
  if(state.phase==='discard'){c({type:'discard',resources:discard} as Omit<ExpeditionCommand,'playerId'>);return;}
  if(state.phase==='placePirate'){c({type:'placePirate',tileId:target,victimId:victim||undefined} as Omit<ExpeditionCommand,'playerId'>);return;}
  switch(effectiveAction){
   case 'move':c({type:'move',shipId:selectedShip,routeId:target} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'finishShip':case 'boost':c({type:effectiveAction,shipId:selectedShip} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'buildRoad':case 'buildShip':c({type:effectiveAction,routeId:target} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'buildHarbor':case 'buildSettlement':c({type:effectiveAction,nodeId:target} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'buildSettler':case 'buildCrew':c({type:effectiveAction,at:selectedLocation} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'transfer':c({type:'transfer',cargoId:selectedCargo,to:selectedLocation} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'swap':c({type:'swap',shipId:selectedShip,harborId:locationId||ownedHarbors[0]?.id} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'deploySettler':c({type:'deploySettler',shipId:selectedShip,nodeId:target} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'placeCrew':c({type:'placeCrew',cargoId:selectedCargo,tileId:target} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'recoverCrew':case 'catchFish':c({type:effectiveAction,shipId:selectedShip,tileId:target} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'deliverCargo':c({type:'deliverCargo',cargoId:selectedCargo} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'chasePirate':c({type:'chasePirate',shipId:selectedShip,tileId:target,victimId:victim||undefined} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'rollFish':c({type:'rollFish'});break;
   case 'buyResource':c({type:'buyResource',resource:give} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'tradeResource':c({type:'tradeResource',give,receive} as Omit<ExpeditionCommand,'playerId'>);break;
   case 'fastGold':c({type:'fastGold',give} as Omit<ExpeditionCommand,'playerId'>);break;
  }
 };
 const isTurnPhase=state.phase==='tradeBuild'||state.phase==='movement';
 const actions=state.phase==='tradeBuild'?buildActions:moveActions;
 const needsLocation=isTurnPhase&&['buildSettler','buildCrew','transfer','swap'].includes(effectiveAction);
 return <main className="exploration-test-table">
  <section className="exploration-map"><WorldView state={renderState} mode={state.phase==='placePirate'?'selectTile':targetKind==='route'?'selectRoute':targetKind==='node'?'selectNode':targetKind==='tile'?'selectTile':'inspect'} forestOptions={{cameraRotation:90}} hintPulses={hints} showPlacementOptions={false} showRobber={false} showCompass={false} showPortIndicators={false}
   onPick={(kind,id)=>{if(kind==='node'||kind==='connection'||kind==='tile')setTarget(id);}}/></section>
  <aside className="exploration-controls">
   <header><button onClick={onBack}>Back</button><h2>Exploration test table</h2></header>
   <p>Development hot-seat prototype. Harbor models and ship stacking use temporary renderer representations.</p>
   <label>Scenario<select value={scenario} onChange={e=>setScenario(e.target.value as ExplorationScenario)}>
    {Object.entries(names).map(([id,name])=><option key={id} value={id}>{name}</option>)}
   </select></label>
   <label>Seed<input type="number" value={seed} onChange={e=>setSeed(Number(e.target.value))}/></label>
   <button onClick={reset}>Restart scenario</button>
   <hr/>
   <b>{pid} · {state.phase}</b>
   <p>{state.players.map(p=>`${p}: ${expeditionVictoryPoints(state,p)} VP`).join(' · ')} / {EXPLORATION_SCENARIOS[state.scenario].victory}</p>
   <p>Gold {view.ownWallet?.gold} · {resources.map(r=>`${r} ${view.ownWallet?.resources[r]}`).join(' · ')}</p>
   {state.phase==='setup'&&<p>Place your {setup?.kind} on the map or select a target below.</p>}
   {isTurnPhase&&<label>Action<select value={effectiveAction} onChange={e=>{setAction(e.target.value as Action);setTarget('');}}>
    {actions.map(a=><option key={a}>{a}</option>)}</select></label>}
   {state.phase==='movement'&&<button onClick={()=>submit({type:'endTurn',playerId:pid})}>End turn</button>}
   {state.phase==='tradeBuild'&&<button onClick={()=>submit({type:'beginMovement',playerId:pid})}>Begin movement</button>}
   {state.phase==='discard'&&<><p>Discard for {Object.keys(state.pendingDiscards)[0]}</p>
    {resources.map(r=><label key={r}>{r}<input type="number" min="0" value={discard[r]} onChange={e=>setDiscard({...discard,[r]:Number(e.target.value)})}/></label>)}</>}
   {(isTurnPhase||state.phase==='placePirate')&&<label>Ship<select value={selectedShip} onChange={e=>setShip(e.target.value)}>
    <option value="">Choose</option>{ownedShips.map(s=><option key={s.id} value={s.id}>{s.id} · {s.moved} moved</option>)}</select></label>}
   {isTurnPhase&&<label>Cargo<select value={selectedCargo} onChange={e=>setCargo(e.target.value)}>
    <option value="">Choose</option>{ownedCargo.map(c=><option key={c.id} value={c.id}>{c.id} · {c.kind} · {c.location.id}</option>)}</select></label>}
   {needsLocation&&<><label>Location type<select value={location} onChange={e=>{setLocation(e.target.value as 'ship'|'harbor');setLocationId('');}}>
    <option value="ship">Ship</option><option value="harbor">Harbor</option></select></label>
    <label>Location<select value={selectedLocation.id} onChange={e=>setLocationId(e.target.value)}>
     {(location==='ship'?ownedShips:ownedHarbors).map(s=><option key={s.id}>{s.id}</option>)}</select></label></>}
   {isTurnPhase&&['buyResource','tradeResource','fastGold'].includes(effectiveAction)&&<label>Resource<select value={give} onChange={e=>setGive(e.target.value as ExpeditionResource)}>{resources.map(r=><option key={r}>{r}</option>)}</select></label>}
   {effectiveAction==='tradeResource'&&state.phase==='tradeBuild'&&<label>Receive<select value={receive} onChange={e=>setReceive(e.target.value as typeof receive)}>{[...resources,'gold'].map(r=><option key={r}>{r}</option>)}</select></label>}
   {(targetKind!=='none'&&isTurnPhase||state.phase==='setup'||state.phase==='placePirate')&&<label>Target<select value={target} onChange={e=>setTarget(e.target.value)}>
    <option value="">Pick on map or select</option>{(state.phase==='placePirate'?view.pirateSeaTileIds:filteredTargets).map(id=><option key={id} value={id}>{id}</option>)}</select></label>}
   {(state.phase==='placePirate'||effectiveAction==='chasePirate'&&state.phase==='movement')&&<label>Steal from<select value={victim} onChange={e=>setVictim(e.target.value)}>
    <option value="">No theft</option>{state.players.filter(p=>p!==pid).map(p=><option key={p}>{p}</option>)}</select></label>}
   {state.phase==='discard'?<button onClick={()=>submit({type:'discard',playerId:Object.keys(state.pendingDiscards)[0]!,resources:discard})}>Discard</button>:
    state.phase!=='finished'&&<button onClick={run}>{state.phase==='awaitRoll'?'Roll dice':state.phase==='setup'?'Place '+setup?.kind:state.phase==='placePirate'?'Place pirate':'Perform action'}</button>}
   <p role="status">{message}</p>
  </aside>
 </main>;
}
