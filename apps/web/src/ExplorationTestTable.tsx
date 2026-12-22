import {ambientTourLocations} from './ambientTour';
import {AmbientControls,useAmbientView} from './AmbientView';
import {ExpeditionMatchSummary} from './MatchSummary';
import {createSerialSaveQueue} from './serialSaveQueue';
import {GameHudHeader} from './GameHudHeader';
import {resolveWorldAction,type WorldActionDescriptor,type WorldTargetKind} from './worldInteraction';
import {GameBuildDrawer} from './GameBuildDrawer';
import {ConstructionTool} from './ConstructionTool';
import {LazyBuildingModelPreview,LazyRoadModelPreview} from './LazyPresentation';
import {useEffect,useMemo,useRef,useState} from 'react';
import {createGame,createExplorationScenario,dispatchExpedition,explorationView,expeditionVictoryPoints,expeditionSetupTargets,EXPLORATION_SCENARIOS,EXPEDITION_COSTS,EXPEDITION_SHIP_CAPACITY,expeditionCargoSize,expeditionMovementAllowance,expeditionSailingPaths,
 type ExpeditionState,type ExpeditionReplay,type ExpeditionCommand,type ExplorationScenario,type ExpeditionResource,type CargoLocation,type GameState} from '@hexlands/engine';
import {usePreviewWorld} from './expeditionPreviewWorld';
import {WorldView,type ForestRenderStats} from '@hexlands/renderer';
import {stepExpeditionAI} from '@hexlands/ai';
import './exploration-test-table.css';
import {playGameSound,updateAtmosphereMusic} from './audio';
import {HudNavigationIcon} from './HudNavigationIcon';
import {BuildingUpgradePopup} from './BuildingUpgradePopup';
import {ExpeditionManual} from './ExpeditionManual';
import {StyledDropdown} from './StyledDropdown';
import {ResourceIcon} from './ResourceIcon';
import {InterfaceIcon} from './InterfaceIcon';
import {PlayerStandings,ResourceReadouts,SpecialResourceReadout} from './StandardGameHud';
import {expeditionGuidance} from './contextualGuidance';
import {GuidancePrompt} from './GuidancePrompt';
import {DieFace} from './DieFace';
import type {ExpeditionProfile} from './gameSaves';
import type {UserSettings} from './App';

function ExpeditionSelect<T extends string>({label,value,options,onChange}:{
 label:string;value:T;options:readonly {value:T;label:string;disabled?:boolean}[];onChange:(value:T)=>void;
}){
 return <div className="expedition-select"><span>{label}</span>
  <StyledDropdown label={label} value={value} options={options} onChange={onChange}/>
 </div>;
}
const selectOptions=<T extends string>(values:readonly T[])=>values.map(value=>({value,label:value}));

const resources:ExpeditionResource[]=['wood','brick','ore','wheat','wool'];
const players=['p1','p2','p3','p4'];
const names:Record<ExplorationScenario,string>={landHo:'Land Ho!',pirateLairs:'Pirate Lairs',fish:'Fish for Catan',spices:'Spices for Catan',explorersPirates:'Explorers & Pirates'};
type Action=Exclude<ExpeditionCommand['type'],'setupPlace'|'rollProduction'|'discard'|'placePirate'|'beginMovement'|'endTurn'|'offerTrade'|'respondTrade'|'cancelTrade'>;
const actionLabels:Record<Action,string>={
 buildRoad:'Build road',buildSettlement:'Build settlement',buildHarbor:'Build harbor',
 buildShip:'Build ship',buildSettler:'Recruit settler',buildCrew:'Recruit crew',
 tradeResource:'Trade resources',buyResource:'Buy resource with gold',fastGold:'Use fast gold',
 move:'Move ship',finishShip:'Finish sailing',boost:'Increase speed',transfer:'Transfer cargo',
 swap:'Swap cargo',deploySettler:'Establish settlement',placeCrew:'Deploy crew',
 recoverCrew:'Recover crew',rollFish:'Roll for fish',catchFish:'Catch fish',
 deliverCargo:'Deliver cargo',chasePirate:'Chase pirate'
};
const phaseLabels:Record<ExpeditionState['phase'],string>={
 setup:'Setup',awaitRoll:'Production',discard:'Discard resources',placePirate:'Place pirate',
 tradeBuild:'Trade and build',movement:'Sailing',finished:'Game finished'
};
const buildActions:Action[]=['buildRoad','buildSettlement','buildHarbor','buildShip','buildSettler','buildCrew','tradeResource','buyResource','fastGold'];
const moveActions:Action[]=['move','finishShip','boost','transfer','swap','deploySettler','placeCrew','recoverCrew','rollFish','catchFish','deliverCargo','chasePirate'];
const sharedBuildActions=['buildRoad','buildSettlement','buildHarbor','buildShip'] as const;
const sharedBuildLabels={buildRoad:'Road',buildSettlement:'Settlement',buildHarbor:'Harbor',buildShip:'Ship'};
const constructionCosts:Partial<Record<Action,Partial<Record<ExpeditionResource,number>>>>={
 buildRoad:EXPEDITION_COSTS.road,buildSettlement:EXPEDITION_COSTS.settlement,buildHarbor:EXPEDITION_COSTS.harbor,
 buildShip:EXPEDITION_COSTS.ship,buildSettler:EXPEDITION_COSTS.settlement,buildCrew:EXPEDITION_COSTS.crew
};


export function ExplorationTestTable({onBack,onRematch,onSettings,onStateChange,settings,ambientView,onAmbientSettings,initialState,onSave,profiles,initialReplay,dismissedGuidance,onDismissGuidance}:{
 dismissedGuidance?:ReadonlySet<string>;onDismissGuidance?:(id:string)=>void;onBack:()=>void;onRematch?:()=>void;onSettings?:()=>void;onStateChange?:(state:ExpeditionState)=>void;settings?:UserSettings;ambientView?:ReturnType<typeof useAmbientView>;onAmbientSettings?:(patch:Partial<UserSettings>)=>void;profiles?:ExpeditionProfile[];initialReplay?:ExpeditionReplay;initialState?:ExpeditionState;onSave?:(state:ExpeditionState,replay?:ExpeditionReplay)=>Promise<void>;
}){
 const localAmbient=useAmbientView();
 const ambient=ambientView??localAmbient;
 const playing=!!initialState;
 const [scenario,setScenario]=useState<ExplorationScenario>(initialState?.scenario??'landHo'),[seed,setSeed]=useState(42);
 const [state,setState]=useState(()=>initialState??createExplorationScenario('landHo',42,players));
 useEffect(()=>{onStateChange?.(state);},[state,onStateChange]);
 const replayRef=useRef<ExpeditionReplay|undefined>(initialReplay?structuredClone(initialReplay):undefined);
 const record=(command:ExpeditionCommand)=>{replayRef.current?.commands.push(structuredClone(command));};
 const saveHandler=useRef(onSave);
 saveHandler.current=onSave;
 const saveQueue=useRef(createSerialSaveQueue());
 const saveSnapshot=(snapshot:ExpeditionState,replay:ExpeditionReplay|undefined)=>{
  const handler=saveHandler.current;
  return saveQueue.current(async()=>{await handler?.(snapshot,replay);});
 };
 const currentReplay=()=>replayRef.current?structuredClone(replayRef.current):undefined;
 const [saveStatus,setSaveStatus]=useState('');
 const [manualOpen,setManualOpen]=useState(false);
 const [resultsDismissed,setResultsDismissed]=useState(false);
 const exportReplay=()=>{
  if(!replayRef.current)return;
  if(!window.confirm('Full replays include hidden game information. Only share with people you trust. Export this replay?'))return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(replayRef.current)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='hexland-expedition-replay.json';link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const rematch=async()=>{
  try{await saveSnapshot(state,currentReplay());onRematch?.();}
  catch{setMessage('Unable to save game.');}
 };
 const leave=async()=>{if(playing){try{await saveSnapshot(state,currentReplay());}catch{setMessage('Unable to save game.');return;}}onBack();};
 const [controlsOpen,setControlsOpen]=useState(()=>!initialState&&window.innerWidth>760);
 const [buildOpen,setBuildOpen]=useState(false),[targeting,setTargeting]=useState(false);
 const [hoveredRoute,setHoveredRoute]=useState<string|null>(null);
 const [panel,setPanel]=useState<'voyage'|'trade'|'recruit'>('voyage');
 const [playersOpen,setPlayersOpen]=useState(false);
 const [diceNudge,setDiceNudge]=useState(0),[diceRolling,setDiceRolling]=useState(false);
 const lastRollKey=useRef(state.lastDice?String(state.turnNumber)+':'+state.lastDice.join(','):'');
 useEffect(()=>{
  const key=state.lastDice?String(state.turnNumber)+':'+state.lastDice.join(','):'';
  if(key===lastRollKey.current)return;
  lastRollKey.current=key;
  if(!key)return;
  setDiceRolling(true);
  const timer=window.setTimeout(()=>setDiceRolling(false),780);
  return()=>window.clearTimeout(timer);
 },[state.lastDice,state.turnNumber]);
 useEffect(()=>{
  if(playing&&(state.phase==='discard'||state.pendingTrade))setControlsOpen(true);
 },[playing,state.phase,state.pendingTrade]);
 useEffect(()=>{
  if(!playing)return;
  let cancelled=false,submitted=false;
  // Capture the replay alongside this immutable state, before another command can append.
  const replay=currentReplay();
  const persist=()=>{
   if(submitted)return;
   submitted=true;
   void saveSnapshot(state,replay).then(()=>{if(!cancelled)setSaveStatus('Saved');}).catch(()=>{
    if(!cancelled)setSaveStatus('Save failed');
   });
  };
  const timer=window.setTimeout(persist,350);
  window.addEventListener('pagehide',persist);
  return()=>{window.clearTimeout(timer);persist();cancelled=true;window.removeEventListener('pagehide',persist);};
 },[playing,state]);
 const [selectingShip,setSelectingShip]=useState(false),[inspectedShipId,setInspectedShipId]=useState<string|null>(null);
 const [action,setAction]=useState<Action>('move'),[target,setTarget]=useState(''),[ship,setShip]=useState(''),[cargo,setCargo]=useState('');
 const [location,setLocation]=useState<'ship'|'harbor'>('ship'),[locationId,setLocationId]=useState('');
 const [give,setGive]=useState<ExpeditionResource>('wood'),[receive,setReceive]=useState<ExpeditionResource|'gold'>('gold');
 const [discard,setDiscard]=useState<Record<ExpeditionResource,number>>({wood:0,brick:0,ore:0,wheat:0,wool:0});
 const [victim,setVictim]=useState(''),[message,setMessage]=useState(initialState?'':'Choose a starting intersection to begin.');
 useEffect(()=>{
  if(!playing||!message)return;
  const timer=window.setTimeout(()=>setMessage(''),4500);
  return()=>window.clearTimeout(timer);
 },[playing,message]);
 const [computerOpponents,setComputerOpponents]=useState(true);
 const [stressCount,setStressCount]=useState(0),[stressTick,setStressTick]=useState(0);
 const [stressStats,setStressStats]=useState<ForestRenderStats|null>(null);
 const [tradeTo,setTradeTo]=useState('p2'),[tradeGive,setTradeGive]=useState<ExpeditionResource|'gold'>('wood');
 const [tradeReceive,setTradeReceive]=useState<ExpeditionResource|'gold'>('brick');
 const [tradeGiveCount,setTradeGiveCount]=useState(1),[tradeReceiveCount,setTradeReceiveCount]=useState(1);
 const pid=state.pendingTrade?.to??(state.phase==='discard'?Object.keys(state.pendingDiscards)[0]!:state.activePlayerId);
 const isHuman=(id:string)=>profiles?.[state.players.indexOf(id)]?.controller
  ?profiles[state.players.indexOf(id)]!.controller==='human':id==='p1';
 const humanTurn=isHuman(pid);
 useEffect(()=>{setSelectingShip(false);setInspectedShipId(null);setTargeting(false);setBuildOpen(false);},[pid,state.phase]);
 const viewer=humanTurn?pid:state.players.find(isHuman)??'spectator';
 const {view,renderState,harborRotations}=usePreviewWorld(state,viewer,profiles);
 const stressPaths=useMemo(()=>{
  if(!stressCount)return [];
  const sea=Object.values(view.board.routes).filter(r=>r.tiles.length===1||r.tiles.some(t=>view.board.known[t]?.terrainId==='lake'));
  const neighbors=new Map(sea.map(r=>[r.id,sea.filter(other=>other.id!==r.id&&other.ends.some(n=>r.ends.includes(n))).map(other=>other.id).sort()]));
  const sorted=sea.map(r=>r.id).sort();
  return Array.from({length:stressCount},(_,i)=>{
   const path=[sorted[(i*17)%sorted.length]!];
   for(let j=1;j<16;j++){
    const options=neighbors.get(path[j-1]!)??[],forward=options.filter(r=>r!==path[j-2]);
    const choices=forward.length?forward:options;
    path.push(choices.length?choices[(i*7+j*3)%choices.length]!:path[j-1]!);
   }
   return path;
  });
 // Only recompute when the visible board changes.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[stressCount,JSON.stringify(view.board.known)]);
 useEffect(()=>{
  if(!stressCount)return;
  const timer=window.setInterval(()=>setStressTick(t=>t+1),900);
  return ()=>window.clearInterval(timer);
 },[stressCount]);
 const stressShips=stressPaths.map((path,i)=>({id:'stress:'+i,ownerId:players[i%players.length]!,routeId:path[(stressTick+i)%path.length]!}));
 const renderedShips=stressCount?stressShips:Object.values(view.ships);

 useEffect(()=>{
  if(ambient.active||!computerOpponents||humanTurn||state.phase==='finished')return;
  const timer=window.setTimeout(()=>{
   let next=state,steps=0;
   while(steps<80&&next.phase!=='finished'){
    const actor=next.pendingTrade?.to??(next.phase==='discard'?Object.keys(next.pendingDiscards)[0]:next.activePlayerId);
    if(isHuman(actor))break;
    const result=stepExpeditionAI(next);
    if(result.error){setComputerOpponents(false);setMessage(result.error);break;}
    if(result.command)record(result.command);next=result.state;steps++;
   }
   setState(next);setTarget('');if(steps)setMessage('');
  },250);
  return ()=>window.clearTimeout(timer);
 },[ambient.active,computerOpponents,humanTurn,pid,state,profiles]);
 const reset=()=>{setState(createExplorationScenario(scenario,seed,players));setTarget('');setShip('');setCargo('');setMessage('New test table created.');};
 const submit=(command:ExpeditionCommand)=>{
  if(ambient.active)return false;
  const result=dispatchExpedition(state,command);
  if(!result.ok){setMessage(result.reason);return false;}
  if(result.state.winnerId)playGameSound(isHuman(result.state.winnerId)?'victory':'defeat');
  else if(command.type==='rollProduction'||command.type==='rollFish')playGameSound('dice');
  else if(command.type.startsWith('build')||command.type==='deploySettler')playGameSound('build');
  else if(command.type==='tradeResource'||command.type==='deliverCargo')playGameSound('trade');
  record(command);setState(result.state);setTarget('');setMessage(result.state.winnerId?`${result.state.winnerId} wins.`:'');
  return true;
 };
 const runComputer=(wholeTurn:boolean)=>{
  let next=state,steps=0;
  const turn=state.turnNumber,phase=state.phase;
  do{
   const result=stepExpeditionAI(next);
   if(result.error){setMessage(result.error);break;}
   if(result.command)record(result.command);next=result.state;steps++;
  }while(wholeTurn&&steps<80&&next.phase!=='finished'&&next.turnNumber===turn&&phase!=='setup');
  setState(next);setTarget('');if(steps)setMessage(`Computer completed ${steps} action(s).`);
 };
 const setup=state.setup?.queue[state.setup.index];
 const effectiveAction=state.phase==='tradeBuild'?(buildActions.includes(action)?action:'buildRoad'):
  (moveActions.includes(action)?action:'move');
 const targetKind=state.phase==='placePirate'?'tile':state.phase==='setup'?(setup?.kind==='road'||setup?.kind==='ship'?'route':'node'):
  state.phase!=='tradeBuild'&&state.phase!=='movement'?'none':
  ['move','buildShip','buildRoad','deploySettler','chasePirate'].includes(effectiveAction)?(effectiveAction==='deploySettler'?'node':effectiveAction==='chasePirate'?'tile':'route'):
  ['buildHarbor','buildSettlement'].includes(effectiveAction)?'node':
  ['placeCrew','recoverCrew','catchFish'].includes(effectiveAction)?'tile':'none';
 const ownedShips=Object.values(view.ships).filter(s=>s.ownerId===pid);
 const ownedCargo=Object.values(view.cargo).filter(c=>c.ownerId===pid);
 const ownedHarbors=Object.values(view.harbors).filter(h=>h.ownerId===pid);
 const selectedShip=ownedShips.some(s=>s.id===ship)?ship:ownedShips[0]?.id??'';
 const selectedCargo=ownedCargo.some(c=>c.id===cargo)?cargo:ownedCargo[0]?.id??'';
 const selectedLocation:CargoLocation={kind:location,id:locationId||(location==='ship'?selectedShip:ownedHarbors[0]?.id??'')};
 const constructionCost=state.phase==='tradeBuild'?constructionCosts[effectiveAction]:undefined;
 const missingCost=constructionCost?resources.filter(r=>(constructionCost[r]??0)>(view.ownWallet?.resources[r]??0)):[];
 const sailingPaths=useMemo(()=>{
  const vessel=view.ships[selectedShip];
  return vessel?expeditionSailingPaths(view,vessel,expeditionMovementAllowance(state,vessel)-vessel.moved):{};
 },[view,selectedShip,state]);
 const targetCommand=(id:string,preview=false):ExpeditionCommand|undefined=>{
  const eligible=view.pirateVictimsByTile[id]??[];
  const selectedVictim=eligible.includes(victim)?victim:preview?eligible[0]:undefined;
  if(state.phase==='setup'&&setup)return {type:'setupPlace',playerId:pid,kind:setup.kind,targetId:id};
  if(state.phase==='placePirate')return {type:'placePirate',playerId:pid,tileId:id,victimId:selectedVictim};
  const playerId=pid;
  switch(effectiveAction){
   case 'move':return {type:'move',playerId,shipId:selectedShip,routeId:id,...((sailingPaths[id]?.length??0)>1?{viaRouteIds:sailingPaths[id]!.slice(0,-1)}:{})};
   case 'buildRoad':case 'buildShip':return {type:effectiveAction,playerId,routeId:id};
   case 'buildHarbor':case 'buildSettlement':return {type:effectiveAction,playerId,nodeId:id};
   case 'deploySettler':return {type:'deploySettler',playerId,shipId:selectedShip,nodeId:id};
   case 'placeCrew':return {type:'placeCrew',playerId,cargoId:selectedCargo,tileId:id};
   case 'recoverCrew':case 'catchFish':return {type:effectiveAction,playerId,shipId:selectedShip,tileId:id};
   case 'chasePirate':return {type:'chasePirate',playerId,shipId:selectedShip,tileId:id,victimId:selectedVictim};
  }
 };
 const worldTargeting=state.phase==='setup'||state.phase==='placePirate'||targeting;
 const placement:WorldActionDescriptor<ExpeditionCommand>|undefined=playing&&worldTargeting&&(
  state.phase==='setup'||state.phase==='tradeBuild'&&['buildRoad','buildSettlement','buildHarbor','buildShip'].includes(effectiveAction)
 )&&(targetKind==='node'||targetKind==='route')?{
  id:state.phase==='setup'?'setupPlace':effectiveAction,
  targetKind:targetKind==='route'?'connection':'node',
  confirmation:'immediate',commandForTarget:targetCommand
 }:undefined;
 const filteredTargets=useMemo(()=>{
  if(state.phase==='setup')return expeditionSetupTargets(state);
  if(!['tradeBuild','movement','placePirate'].includes(state.phase))return [];
  const kind=state.phase==='placePirate'?'tile':targetKind;
  if(kind==='none')return [];
  let candidates=kind==='route'?Object.keys(view.board.routes):kind==='node'?Object.keys(view.board.corners):Object.keys(view.board.known);
  // Restrict movement candidates to the selected ship's adjacent edges before
  // checking the authoritative reducer. No concealed terrain is consulted.
  if(state.phase==='movement'&&effectiveAction==='move'){
   candidates=candidates.filter(id=>!!sailingPaths[id]);
  }
  if(!playing)return candidates;
  return candidates.filter(id=>{const command=targetCommand(id,true);return !!command&&dispatchExpedition(state,command).ok;});
 // The command depends on the selected action, cargo, ship, and victim.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[state,playing,targetKind,effectiveAction,selectedShip,selectedCargo,victim,sailingPaths]);
 const inspectedShip=inspectedShipId?view.ships[inspectedShipId]:undefined;
 const shipCargo=inspectedShip?Object.values(view.cargo).filter(c=>c.location.kind==='ship'&&c.location.id===inspectedShip.id):[];
 const shipRoutes=ownedShips.map(s=>s.routeId);
 const constructionTarget=playing&&!selectingShip&&worldTargeting&&
  (state.phase==='setup'||state.phase==='tradeBuild'&&sharedBuildActions.some(a=>a===effectiveAction))&&
  (targetKind==='route'||targetKind==='node');
 const placementTargets=useMemo(()=>constructionTarget?{
  kind:targetKind==='route'?'connection' as const:'node' as const,ids:filteredTargets
 }:undefined,[constructionTarget,targetKind,filteredTargets]);
 const hintTargets=selectingShip?shipRoutes:worldTargeting&&!constructionTarget?filteredTargets:!worldTargeting&&hoveredRoute&&shipRoutes.includes(hoveredRoute)?[hoveredRoute]:[];
 const hints=useMemo(()=>(playing&&humanTurn)?hintTargets.map(id=>({id,anchor:
  selectingShip||targetKind==='route'?{type:'connection' as const,connectionId:id}:targetKind==='node'?{type:'node' as const,nodeId:id}:{type:'tile' as const,tileId:id},
  radius:.30,color:'#ffe36c',pulse:false})):[],[playing,humanTurn,selectingShip,shipRoutes,worldTargeting,constructionTarget,filteredTargets,targetKind]);
 const run=()=>{
  if(state.phase==='setup'||state.phase==='placePirate'||targetKind!=='none'){const command=targetCommand(target);if(command)submit(command);else setMessage('Choose a target first.');return;}
  const c=(value:Omit<ExpeditionCommand,'playerId'>)=>submit({...value,playerId:pid} as ExpeditionCommand);
  if(state.phase==='awaitRoll'){c({type:'rollProduction'});return;}
  if(state.phase==='discard'){c({type:'discard',resources:discard} as Omit<ExpeditionCommand,'playerId'>);return;}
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
 const guidance=playing&&humanTurn&&!controlsOpen&&!buildOpen?(
  state.phase==='setup'?{id:'expedition-setup-'+setup?.kind,required:true,text:'Choose a highlighted location for your '+setup?.kind+'.'}:
  state.phase==='awaitRoll'?{id:'expedition-roll',required:true,text:'Roll the dice to produce resources for everyone.'}:
  state.phase==='discard'?{id:'expedition-discard',required:true,text:'Choose the resources you must discard in Voyage controls.'}:
  state.phase==='placePirate'?{id:'expedition-pirate',required:true,text:'Choose a highlighted sea tile for the pirate.'}:
  worldTargeting&&targetKind!=='none'?{id:'expedition-place-'+effectiveAction,required:false,text:'Choose a highlighted location to '+actionLabels[effectiveAction].toLowerCase()+'.'}:
  expeditionGuidance(state)):null;
 return <main className={`exploration-test-table ${playing?'game-shell expedition-play':''} ${ambient.active?'ambient-view':''}`}>
  <section className="exploration-map"><WorldView onAtmosphereSample={updateAtmosphereMusic} ambientOrbit={ambient.active&&ambient.orbit} onCameraControls={ambient.bindCamera} state={renderState} cameraFocusTileIds={playing?state.setup?.startingLandIds:undefined} enableBoardProbe={import.meta.env.DEV} expeditionHarbors={harborRotations} expeditionShips={renderedShips} onExpeditionShipPick={playing&&humanTurn&&(selectingShip||!worldTargeting)?id=>{const found=ownedShips.find(s=>s.id===id);if(found){setShip(id);setInspectedShipId(id);setSelectingShip(false);setControlsOpen(true);}}:undefined} placementTargets={placementTargets} adaptiveResolution={settings?.adaptiveResolution} graphicsQuality={settings?.graphicsQuality}
    paintover={settings?.paintover} worldLighting={settings?.worldLighting} environmentOptions={settings?.environment}
    oceanOptions={{quality:settings?.waterQuality??'high'}} onRenderStats={stressCount?setStressStats:undefined} expeditionMissions={Object.entries(view.sites).flatMap(([tileId,site])=>
   site.kind==='lair'&&site.resolved?[]:[{tileId,kind:site.kind}])} onHover={item=>setHoveredRoute(item?.kind==='connection'?item.id:null)}
    mode={selectingShip?'selectRoute':!worldTargeting?'inspect':state.phase==='placePirate'?'selectTile':
     constructionTarget?(targetKind==='route'?(effectiveAction==='buildShip'||setup?.kind==='ship'?'ship':'road'):'settlement'):
     targetKind==='route'?'selectRoute':targetKind==='node'?'selectNode':targetKind==='tile'?'selectTile':'inspect'} forestOptions={{cameraRotation:playing?0:90}} hintPulses={hints} showPlacementOptions={settings?.placementOptions??true} showRobber={false} showCompass={settings?.showCompass??false} showPortIndicators={false}
    overlays={<>
     {state.councilDockNodeIds.map(id=><span key={id} className="expedition-council-anchor" data-node-id={id} role="img" aria-label="Council delivery anchor" title="Council delivery anchor">⚓</span>)}
     {state.councilDockNodeIds.length>0&&<span className="expedition-council-label" data-tile-id="0,3">Council</span>}
    </>}
    onPick={(kind,id)=>{if(ambient.active)return;if(kind==='node'||kind==='connection'||kind==='tile'){
    if(selectingShip){
     const found=ownedShips.find(s=>s.routeId===id);
     if(!found){setMessage('Choose one of your highlighted ships.');return;}
     setShip(found.id);setInspectedShipId(found.id);setSelectingShip(false);return;
    }
    if(playing&&!worldTargeting)return;
    if(playing&&!filteredTargets.includes(id)){setMessage('Choose a highlighted location for this action.');return;}
    if(placement){
     const command=resolveWorldAction(placement,kind as WorldTargetKind,id);
     if(command&&submit(command))setControlsOpen(false);
     return;
    }
    if(playing&&state.phase==='movement'&&effectiveAction!=='chasePirate'){
     const command=targetCommand(id);if(command&&submit(command)){setTargeting(false);setControlsOpen(false);}return;
    }
    setTarget(id);if(playing){setPanel('voyage');setControlsOpen(true);}
   }}}/></section>
  {ambient.active&&<AmbientControls view={ambient} locations={ambientTourLocations(renderState)} worldKey={'expedition-'+state.scenario+'-'+(initialReplay?.seed??initialState?.randomSeed??seed)} reducedMotion={settings?.environment.reducedMotion} ambience={settings?.ambienceEnabled} music={settings?.music} lowPower={settings?.graphicsQuality==='low'} onAmbience={onAmbientSettings?value=>onAmbientSettings({ambienceEnabled:value}):undefined} onMusic={onAmbientSettings?value=>onAmbientSettings({music:value}):undefined} onLowPower={onAmbientSettings?value=>onAmbientSettings({graphicsQuality:value?'low':'high'}):undefined}/>}
  {playing&&<>
   <GameHudHeader round={state.turnNumber+1} turnLabel={humanTurn?'YOUR TURN':"COMPUTER’S TURN"} inventory={<div className="inventory-meter expedition-inventory" aria-label="Resource inventory"><div className="inventory-track"><b>{resources.reduce((sum,r)=>sum+(view.ownWallet?.resources[r]??0),0)}</b></div><InterfaceIcon kind="inventory" className="backpack-icon"/></div>
}>
     <ResourceReadouts resources={view.ownWallet?.resources??{wood:0,brick:0,ore:0,wheat:0,wool:0}}/>
     <SpecialResourceReadout id="gold" label="Gold" count={view.ownWallet?.gold??0} icon={<ResourceIcon resource="gold" size={26}/>} row={6}/>
     <div className="resource-actions-stack"><button className="topbar-trade-button" aria-label="Trade resources" title="Trade resources"
      disabled={!humanTurn||state.phase!=='tradeBuild'} onClick={()=>{setPanel('trade');setAction('tradeResource');setControlsOpen(true);setBuildOpen(false);setTargeting(false);}}><InterfaceIcon kind="trade"/></button></div>
   </GameHudHeader>
   <button className={`dice-result-bottom ${diceRolling?'dice-bounce':''}`} type="button"
    aria-disabled={!humanTurn||state.phase!=='awaitRoll'} aria-label={state.lastDice?`Roll dice. Last roll ${state.lastDice[0]} and ${state.lastDice[1]}`:'Roll dice'}
    onClick={()=>{if(!humanTurn||state.phase!=='awaitRoll'){setDiceNudge(n=>n+1);return;}submit({type:'rollProduction',playerId:pid});}}>
    <span key={diceNudge} onAnimationEnd={()=>setDiceNudge(0)} className={`dice-pair ${humanTurn&&state.phase==='awaitRoll'?'hint-pulse dice-roll-ready':''} ${diceNudge?'dice-nudge':''}`}>
     <DieFace value={state.lastDice?.[0]??6}/><DieFace value={state.lastDice?.[1]??6}/>
    </span>
   </button>
   <PlayerStandings players={state.players.map((id,index)=>({id,name:profiles?.[index]?.name??id,color:profiles?.[index]?.color??['#376db6','#b54e43','#8b5bb2','#d08d39'][index]!,points:expeditionVictoryPoints(state,id)}))}
    activeId={pid} open={playersOpen} onToggle={()=>setPlayersOpen(value=>!value)}/>
   <footer className="actionbar"><div className="actionbar-left-controls">
    {onSettings&&<button className="icon-button settings-button" onClick={onSettings} aria-label="Settings" title="Settings"><InterfaceIcon kind="settings"/></button>}
    <button className="icon-button home-button" onClick={()=>void leave()} aria-label="Home" title="Main menu"><HudNavigationIcon kind="home"/></button>
    <button className="reference-button manual-button" onClick={()=>setManualOpen(true)} aria-label="Open game manual" title="Game manual"><InterfaceIcon kind="manual" className="book-icon"/></button>
    {state.phase==='finished'&&<button onClick={()=>setResultsDismissed(false)}>Results</button>}
   </div></footer>
   <button className="build-drawer-toggle" onClick={()=>{setBuildOpen(open=>!open);setControlsOpen(false);}} aria-label={buildOpen?'Close build menu':'Build'} aria-expanded={buildOpen} title="Build"><InterfaceIcon kind="hammer"/></button>
   {(state.phase==='tradeBuild'||state.phase==='movement'||state.phase==='discard'||state.phase==='placePirate')&&humanTurn&&<button className="expedition-voyage-toggle icon-button" aria-label="Voyage controls" title="Voyage controls" onClick={()=>{setPanel('voyage');setControlsOpen(v=>!v||panel!=='voyage');setBuildOpen(false);}}><InterfaceIcon kind="cards"/></button>}
   <button className="end-turn" disabled={!humanTurn||!!state.pendingTrade||!['tradeBuild','movement'].includes(state.phase)} onClick={()=>submit({type:state.phase==='tradeBuild'?'beginMovement':'endTurn',playerId:pid})}>Next</button>
  </>}
  {playing&&humanTurn&&!controlsOpen&&!buildOpen&&(message?<div className="turn-action-prompt" role="status">{message}</div>:
   guidance&&(guidance.required||settings?.contextualHints!==false&&!dismissedGuidance?.has(guidance.id))&&<GuidancePrompt guidance={guidance} onDismiss={onDismissGuidance??(()=>{})}/>)}
  {playing&&<GameBuildDrawer open={buildOpen} title="Build" label="Buildings you can build" closeLabel="Close build menu" onClose={()=>setBuildOpen(false)}>
   {sharedBuildActions.map(build=>{
    const color=profiles?.[state.players.indexOf(pid)]?.color??'#4685ca';
    return <ConstructionTool key={build} label={sharedBuildLabels[build]} cost={constructionCosts[build]!} inventory={view.ownWallet?.resources??{}}
     free={state.phase==='setup'} selected={targeting&&effectiveAction===build} disabled={!humanTurn||state.phase!=='tradeBuild'||!!state.pendingTrade}
     art={build==='buildRoad'?<LazyRoadModelPreview color={color}/>:<LazyBuildingModelPreview kind={build==='buildShip'?'ship':build==='buildSettlement'?'village':'city'} color={color} size={64} height={60} modelScale={2.25}/>}
     onClick={()=>{setAction(build);setTarget('');setTargeting(true);setBuildOpen(false);setMessage('');}}/>;
   })}
   {(['buildSettler',...(state.scenario==='landHo'?[]:['buildCrew'])] as Action[]).map(build=>
    <ConstructionTool key={build} label={build==='buildSettler'?'Settler':'Crew'} cost={constructionCosts[build]!}
     inventory={view.ownWallet?.resources??{}} disabled={!humanTurn||state.phase!=='tradeBuild'||!!state.pendingTrade}
     art={<InterfaceIcon kind="inventory" className="building-art"/>}
     onClick={()=>{setAction(build);setPanel('recruit');setTarget('');setTargeting(false);setBuildOpen(false);setControlsOpen(true);setMessage('');}}/>)}
  </GameBuildDrawer>}
  <GameBuildDrawer standalone={!playing} open={controlsOpen||!playing} title={playing?(panel==='trade'?'Trade':panel==='recruit'?'Recruit':'Voyage controls'):'Exploration test table'} label={playing?'Expedition controls':'Exploration test table'} closeLabel="Close voyage controls" onClose={()=>playing?setControlsOpen(false):void leave()} className={playing?'expedition-voyage-drawer':'exploration-controls'} bodyClassName="expedition-controls-body">

   {(!playing||humanTurn)?<>{playing?null: <><div className="exploration-ai-controls"><button onClick={async()=>{
    try{await saveSnapshot(state,currentReplay());setMessage('Game saved.');}catch{setMessage('Unable to save game.');}
   }}>Save game</button><button disabled={!replayRef.current} onClick={exportReplay}>Export replay</button><button onClick={()=>setManualOpen(true)}>Manual</button><small role="status">{saveStatus}</small></div>
   <p>Development prototype. Select a scenario and place pieces on the map.</p>
   <label>Scenario<select value={scenario} onChange={e=>setScenario(e.target.value as ExplorationScenario)}>
    {Object.entries(names).map(([id,name])=><option key={id} value={id}>{name}</option>)}
   </select></label>
   <label>Seed<input type="number" value={seed} onChange={e=>setSeed(Number(e.target.value))}/></label>
   <button onClick={reset}>Restart scenario</button>
   <div className="exploration-ai-controls">
    <button onClick={()=>{try{localStorage.setItem('hexland:exploration-test:v1',JSON.stringify(state));setMessage('Test table saved locally.');}catch{setMessage('Unable to save test table.');}}}>Save table</button>
    <button onClick={()=>{try{
     const raw=localStorage.getItem('hexland:exploration-test:v1');if(!raw)throw Error();
     const saved=JSON.parse(raw) as ExpeditionState;
     if(!(saved.scenario in EXPLORATION_SCENARIOS)||!saved.board?.routes||!saved.players?.length||!saved.wallets||!saved.ships)throw Error();
     setState(saved);setScenario(saved.scenario);setTarget('');setMessage('Test table restored.');
    }catch{setMessage('No valid test table save found.');}}}>Load table</button>
   </div>
   <details><summary>Vessel stress test</summary>
    <label>Animated vessels<select value={stressCount} onChange={e=>{setStressCount(Number(e.target.value));setStressTick(0);setStressStats(null);}}>
     {[0,1,5,10,25,50].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
    {stressCount>0&&stressStats&&<p>{stressStats.fps} FPS · p95 {stressStats.frameP95Ms?.toFixed(1)} ms · p99 {stressStats.frameP99Ms?.toFixed(1)} ms · {stressStats.drawCalls} calls · {stressStats.triangles.toLocaleString()} triangles</p>}
    <p>Presentation-only vessels. Measurements depend on the current device and viewport.</p>
   </details>
   <label className="exploration-computer-toggle"><input type="checkbox" checked={computerOpponents} onChange={e=>setComputerOpponents(e.target.checked)}/> Computer opponents</label>
   <div className="exploration-ai-controls"><button disabled={state.phase==='finished'} onClick={()=>runComputer(false)}>Computer step</button>
    <button disabled={state.phase==='finished'||state.phase==='setup'} onClick={()=>runComputer(true)}>Computer turn</button></div>
   </>}
   {playing&&inspectedShip&&<section className="expedition-manifest" aria-label="Ship manifest">
    <h3>Ship manifest · {inspectedShip.id}</h3>
    <p>Movement · {inspectedShip.moved} / {expeditionMovementAllowance(state,inspectedShip)} used</p>
    <p>Cargo · {shipCargo.reduce((n,c)=>n+expeditionCargoSize(c.kind),0)} / {EXPEDITION_SHIP_CAPACITY} spaces</p>
    {shipCargo.length?<ul>{shipCargo.map(c=><li key={c.id}>{c.kind} · {expeditionCargoSize(c.kind)} spaces</li>)}</ul>:<p>Empty hold</p>}
    {state.phase==='movement'&&<button onClick={()=>{setAction('move');setTarget('');setTargeting(true);setInspectedShipId(null);setControlsOpen(false);}}>Select ship to sail</button>}
    <button onClick={()=>setInspectedShipId(null)}>Close manifest</button>
   </section>}
   {!playing&&<hr/>}
   {!playing&&<b>{playing?(humanTurn?'Your turn':'Computer’s turn'):pid} · {phaseLabels[state.phase]}</b>}
   {!playing&&<p>{state.players.map((p,i)=>`${profiles?.[i]?.name??p}: ${expeditionVictoryPoints(state,p)} VP`).join(' · ')} / {EXPLORATION_SCENARIOS[state.scenario].victory}</p>}
   {playing&&Object.entries(view.tracks).map(([mission,track])=><p key={mission}>{mission==='pirateLairs'?'Pirate lairs':mission==='fish'?'Fishing':'Spices'} · {track.markers[pid]?.steps??0} progress</p>)}
   {!playing&&<p>Gold {view.ownWallet?.gold} · {resources.map(r=>`${r} ${view.ownWallet?.resources[r]}`).join(' · ')}</p>}
   {state.pendingTrade&&<div><p>{state.pendingTrade.from} offers {JSON.stringify(state.pendingTrade.give)} for {JSON.stringify(state.pendingTrade.receive)}.</p>
    <button onClick={()=>submit({type:'respondTrade',playerId:state.pendingTrade!.to,accept:true})}>Accept</button>
    <button onClick={()=>submit({type:'respondTrade',playerId:state.pendingTrade!.to,accept:false})}>Reject</button>
    <button onClick={()=>submit({type:'cancelTrade',playerId:state.pendingTrade!.from})}>Cancel offer</button></div>}
   {state.phase==='tradeBuild'&&!state.pendingTrade&&(!playing||panel==='trade')&&<details open={playing}><summary>Trade with a player</summary>
    <ExpeditionSelect label="Player" value={state.players.includes(tradeTo)&&tradeTo!==pid?tradeTo:state.players.find(p=>p!==pid)!} options={selectOptions(state.players.filter(p=>p!==pid))} onChange={setTradeTo}/>
    <ExpeditionSelect label="Give" value={tradeGive} options={selectOptions([...resources,'gold'] as const)} onChange={setTradeGive}/>
    <label>Give quantity<input type="number" min="1" value={tradeGiveCount} onChange={e=>setTradeGiveCount(Number(e.target.value))}/></label>
    <ExpeditionSelect label="Receive" value={tradeReceive} options={selectOptions([...resources,'gold'] as const)} onChange={setTradeReceive}/>
    <label>Receive quantity<input type="number" min="1" value={tradeReceiveCount} onChange={e=>setTradeReceiveCount(Number(e.target.value))}/></label>
    <button onClick={()=>submit({type:'offerTrade',playerId:pid,to:tradeTo!==pid?tradeTo:state.players.find(p=>p!==pid)!,
     give:{[tradeGive]:tradeGiveCount},receive:{[tradeReceive]:tradeReceiveCount}})}>Offer trade</button></details>}
   {!playing&&state.phase==='setup'&&<p>Place your {setup?.kind} on the map or select a target below.</p>}
   {!playing&&placement&&state.phase==='tradeBuild'&&<p>Select a highlighted location on the map or choose a target below.</p>}
   {!playing&&state.phase==='tradeBuild'&&<div className="expedition-build-cards" aria-label="Construction">
    <b>Build</b>
    {sharedBuildActions.map(build=>{
     const cost=constructionCosts[build]!;
     const color=profiles?.[state.players.indexOf(pid)]?.color??'#4685ca';
     return <ConstructionTool key={build} label={sharedBuildLabels[build]} cost={cost} inventory={view.ownWallet?.resources??{}}
      selected={effectiveAction===build} disabled={!humanTurn||!!state.pendingTrade}
      art={build==='buildRoad'?<LazyRoadModelPreview color={color}/>:<LazyBuildingModelPreview kind={build==='buildShip'?'ship':build==='buildSettlement'?'village':'city'} color={color} size={64} height={60} modelScale={2.25}/>}
      onClick={()=>{setAction(build);setTarget('');setControlsOpen(false);}}/>;
    })}
   </div>}
   {isTurnPhase&&(!playing||panel==='voyage')&&<ExpeditionSelect<Action|''> label="Other action" value={sharedBuildActions.some(a=>a===effectiveAction)?'':effectiveAction}
    options={[{value:'',label:'Choose an action',disabled:true},...actions.filter(a=>!sharedBuildActions.some(b=>b===a))
     .filter(a=>!playing||!['buildRoad','buildSettlement','buildHarbor','buildShip','buildSettler','buildCrew'].includes(a))
     .filter(a=>state.scenario==='landHo'&&!['buildCrew','placeCrew','recoverCrew','chasePirate','rollFish','catchFish','deliverCargo'].includes(a)||state.scenario!=='landHo'&&(!(a==='rollFish'||a==='catchFish')||!!view.tracks.fish)&&(!(a==='placeCrew'||a==='recoverCrew')||!!view.tracks.pirateLairs||!!view.tracks.spices))
     .map(value=>({value,label:actionLabels[value]}))]}
    onChange={value=>{if(value){setAction(value);setTarget('');setTargeting(true);if(['move','deploySettler','placeCrew','recoverCrew','catchFish','chasePirate'].includes(value))setControlsOpen(false);}}}/>}

   {playing&&constructionCost&&<div className="expedition-cost" aria-label="Construction cost">
    <b>Cost</b><div>{resources.filter(r=>constructionCost[r]).map(r=><span key={r} className={missingCost.includes(r)?'missing':''}>
     <ResourceIcon resource={r} size={22}/>{constructionCost[r]}<small> / {view.ownWallet?.resources[r]??0} owned</small>
    </span>)}</div>
    {missingCost.length>0&&<small role="status">Insufficient resources</small>}
    {!missingCost.length&&targetKind!=='none'&&!filteredTargets.length&&<small role="status">No legal locations for this action.</small>}
   </div>}
   {!playing&&state.phase==='movement'&&!state.pendingTrade&&<button onClick={()=>submit({type:'endTurn',playerId:pid})}>End turn</button>}
   {!playing&&state.phase==='tradeBuild'&&!state.pendingTrade&&<button onClick={()=>submit({type:'beginMovement',playerId:pid})}>Begin movement</button>}
   {state.phase==='discard'&&<><p>Discard for {Object.keys(state.pendingDiscards)[0]}</p>
    {resources.map(r=><label key={r}>{r}<input type="number" min="0" value={discard[r]} onChange={e=>setDiscard({...discard,[r]:Number(e.target.value)})}/></label>)}</>}
   {isTurnPhase&&panel==='voyage'&&ownedShips.length>0&&<button onClick={()=>setInspectedShipId(selectedShip)}>View ship manifest</button>}
   {(isTurnPhase||state.phase==='placePirate')&&<ExpeditionSelect label="Ship" value={selectedShip} onChange={setShip}
    options={[{value:'',label:'Choose',disabled:true},...ownedShips.map(s=>({value:s.id,label:s.id+' · '+s.moved+' moved'}))]}/>}
   {isTurnPhase&&['transfer','placeCrew','deliverCargo'].includes(effectiveAction)&&<ExpeditionSelect label="Cargo" value={selectedCargo} onChange={setCargo}
    options={[{value:'',label:'Choose',disabled:true},...ownedCargo.map(c=>({value:c.id,label:c.id+' · '+c.kind+' · '+c.location.id}))]}/>}
   {needsLocation&&<><ExpeditionSelect label="Location type" value={location}
    options={[{value:'ship',label:'Ship'},{value:'harbor',label:'Harbor'}]} onChange={value=>{setLocation(value);setLocationId('');}}/>
    <ExpeditionSelect label="Location" value={selectedLocation.id} onChange={setLocationId}
     options={selectOptions((location==='ship'?ownedShips:ownedHarbors).map(s=>s.id))}/></>}
   {isTurnPhase&&['buyResource','tradeResource','fastGold'].includes(effectiveAction)&&<ExpeditionSelect label="Resource" value={give} options={selectOptions(resources)} onChange={setGive}/>}
   {effectiveAction==='tradeResource'&&state.phase==='tradeBuild'&&<ExpeditionSelect label="Receive" value={receive} options={selectOptions([...resources,'gold'] as const)} onChange={setReceive}/>}
   {!playing&&(targetKind!=='none'&&isTurnPhase||state.phase==='setup'||state.phase==='placePirate')&&<ExpeditionSelect label="Target" value={target} onChange={id=>{
    if(placement){
     const command=resolveWorldAction(placement,targetKind==='route'?'connection':'node',id);if(command&&submit(command))setControlsOpen(false);
    }else setTarget(id);
   }}
    options={[{value:'',label:filteredTargets.length?'Choose a highlighted location':'No legal locations',disabled:true},...filteredTargets.map((id,index)=>({value:id,label:playing?'Location '+(index+1):id}))]}/>}
   {(state.phase==='placePirate'||effectiveAction==='chasePirate'&&state.phase==='movement')&&<ExpeditionSelect label="Steal from" value={victim} onChange={setVictim}
    options={[{value:'',label:'Choose opponent if needed'},...selectOptions(view.pirateVictimsByTile[target]??[])]}/>}
   {state.pendingTrade||placement||playing&&(worldTargeting&&targetKind!=='none'&&!((state.phase==='placePirate'||effectiveAction==='chasePirate')&&target)||panel==='voyage'&&targetKind==='none'&&action==='move')?null:state.phase==='discard'?<button onClick={()=>submit({type:'discard',playerId:Object.keys(state.pendingDiscards)[0]!,resources:discard})}>Discard</button>:
    state.phase!=='finished'&&<button disabled={playing&&(state.phase==='setup'||state.phase==='placePirate'||isTurnPhase&&targetKind!=='none')&&!filteredTargets.includes(target)} onClick={run}>{state.phase==='awaitRoll'?'Roll dice':state.phase==='setup'?'Place '+setup?.kind:state.phase==='placePirate'?'Place pirate':actionLabels[effectiveAction]}</button>}
   <p role="status">{message}</p></>:<p role="status">Computer is playing…</p>}
  </GameBuildDrawer>
  {playing&&state.phase==='finished'&&!resultsDismissed&&<BuildingUpgradePopup title="Game results" onClose={()=>setResultsDismissed(true)}
   footer={<><button onClick={()=>setResultsDismissed(true)}>View board</button><button disabled={!replayRef.current} onClick={exportReplay}>Export replay</button>{onRematch&&<button onClick={rematch}>Rematch</button>}<button onClick={leave}>Main menu</button></>}>
   <h3>{profiles?.[state.players.indexOf(state.winnerId??'')]?.name??state.winnerId??'Player'} wins!</h3>
   <p>{names[state.scenario]} · Turn {state.turnNumber}</p>
   <ol>{[...state.players].sort((a,b)=>expeditionVictoryPoints(state,b)-expeditionVictoryPoints(state,a)).map(p=><li key={p}>
    {profiles?.[state.players.indexOf(p)]?.name??p} · {expeditionVictoryPoints(state,p)} VP
   </li>)}</ol>
   <ExpeditionMatchSummary game={state}/>
  </BuildingUpgradePopup>}
  {manualOpen&&<ExpeditionManual scenario={state.scenario} onClose={()=>setManualOpen(false)}/>}
 </main>;
}
