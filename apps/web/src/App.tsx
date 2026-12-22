import {ambientTourLocations} from './ambientTour';
import {AmbientControls,useAmbientView} from './AmbientView';
import {GameHudHeader} from './GameHudHeader';
import {resolveWorldAction,type WorldActionDescriptor} from './worldInteraction';
import {DieFace} from './DieFace';
import {GameBuildDrawer} from './GameBuildDrawer';
import {ConstructionTool} from './ConstructionTool';
import {useDialogAccessibility} from './useDialogAccessibility';
import {GuidancePrompt} from './GuidancePrompt';
import {HudNavigationIcon} from './HudNavigationIcon';
import {PlayerStandings,ResourceReadouts,SpecialResourceReadout} from './StandardGameHud';
import {makeStandardReplay,parseStandardReplay,downloadStandardReplay,type StandardReplay} from './standardReplay';
import {ClothRobberDialog} from './ClothRobberDialog';
import {menuVersionLabel} from './versionPresentation';
import {contextualGuidance} from './contextualGuidance';
import {FeedbackDialog} from './FeedbackDialog';
import {MobileDisplayControls} from './MobileDisplayControls';
import {DEV_TOOLS,BUILD_VERSION,BUILD_ID,INVITE_AUTH} from './buildInfo';
import {GEOGRAPHY_PRESETS,geographyPreset,type GeographyPreset,LIGHTING_SCENES,LIGHTING_SCENE_PHASE,type LightingScene,worldClockReading,worldSolarLighting,sampleAtmosphere,WEATHER_IDS,WEATHER_CONFIGS,type WeatherMode,worldElevation,createWorldClock,TERRAIN_TRANSITION_PRESETS} from '@hexlands/world';
import {graphicsProfile,type GraphicsPreset,ENVIRONMENT_DEFAULTS,normalizeEnvironment,type EnvironmentConfig,type WorldLightingMode} from '@hexlands/world';
import {MenuShowcase,MenuWordmark} from './MenuShowcase';
import {CloudCurtain} from './CloudCurtain';
import './menu-showcase.css';
import {Fragment,Suspense,lazy,useEffect,useMemo,useRef,useState,type CSSProperties,type MouseEvent as ReactMouseEvent} from 'react';
import {wagonDecisionPlayer,createExplorationScenario,supportsSphericalStandardMode,type ExplorationScenario,type ExpeditionState,type ExpeditionReplay,createGame,dispatch,currentPlayer,GOLD_RESOURCES,RIVER_BRIDGE_COST,RIVER_BRIDGES_PER_PLAYER,wonderDefinitions,longestRoutePath,pirateVictims,bankTradeRatioForPlayer,commandRejectionReason,constructionSiteReason,GAME_STATE_FORMAT_VERSION,expectedProductionPerRound,legalActions,robberVictimsForTile,type GameCommand,type GameEvent,type GameState} from '@hexlands/engine';
import {RESOURCE_IDS,RESOURCE_INFO,TERRAIN_INFO,RULESET,ISLAND_CROSSING,seafarersPresetModules,type SeafarersPreset,type SeafarersModules,type DevelopmentTrack} from '@hexlands/content';
import {LazyWorldView as WorldView,LazyBuildingModelPreview as BuildingModelPreview,LazyRoadModelPreview as RoadModelPreview,LazyWarshipPreview as WarshipPreview} from './LazyPresentation';
import {TradeDialog,GoldTradeDialog} from './TradeDialog';
import {PlayerTradeDialog,TradeResponseDialog} from './PlayerTradeDialog';
import {DiscardDialog} from './DiscardDialog';
import {DevelopmentDialog} from './DevelopmentDialog';
import {MatchHistory} from './MatchHistory';
import {MatchSummary} from './MatchSummary';
import {selectHudPlayer} from './playerView';
import {ResourceIcon} from './ResourceIcon';
import {InterfaceIcon} from './InterfaceIcon';
import {BuildingArt} from './BuildingArt';
import type {MilitaryBuildKind} from './CityMilitaryBuild';
import {BuildingUpgradePopup,UpgradeComparison} from './BuildingUpgradePopup';
import {WagonVoteDialog} from './WagonVoteDialog';
import {BarbarianAttackPanel} from './BarbarianAttackPanel';
import {FishingPanel} from './FishingPanel';
import {StyledDropdown} from './StyledDropdown';
import {ConstructionCard,ResourceCost,type BuildMode} from './ConstructionCards';
import {GameManual} from './GameManual';
import {CommodityIcon,EventDieIcon} from './CitiesKnightsIcons';
import {GameModePicker,type GameMode} from './GameModePicker';
import {navalAttackReason} from '@hexlands/engine';
import {listGameSaves,writeGameSave,deleteGameSave,MAX_GAME_SAVES,newSaveId,defaultSaveName,type GameSave,type ExpeditionProfile} from './gameSaves';
import {playGameSound,playNavalSound,setKnightGallop,restartMenuMusic,returnToMenuMusic,setMusicDucked,setMusicEnabled,setMusicVolume,setSoundEnabled,setSoundVolume,setInterfaceVolume,setAdaptiveMusicEnabled,updateAtmosphereMusic} from './audio';
import type {ResourceId} from '@hexlands/world';
import {setEnvironmentAudio,setTerrainHover,playTreeSwish,setAudioPerspective} from './environmentAudio';
import {sampleAudioPerspective} from './audioPerspective';

// Load expansion controls only when their interaction is opened.
const DevelopmentBuildCards=lazy(()=>import('./CityDevelopmentCards').then(m=>({default:m.DevelopmentBuildCards})));
const DevelopmentPopup=lazy(()=>import('./CityDevelopmentCards').then(m=>({default:m.DevelopmentPopup})));
const MilitaryBuildCards=lazy(()=>import('./CityMilitaryBuild').then(m=>({default:m.MilitaryBuildCards})));
const MilitaryPopup=lazy(()=>import('./CityMilitaryBuild').then(m=>({default:m.MilitaryPopup})));
const CityDetailsPopup=lazy(()=>import('./CityDetailsPopup').then(m=>({default:m.CityDetailsPopup})));
const TradersTradePanel=lazy(()=>import('./TradersTradePanel').then(m=>({default:m.TradersTradePanel})));
const WonderPanel=lazy(()=>import('./WonderPanel').then(m=>({default:m.WonderPanel})));
const panelLoading=<div className="panel-loading" role="status">Loading…</div>;

const NewWorldPortsDialog=lazy(()=>import('./NewWorldPortsDialog').then(m=>({default:m.NewWorldPortsDialog})));
const SpectatorPanel=lazy(()=>import('./SpectatorPanel').then(m=>({default:m.SpectatorPanel})));

// Expansion panels load when their mode or interaction first needs them.
const CitiesKnightsPanel=lazy(()=>import('./CitiesKnightsPanel').then(m=>({default:m.CitiesKnightsPanel})));
const SeafarersSetup=lazy(()=>import('./SeafarersSetup').then(m=>({default:m.SeafarersSetup})));
const ScenarioObjectives=lazy(()=>import('./ScenarioObjectives').then(m=>({default:m.ScenarioObjectives})));
const ShipInspection=lazy(()=>import('./ShipInspection').then(m=>({default:m.ShipInspection})));
const WarshipDialog=lazy(()=>import('./WarshipDialog').then(m=>({default:m.WarshipDialog})));
const AdaptiveMusicStudio=lazy(()=>DEV_TOOLS?import('./AdaptiveMusicStudio').then(m=>({default:m.AdaptiveMusicStudio})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const TerrainStudio=lazy(()=>DEV_TOOLS?import('./TerrainStudio').then(module=>({default:module.TerrainStudio})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const CinematicStudio=lazy(()=>DEV_TOOLS?import('./CinematicStudio').then(module=>({default:module.CinematicStudio})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const EnvironmentLab=lazy(()=>DEV_TOOLS?import('./EnvironmentLab').then(module=>({default:module.EnvironmentLab})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const ForestGallery=lazy(()=>DEV_TOOLS?import('./ForestGallery').then(module=>({default:module.ForestGallery})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const MountainGallery=lazy(()=>DEV_TOOLS?import('./MountainGallery').then(module=>({default:module.MountainGallery})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const LakeGallery=lazy(()=>DEV_TOOLS?import('./LakeGallery').then(module=>({default:module.LakeGallery})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const BuildingGallery=lazy(()=>DEV_TOOLS?import('./BuildingGallery').then(module=>({default:module.BuildingGallery})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const FarmlandGallery=lazy(()=>DEV_TOOLS?import('./FarmlandGallery').then(module=>({default:module.FarmlandGallery})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const ClayGallery=lazy(()=>DEV_TOOLS?import('./ClayGallery').then(module=>({default:module.ClayGallery})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const PastureGallery=lazy(()=>DEV_TOOLS?import('./PastureGallery').then(module=>({default:module.PastureGallery})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const NavalCombatStudio=lazy(()=>DEV_TOOLS?import('./NavalCombatStudio').then(module=>({default:module.NavalCombatStudio})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const CavalryStudio=lazy(()=>DEV_TOOLS?import('./CavalryStudio').then(module=>({default:module.CavalryStudio})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const ArtStudio=lazy(()=>DEV_TOOLS?import('./ArtStudio').then(module=>({default:module.ArtStudio})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const OceanLab=lazy(()=>DEV_TOOLS?import('./OceanLab').then(module=>({default:module.OceanLab})):Promise.reject(new Error('Developer tools are unavailable in this build')));
const ExplorationTestTable=lazy(()=>DEV_TOOLS?import('./ExplorationTestTable').then(module=>({default:module.ExplorationTestTable})):Promise.reject(new Error('Developer tools are unavailable in this build')));

const ExpeditionGame=lazy(()=>import('./ExplorationTestTable').then(module=>({default:module.ExplorationTestTable})));

const StandardReplayViewer=lazy(()=>import('./StandardReplayViewer'));
const ExpeditionReplayViewer=lazy(()=>import('./ExpeditionReplayViewer'));

type Screen='adaptive-music-studio'|'naval-combat-studio'|'cavalry-studio'|'terrain-studio'|'cinematic-studio'|'menu'|'load'|'new'|'game'|'art-studio'|'ocean-lab'|'environment-lab'|'gallery'|'mountain-gallery'|'lake-gallery'|'building-gallery'|'farmland-gallery'|'clay-gallery'|'pasture-gallery'|'exploration-test-table'|'expedition-game';
type Mode=BuildMode|'bridge'|'ship'|'moveShip'|'inspect'|'robber';
type HoveredTarget={kind:'node'|'connection';id:string;legal:boolean;reason?:string};
type ResourceNotice={id:number;changes:{resource:ResourceId;delta:number}[]};
type ResourcePop={id:number;playerId:string;tileId?:string;fromNodeId?:string;toNodeId?:string;toTileId?:string;toConnectionId?:string;fromInventory?:boolean;fromCenter?:boolean;resource:ResourceId;delayMs:number;kind:'gain'|'theft'|'spend'};
type AnimatedInventory={seed:number;playerId:string;eventCount:number;shown:Record<ResourceId,number>;pending:Record<ResourceId,number>};
export type UserSettings={contextualHints:boolean;ambienceEnabled:boolean;ambienceVolume:number;weatherAudioEnabled:boolean;weatherVolume:number;interfaceVolume:number;adaptiveResolution:boolean;graphicsQuality:GraphicsPreset;worldLighting:WorldLightingMode;staticMenu:boolean;paintover:boolean;environment:EnvironmentConfig;showCompass:boolean;waterQuality:'low'|'medium'|'high'|'ultra';autoRoll:boolean;soundEffects:boolean;music:boolean;adaptiveMusic:boolean;soundVolume:number;musicVolume:number;placementOptions:boolean;showResourceNumbers:boolean;showPortIndicators:boolean;showRoadHighlight:boolean;hexBorders:boolean;terrainTransitionAmount:number;aiTurnSpeed:'slow'|'normal'|'fast'};
const DEFAULT_SETTINGS:UserSettings={contextualHints:true,ambienceEnabled:true,ambienceVolume:50,weatherAudioEnabled:true,weatherVolume:50,interfaceVolume:100,adaptiveResolution:false,graphicsQuality:'high',worldLighting:'daylight',staticMenu:false,paintover:true,environment:ENVIRONMENT_DEFAULTS,showCompass:false,waterQuality:'high',autoRoll:false,soundEffects:true,music:true,adaptiveMusic:true,soundVolume:100,musicVolume:100,placementOptions:true,showResourceNumbers:true,showPortIndicators:true,showRoadHighlight:true,hexBorders:true,terrainTransitionAmount:75,aiTurnSpeed:'normal'};
const PLAYER_COLORS=[{name:'Blue',value:'#376db6'},{name:'Red',value:'#b54e43'},{name:'Purple',value:'#8b5bb2'},{name:'Orange',value:'#d08d39'}] as const;
type AiDifficulty='beginner'|'standard'|'strong';
type SetupPlayer={id:string;controller:'human'|'ai';color:string;name:string;difficulty:AiDifficulty};
function initialSetupPlayers():SetupPlayer[]{const available=PLAYER_COLORS.slice(1).map(color=>color.value);for(let i=available.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[available[i],available[j]]=[available[j]!,available[i]!];}return[{id:'seat-1',controller:'human',color:PLAYER_COLORS[0].value,name:'Player 1',difficulty:'standard'},...available.slice(0,2).map((color,index)=>({id:`seat-${index+2}`,controller:'ai' as const,color,name:`Player ${index+2}`,difficulty:'standard' as const}))];}
const readSettings=():UserSettings=>{try{const stored=JSON.parse(localStorage.getItem('hexlands-settings')??'{}');
 // Restore the soundtrack once for existing installations. Subsequent choices are retained.
 if(!localStorage.getItem('hexlands-music-restored-v1')){
  if(stored.music===false)stored.music=true;
  if(stored.musicVolume===0)stored.musicVolume=100;
  localStorage.setItem('hexlands-settings',JSON.stringify(stored));
  localStorage.setItem('hexlands-music-restored-v1','1');
 }
 const volume=(value:unknown)=>typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(100,value)):100;return{...DEFAULT_SETTINGS,...stored,paintover:typeof stored.paintover==='boolean'?stored.paintover:DEFAULT_SETTINGS.paintover,graphicsQuality:stored.graphicsQuality??(stored.waterQuality&&stored.waterQuality!=='high'?'custom':'high'),environment:normalizeEnvironment(stored.environment),soundEffects:stored.soundEffects??stored.sound??DEFAULT_SETTINGS.soundEffects,music:stored.music??DEFAULT_SETTINGS.music,soundVolume:volume(stored.soundVolume),musicVolume:volume(stored.musicVolume),interfaceVolume:volume(stored.interfaceVolume),ambienceVolume:typeof stored.ambienceVolume==='number'?volume(stored.ambienceVolume):50,weatherAudioEnabled:stored.weatherAudioEnabled??true,weatherVolume:typeof stored.weatherVolume==='number'?volume(stored.weatherVolume):50,terrainTransitionAmount:volume(stored.terrainTransitionAmount??DEFAULT_SETTINGS.terrainTransitionAmount)}}catch{return DEFAULT_SETTINGS}};
const initialSave=()=>{try{return localStorage.getItem('hexlands-save')}catch{return null}};
function roadNetworkAt(game:GameState,connectionId:string){
 const selectedRoad=game.roads[connectionId];if(!selectedRoad)return null;
 const ownerId=selectedRoad.ownerId,roads=Object.values(game.roads).filter(road=>road.ownerId===ownerId),byNode=new Map<string,string[]>();
 for(const road of roads){const connection=game.world.connections[road.connectionId];if(!connection)continue;for(const nodeId of [connection.fromNodeId,connection.toNodeId]){const incident=byNode.get(nodeId)??[];incident.push(road.connectionId);byNode.set(nodeId,incident);}}
 const included=new Set<string>([connectionId]),queue:string[]=[];const selectedConnection=game.world.connections[connectionId];if(!selectedConnection)return null;queue.push(selectedConnection.fromNodeId,selectedConnection.toNodeId);
 while(queue.length){const nodeId=queue.shift()!;if(game.structures[nodeId]&&game.structures[nodeId]!.ownerId!==ownerId)continue;for(const nextId of byNode.get(nodeId)??[]){if(included.has(nextId))continue;included.add(nextId);const connection=game.world.connections[nextId];if(connection){queue.push(connection.fromNodeId===nodeId?connection.toNodeId:connection.fromNodeId);}}}
 return{ownerId,connectionIds:[...included].sort(),length:included.size};
}

function shipNetworkAt(game:GameState,connectionId:string){
 const ships=game.expansion?.ships,selected=ships?.[connectionId];if(!ships||!selected)return null;
 const ownerId=selected.ownerId,included=new Set<string>([connectionId]),queue=[connectionId];
 while(queue.length){
  const edge=game.world.connections[queue.pop()!];if(!edge)continue;
  for(const node of [edge.fromNodeId,edge.toNodeId]){
   if(game.structures[node]&&game.structures[node]!.ownerId!==ownerId)continue;
   for(const ship of Object.values(ships)){
    if(ship.ownerId!==ownerId||included.has(ship.connectionId))continue;
    const next=game.world.connections[ship.connectionId];
    if(next&&(next.fromNodeId===node||next.toNodeId===node)){included.add(ship.connectionId);queue.push(ship.connectionId);}
   }
  }
 }
 return {ownerId,connectionIds:[...included].sort()};
}

function App(){
 const ambient=useAmbientView();
 const [aiRuntime,setAiRuntime]=useState<typeof import('@hexlands/ai')|null>(null);
 const[screen,setScreen]=useState<Screen>(()=>DEV_TOOLS&&new URLSearchParams(window.location.search).get('lab')==='environment'?'environment-lab':'menu'),[game,setGame]=useState<GameState|null>(null),[setupPlayers,setSetupPlayers]=useState<SetupPlayer[]>(initialSetupPlayers),[aiDifficultyDrafts,setAiDifficultyDrafts]=useState<Record<string,number>>({}),[diagnosticTimings,setDiagnosticTimings]=useState({dispatchMs:0,persistenceMs:0});
 const [showWarship,setShowWarship]=useState(false);
 const [showCitiesKnights,setShowCitiesKnights]=useState(false);
 const [showRiverGold,setShowRiverGold]=useState(false);
 const [developmentTrack,setDevelopmentTrack]=useState<DevelopmentTrack|null>(null);
 const [developmentOwner,setDevelopmentOwner]=useState<string|null>(null);
 const [militaryBuild,setMilitaryBuild]=useState<MilitaryBuildKind|null>(null);
 const [cityDetailsNode,setCityDetailsNode]=useState<string|null>(null);
 const [showFishing,setShowFishing]=useState(false);
 const [showAttackGold,setShowAttackGold]=useState(false);
 const [showTradeWagon,setShowTradeWagon]=useState(false);
 const [feedbackOpen,setFeedbackOpen]=useState(false);
 const [dismissedGuidance,setDismissedGuidance]=useState<Set<string>>(()=>{try{return new Set(JSON.parse(localStorage.getItem('hexland-dismissed-guidance')??'[]') as string[]);}catch{return new Set();}});
 const dismissGuidance=(id:string)=>setDismissedGuidance(previous=>{const next=new Set(previous);next.add(id);try{localStorage.setItem('hexland-dismissed-guidance',JSON.stringify([...next]));}catch{}return next;});
 const [showWonders,setShowWonders]=useState(false),[showObjectives,setShowObjectives]=useState(false);
 const [showHistory,setShowHistory]=useState(false);
 const [movingShipId,setMovingShipId]=useState<string|null>(null);
 const expeditionStateRef=useRef<ExpeditionState|null>(null);
 const [expeditionScenario,setExpeditionScenario]=useState<ExplorationScenario>('landHo');
 const [expeditionSession,setExpeditionSession]=useState<{state:ExpeditionState;profiles?:ExpeditionProfile[];replay?:import('@hexlands/engine').ExpeditionReplay;slot:{id:string;name:string}}|null>(null);
 const [tradersScenario,setTradersScenario]=useState<'rivers'|'merchantTrains'|'caravans'|'fishing'|'barbarianAttack'|'tradersTrade'>('rivers');
 const [sphericalRegional,setSphericalRegional]=useState(false);
 const [geographyChoice,setGeographyChoice]=useState<GeographyPreset|'legacy'>('legacy');
 const [setupRuleset,setSetupRuleset]=useState<GameMode>('classic'),[selectedPirateTileId,setSelectedPirateTileId]=useState<string|null>(null);
 const [clothSetup,setClothSetup]=useState<'fixed'|'variable'>('fixed');
 const [seaPreset,setSeaPreset]=useState<SeafarersPreset>('integrated'),[seaModules,setSeaModules]=useState<SeafarersModules>(()=>seafarersPresetModules('integrated'));
 const setupSeatSequenceRef=useRef(4);
 const [playerTradeOpen,setPlayerTradeOpen]=useState<'offer'|'counter'|null>(null);
 const[mode,setMode]=useState<Mode>('inspect'),[selected,setSelected]=useState<{kind:string;id:string}|null>(null),[modal,setModal]=useState(false),[showDevelopment,setShowDevelopment]=useState(false),[selectedRobberTileId,setSelectedRobberTileId]=useState<string|null>(null),[message,setMessage]=useState(''),[showPlayers,setShowPlayers]=useState(false),[showBuildMenu,setShowBuildMenu]=useState(false);
 useEffect(()=>{
  if(screen!=='game'||!message)return;
  const timeout=window.setTimeout(()=>setMessage(''),4500);
  return ()=>window.clearTimeout(timeout);
 },[screen,message]);
 const [gameSaves,setGameSaves]=useState<GameSave[]>([]),[savesLoaded,setSavesLoaded]=useState(false),[saveError,setSaveError]=useState(''),[renamingId,setRenamingId]=useState<string|null>(null),[saveNameDraft,setSaveNameDraft]=useState('');
 const [deleteSlotId,setDeleteSlotId]=useState<string|null>(null),[deletingSlot,setDeletingSlot]=useState(false);
 const activeSaveRef=useRef<{id:string;name:string}|null>(null);
 const replayInitialRef=useRef<{game:GameState;partial:boolean}|null>(null);
 const [viewReplay,setViewReplay]=useState<StandardReplay|null>(null);
 const [viewExpeditionReplay,setViewExpeditionReplay]=useState<ExpeditionReplay|null>(null);
 const replayFileRef=useRef<HTMLInputElement>(null);
 const openReplayFile=async(file:File|undefined)=>{
  if(!file)return;
  try{
   if(file.size>30*1024*1024)throw new Error('Replay file is too large.');
   const text=await file.text(),data=JSON.parse(text);
   if(data?.format==='hexland-standard-replay')setViewReplay(parseStandardReplay(text));
   else {const {parseExpeditionReplay}=await import('./ExpeditionReplayViewer');setViewExpeditionReplay(parseExpeditionReplay(data));}
   setSettingsOpen(false);setSaveError('');
  }
  catch{setSaveError('This replay file is invalid or unsupported.');}
 };
 const exportReplay=()=>{
  if(!game||!replayInitialRef.current)return;
  const baseline=replayInitialRef.current;
  try{downloadStandardReplay(makeStandardReplay(baseline.game,game,baseline.partial));}
  catch{setSaveError('The replay history is unavailable.');}
 };

 const pendingEntryRef=useRef<{game:GameState;spectator:boolean;slot:{id:string;name:string};replayInitial:GameState;replayPartial:boolean}|null>(null);
 const[settings,setSettings]=useState<UserSettings>(readSettings),[settingsOpen,setSettingsOpen]=useState(false),[cloudPhase,setCloudPhase]=useState<'hidden'|'closing'|'covered'|'opening'>('hidden'),[sessionFinished,setSessionFinished]=useState(false),boardReadyRef=useRef(false);
 const [mapRecoveryAttempt,setMapRecoveryAttempt]=useState(0),[mapLoadingStalled,setMapLoadingStalled]=useState(false);
 useEffect(()=>{
  setMapLoadingStalled(false);
  if(cloudPhase!=='covered')return;
  const timeout=window.setTimeout(()=>setMapLoadingStalled(true),20000);
  return()=>window.clearTimeout(timeout);
 },[cloudPhase,mapRecoveryAttempt]);
 const settingsDialogRef=useDialogAccessibility(settingsOpen,()=>setSettingsOpen(false));
 const buildDrawerRef=useRef<HTMLElement|null>(null),buildToggleRef=useRef<HTMLButtonElement|null>(null);
 const[hoveredAmbience,setHoveredAmbience]=useState<'forest'|'gold'|null>(null);
 const[spectator,setSpectator]=useState(false),[viewedPlayerId,setViewedPlayerId]=useState<string|null>(null),[autoPlay,setAutoPlay]=useState(true),[hovered,setHovered]=useState<HoveredTarget|null>(null),[hoveredPortId,setHoveredPortId]=useState<string|null>(null),[hoveredStructureNodeId,setHoveredStructureNodeId]=useState<string|null>(null),[upgradePopupNodeId,setUpgradePopupNodeId]=useState<string|null>(null),[upgradeShortfallOpen,setUpgradeShortfallOpen]=useState(false),[preferredPortGive,setPreferredPortGive]=useState<ResourceId|null>(null);
 const[viewNotice,setViewNotice]=useState<ResourceNotice|null>(null),[resourcePops,setResourcePops]=useState<ResourcePop[]>([]),[displayedResources,setDisplayedResources]=useState<Record<ResourceId,number>|null>(null),[countingDownResources,setCountingDownResources]=useState<ResourceId[]>([]),[inventoryCountingDown,setInventoryCountingDown]=useState(false),[showGuide,setShowGuide]=useState(false),[developerMode,setDeveloperMode]=useState(false),[toolbarHint,setToolbarHint]=useState<BuildMode|null>(null);
 const selectedRoadOwnerId=selected?.kind==='connection'?game?.roads[selected.id]?.ownerId:undefined;
 const selectedLongestPath=useMemo(()=>game&&selectedRoadOwnerId?longestRoutePath(game,selectedRoadOwnerId):[],[game,selectedRoadOwnerId]);
 const[diceNudge,setDiceNudge]=useState(0),[dicePhase,setDicePhase]=useState<'idle'|'bounce'|'wobble'>('idle'),[diceFaces,setDiceFaces]=useState<[number,number]|null>(null);
 const[cameraTilt,setCameraTilt]=useState(24),[cameraRotation,setCameraRotation]=useState(0);
 const productionEvents=useMemo(()=>resourcePops.flatMap(p=>p.kind==='gain'&&p.tileId?[{id:p.id,tileId:p.tileId,resource:p.resource,delayMs:p.delayMs}]:[]),[resourcePops]);
 const inventoryRef=useRef<{playerId:string;resources:Record<ResourceId,number>;eventCount:number}|null>(null),noticeTimer=useRef<number|null>(null),inventoryCountdownTimerRef=useRef<number|null>(null),noticeSequence=useRef(0),displayedInventoryRef=useRef<AnimatedInventory|null>(null),flightTimersRef=useRef<number[]>([]),flightStartsRef=useRef<Map<string,number>>(new Map()),countDueRef=useRef<Map<ResourceId,number>>(new Map()),boardCanvas=useRef<HTMLCanvasElement|null>(null),captureBoard=useRef<(()=>string)|null>(null),soundSequenceRef=useRef<{seed:number|null;sequence:number}>({seed:null,sequence:0}),autoRollKeyRef=useRef('');
 const prepareSavedGame=(loaded:GameState)=>{
  if(!loaded.worldClock)loaded.worldClock={...createWorldClock(),elapsedMinutes:Math.max(0,loaded.turnCount||0)*60};
  if(loaded.world&&loaded.rulesetId==='hexland-seafarers')loaded.world.oceanTiles=true;
  if(loaded.world&&!loaded.world.elevation)loaded.world.elevation=worldElevation(loaded.world);
  return loaded;
 };
 const canLoadGame=(savedGame:GameState)=>!!savedGame&&savedGame.phase!=='finished'&&savedGame.formatVersion===GAME_STATE_FORMAT_VERSION&&(savedGame.rulesetId==='hexland-traders-trade'&&!!savedGame.tradersTrade||savedGame.rulesetId==='hexland-barbarian-attack'&&!!savedGame.barbarianAttack||savedGame.rulesetId==='hexland-fishing'&&!!savedGame.fishing||(savedGame.rulesetId==='hexland-merchant-trains'||savedGame.rulesetId==='hexland-caravans')&&!!savedGame.merchantTrains||savedGame.rulesetId==='hexland-rivers'&&!!savedGame.rivers||savedGame.rulesetId==='hexland-cities-knights'&&!!savedGame.citiesKnights||savedGame.rulesetId===RULESET.id&&savedGame.rulesetVersion===RULESET.version||savedGame.rulesetId==='hexland-seafarers'&&(savedGame.expansion?.id==='island-crossing-v1'||savedGame.expansion?.id==='seafarers-world-v1'))&&Array.isArray(savedGame.players)&&!!savedGame.world?.nodes&&!!savedGame.world?.connections&&Number.isInteger(savedGame.startingPlayerIndex);
 useEffect(()=>{
  let cancelled=false;
  const load=async()=>{
   try{
    let unreadable=0;
    let saves=await listGameSaves(count=>{unreadable=count;});
    if(cancelled)return;
    if(unreadable)setSaveError(`${unreadable} saved game(s) could not be read by this version. The original data has been kept.`);
    if(!saves.length&&!unreadable){
     const legacy=initialSave();
     if(legacy){try{const game=prepareSavedGame(JSON.parse(legacy) as GameState);if(game.world&&Array.isArray(game.players)){const slot={id:newSaveId(),name:defaultSaveName(),updatedAt:Date.now(),game};await writeGameSave(slot);saves=[slot];}}catch{}}
    }
    if(!cancelled)setGameSaves(saves);
   }catch{if(!cancelled)setSaveError('Saved games could not be opened on this device.');}
   finally{if(!cancelled)setSavesLoaded(true);}
  };
  void load();return()=>{cancelled=true;};
 },[]);
 const canContinue=gameSaves.some(slot=>slot.expedition?slot.expedition.phase!=='finished':canLoadGame(slot.game));
 const loadSlot=(slot:GameSave)=>{
  if(slot.expedition){
   if(slot.expedition.phase==='finished')return;
   setExpeditionSession({state:slot.expedition,profiles:slot.expeditionProfiles,replay:slot.expeditionReplay??{scenario:slot.expedition.scenario,seed:slot.expedition.randomSeed,players:slot.expedition.players,commands:[],initialState:slot.expedition,partial:true},slot:{id:slot.id,name:slot.name}});
   setScreen('expedition-game');setRenamingId(null);return;
  }
  if(!canLoadGame(slot.game))return;
  enterGame(prepareSavedGame(slot.game),slot.game.players.every(player=>player.controller==='ai'),slot);
  setMode('inspect');setRenamingId(null);
 };
 const deleteSlot=async(slot:GameSave)=>{
  if(deletingSlot)return;
  setDeletingSlot(true);
  try{
   await deleteGameSave(slot.id);
   try{localStorage.removeItem('hexlands-save');}catch{}
   setGameSaves(current=>current.filter(item=>item.id!==slot.id));
   setDeleteSlotId(null);setSaveError('');
  }catch{setSaveError('Could not delete this saved game.');}
  finally{setDeletingSlot(false);}
 };
 const renameSlot=(slot:GameSave)=>{
  const name=saveNameDraft.trim().slice(0,60);if(!name)return;
  const updated={...slot,name};
  setGameSaves(current=>current.map(item=>item.id===slot.id?updated:item));
  if(activeSaveRef.current?.id===slot.id)activeSaveRef.current.name=name;
  void writeGameSave(updated).catch(()=>setSaveError('Could not save the new name.'));
  setRenamingId(null);
 };
 const availableActions=useMemo(()=>game?legalActions(game):[],[game]),canBuildSomething=availableActions.some(action=>action.type==='buildRoad'||action.type==='buildSettlement'||action.type==='upgrade'||action.type==='convertShip'),canTradeSomething=game?(()=>{
  const owner=currentPlayer(game),goods=[...RESOURCE_IDS,...(game.citiesKnights?['paper','cloth','coin'] as const:[])];
  const held=(id:string,good:typeof goods[number])=>good==='paper'||good==='cloth'||good==='coin'?game.citiesKnights?.commodities[id]?.[good]??0:game.players.find(p=>p.id===id)!.resources[good];
  return goods.some(give=>held(owner.id,give)>0&&(
   (RESOURCE_IDS.some(resource=>resource===give)&&held(owner.id,give)>=bankTradeRatioForPlayer(game,owner.id,give as typeof RESOURCE_IDS[number])&&RESOURCE_IDS.some(receive=>receive!==give&&game.bank[receive]>0))||
   (game.citiesKnights&&availableActions.some(a=>a.type==='bankTradeGoods'&&a.give===give))||
   game.players.some(p=>p.id!==owner.id&&goods.some(receive=>receive!==give&&held(p.id,receive)>0))
  ));
 })():false;
 const canPlayDevelopmentCard=useMemo(()=>{if(!game||game.phase!=='playing'||game.turnStep!=='actions')return false;const owner=currentPlayer(game);return owner.developmentCards.some(card=>{let command:GameCommand;if(card.type==='victoryPoint')return false;if(card.type==='knight')command={type:'playDevelopmentCard',playerId:owner.id,cardId:card.id};else if(card.type==='monopoly')command={type:'playDevelopmentCard',playerId:owner.id,cardId:card.id,resource:'wood'};else if(card.type==='yearOfPlenty'){const pair=RESOURCE_IDS.flatMap(first=>RESOURCE_IDS.map(second=>[first,second] as const)).find(([first,second])=>game.bank[first]>=(first===second?2:1)&&game.bank[second]>0);if(!pair)return false;command={type:'playDevelopmentCard',playerId:owner.id,cardId:card.id,resources:[pair[0],pair[1]]};}else{const connection=Object.values(game.world.connections).find(item=>constructionSiteReason(game,{type:'buildRoad',playerId:owner.id,connectionId:item.id})===undefined);if(!connection)return false;command={type:'playDevelopmentCard',playerId:owner.id,cardId:card.id,roadConnectionIds:[connection.id]};}return commandRejectionReason(game,command)===undefined;});},[game]);
 const updateSettings=(patch:Partial<UserSettings>)=>setSettings(current=>{const next={...current,...patch};try{localStorage.setItem('hexlands-settings',JSON.stringify(next));}catch{}if(patch.soundEffects!==undefined)setSoundEnabled(next.soundEffects);if(patch.soundVolume!==undefined)setSoundVolume(next.soundVolume/100);if(patch.musicVolume!==undefined)setMusicVolume(next.musicVolume/100);if(patch.music!==undefined){if(screen==='game'&&cloudPhase==='closing'){setMusicEnabled(next.music,'menu');if(next.music)setMusicDucked(true);}else setMusicEnabled(next.music,screen==='game'?'game':'menu');}return next;});
 useEffect(()=>{
  const click=(event:MouseEvent)=>{const button=event.target instanceof Element?event.target.closest('button'):null;if(button&&!button.disabled)playGameSound('uiClick');};
  document.addEventListener('click',click,true);return()=>document.removeEventListener('click',click,true);
 },[]);
 const enterGame=(next:GameState,isSpectator=false,slot?:GameSave)=>{
  if(!slot&&gameSaves.length>=MAX_GAME_SAVES){setSaveError('Save limit reached. Delete a saved game to make room.');setScreen('load');return;}
  pendingEntryRef.current={game:next,spectator:isSpectator,replayInitial:slot?.game?slot.replayInitial??next:next,replayPartial:slot?.game?(slot.replayPartial??!slot.replayInitial):false,slot:slot?{id:slot.id,name:slot.name}:{id:newSaveId(),name:defaultSaveName(gameSaves)}};
  boardReadyRef.current=false;setCloudPhase('closing');setSoundEnabled(settings.soundEffects);setMusicDucked(true);
 };
 const revealLoadingWorld=()=>{
  const pending=pendingEntryRef.current;if(!pending)return;
  pendingEntryRef.current=null;activeSaveRef.current=pending.slot;replayInitialRef.current={game:pending.replayInitial,partial:pending.replayPartial};
  setSessionFinished(false);setGame(pending.game);setScreen('game');setSpectator(pending.spectator);setViewedPlayerId(null);
  setCloudPhase('covered');
 };
 useEffect(()=>{
  if(cloudPhase==='covered'&&boardReadyRef.current)setCloudPhase('opening');
 },[cloudPhase]);
 useEffect(()=>{if(game?.phase==='finished')setSessionFinished(true);},[game?.phase]);
 const previousMusicScreen=useRef(screen);
 useEffect(()=>{
  if(screen==='menu'&&previousMusicScreen.current!=='menu')restartMenuMusic();
  previousMusicScreen.current=screen;
 },[screen]);
 useEffect(()=>{setAdaptiveMusicEnabled(settings.adaptiveMusic);setSoundEnabled(settings.soundEffects);setSoundVolume(settings.soundVolume/100);setInterfaceVolume(settings.interfaceVolume/100);setMusicVolume(settings.musicVolume/100);if(screen==='game'&&cloudPhase==='closing'){if(settings.music)setMusicDucked(true);else setMusicEnabled(false,'menu');return;}if(screen==='game'||screen==='expedition-game'){setMusicDucked(false);setMusicEnabled(settings.music,'game');}else{setMusicDucked(false);setMusicEnabled(settings.music,'menu');}},[screen,cloudPhase,settings.soundEffects,settings.music,settings.adaptiveMusic,settings.soundVolume,settings.interfaceVolume,settings.musicVolume]);
 useEffect(()=>{
  const tiles=game?Object.values(game.world.tiles):[],count=Math.max(1,tiles.length);
  const woodland=Math.min(1,tiles.filter(tile=>tile.terrainId==='forest').length/count*3);
  const coast=Math.min(1,tiles.filter(tile=>tile.terrainId==='lake').length/count*3);
  const settlement=Math.min(1,game?Object.keys(game.structures).length/8:0);
  const scene=settings.environment.lightingScene;
  const night=scene!=='live'?1-worldSolarLighting(LIGHTING_SCENE_PHASE[scene],'dayNight').sunIntensity/1.65:game?.worldClock&&settings.worldLighting==='dayNight'?1-worldSolarLighting(worldClockReading(game.worldClock).phase,'dayNight').sunIntensity/1.65:0;
  const reading=game?.worldClock?worldClockReading(game.worldClock):{day:1,phase:0};
  const weather=sampleAtmosphere(game?.seed??0,{x:0,y:0},reading.day-1+reading.phase,settings.environment.weatherMode);
  setEnvironmentAudio({enabled:settings.ambienceEnabled,volume:settings.ambienceVolume/100,weatherEnabled:settings.weatherAudioEnabled,weatherVolume:settings.weatherVolume/100,active:screen==='game'&&cloudPhase!=='closing',seafaring:!!game?.expansion,rain:weather.precipitation==='rain'?weather.precipitationIntensity:0,storm:weather.stormIntensity,thunderVolume:settings.environment.thunderVolume,mix:{woodland,coast,settlement,night,river:game?.rivers?.courses?.length?0.65:0}});
 },[game,screen,cloudPhase,settings.ambienceEnabled,settings.ambienceVolume,settings.weatherAudioEnabled,settings.weatherVolume,settings.worldLighting,settings.environment.weatherMode,settings.environment.lightingScene,settings.environment.thunderVolume]);
 useEffect(()=>{setTerrainHover(screen==='game'&&settings.ambienceEnabled?hoveredAmbience:null,settings.ambienceVolume/100);return()=>setTerrainHover(null,0);},[screen,hoveredAmbience,settings.ambienceEnabled,settings.ambienceVolume]);
 useEffect(()=>{if(screen!=='game')setAudioPerspective(undefined);},[screen]);
 useEffect(()=>()=>{setEnvironmentAudio({enabled:false,volume:0,active:false,mix:{woodland:0,coast:0,settlement:0,night:0}});},[]);
 const start=()=>{const gameSeed=window.crypto?.getRandomValues?window.crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*0x1_0000_0000);if(setupRuleset==='explorersPirates'){
  if(gameSaves.length>=MAX_GAME_SAVES){setSaveError('Save limit reached. Delete a saved game to make room.');setScreen('load');return;}
  const sphericalWorld=sphericalRegional?{seed:gameSeed,resolution:4,radiusMeters:1000000,centerCellId:'s:4:42'}:undefined;
  const state=createExplorationScenario(expeditionScenario,gameSeed,setupPlayers.map((_,index)=>'p'+(index+1)),sphericalWorld,geographyChoice==='legacy'?undefined:geographyPreset(geographyChoice));
  setExpeditionSession({state,replay:{scenario:expeditionScenario,seed:gameSeed,players:state.players,commands:[],...(state.geographyConfig?{geographyConfig:state.geographyConfig}:{}),...(sphericalWorld?{sphericalWorld}:{})},profiles:setupPlayers.map((p,i)=>({name:p.name.trim()||'Player '+(i+1),color:p.color,controller:p.controller})),slot:{id:newSaveId(),name:defaultSaveName(gameSaves)}});
  setScreen('expedition-game');return;
 }const playerDefs=setupPlayers.map((setup,index)=>{const color=PLAYER_COLORS.find(item=>item.value===setup.color)??PLAYER_COLORS[0];return{name:setup.name.trim()||`Player ${index+1}`,color:color.value,controller:setup.controller,strategy:setup.controller==='human'?'human':setup.difficulty};});const next=createGame({seed:gameSeed,...(geographyChoice==='legacy'?{}:{geographyConfig:geographyPreset(geographyChoice)}),players:playerDefs,ruleset:setupRuleset,...(supportsSphericalStandardMode(setupRuleset,seaPreset)&&sphericalRegional?{sphericalWorld:{seed:gameSeed,resolution:setupRuleset==='seafarers'&&['forgottenTribe','newWorld'].includes(seaPreset)?4:3,radiusMeters:1000000}}:{}),...(setupRuleset==='tradersBarbarians'?{tradersScenario}:{}),...(setupRuleset==='seafarers'?{seafarersPreset:seaPreset,seafarersModules:seaModules,clothSetup,...(seaPreset==='newWorld'?{newWorldPortSetup:'players' as const}:{})}:{})});const aiOnly=playerDefs.every(player=>player.controller==='ai');enterGame(next,aiOnly);setMode(aiOnly?'inspect':'settlement');setMessage('');};
 const updateSeatColor=(id:string,value:string)=>setSetupPlayers(current=>current.map(seat=>seat.id===id?{...seat,color:value}:seat));
 const commitAiDifficulty=(id:string,value:number)=>{const selected=['beginner','standard','strong'][Math.max(0,Math.min(2,Math.round(value)))] as AiDifficulty;setSetupPlayers(current=>current.map(seat=>seat.id===id?{...seat,difficulty:selected}:seat));setAiDifficultyDrafts(current=>({...current,[id]:selected==='beginner'?0:selected==='standard'?1:2}));};
 const addSetupPlayer=()=>{if(setupPlayers.length>=4)return;const id=`seat-${setupSeatSequenceRef.current++}`;setSetupPlayers(current=>{if(current.length>=4)return current;const available=PLAYER_COLORS.filter(color=>!current.some(seat=>seat.color===color.value));if(!available.length)return current;const color=available[Math.floor(Math.random()*available.length)]!;return[...current,{id,controller:'ai',color:color.value,name:`Player ${current.length+1}`,difficulty:'standard'}];});};
 useEffect(()=>{if(!showBuildMenu)return;const onOutsidePointerDown=(event:PointerEvent)=>{const target=event.target;if(target instanceof Node&&!buildDrawerRef.current?.contains(target)&&!buildToggleRef.current?.contains(target))setShowBuildMenu(false);};document.addEventListener('pointerdown',onOutsidePointerDown);return()=>document.removeEventListener('pointerdown',onOutsidePointerDown);},[showBuildMenu]);
 useEffect(()=>{
  if(!game||!activeSaveRef.current)return;
  const slot={...activeSaveRef.current,game,replayInitial:replayInitialRef.current?.game,replayPartial:replayInitialRef.current?.partial,updatedAt:Date.now()};
  let cancelled=false,persisted=false;
  const persist=()=>{
   if(cancelled||persisted)return;persisted=true;const started=performance.now();
   // Retain the latest-save key for older installations and test tools.
   try{localStorage.setItem('hexlands-save',JSON.stringify(game));}catch{}
   void writeGameSave(slot).then(()=>{
    setGameSaves(current=>[slot,...current.filter(item=>item.id!==slot.id)].sort((a,b)=>b.updatedAt-a.updatedAt));
   }).catch(()=>setSaveError('Your game could not be saved on this device.'));
   setDiagnosticTimings(previous=>({...previous,persistenceMs:performance.now()-started}));
  };
  const idleWindow=window as Window&{requestIdleCallback?:(callback:()=>void,options?:{timeout:number})=>number;cancelIdleCallback?:(handle:number)=>void};
  const idleHandle=idleWindow.requestIdleCallback?.(persist,{timeout:350}),timer=idleHandle===undefined?window.setTimeout(persist,0):undefined;
  window.addEventListener('pagehide',persist);
  return()=>{persist();cancelled=true;window.removeEventListener('pagehide',persist);if(idleHandle!==undefined)idleWindow.cancelIdleCallback?.(idleHandle);if(timer!==undefined)window.clearTimeout(timer);};
 },[game]);
 const lastDiceEventRef=useRef(0),lastDiceSeedRef=useRef<number|null>(null),diceTimersRef=useRef<number[]>([]),diceQueueRef=useRef<[number,number][]>([]),diceAnimationActiveRef=useRef(false);
 useEffect(()=>{
  if(!game)return;
  const rolls=game.events.filter(event=>event.type==='DiceRolled'),last=rolls[rolls.length-1];
  if(lastDiceSeedRef.current!==game.seed){lastDiceSeedRef.current=game.seed;lastDiceEventRef.current=last?.sequence??0;diceQueueRef.current=[];setDiceFaces(game.lastRoll??null);setDicePhase('idle');return;}
  if(last&&last.sequence<lastDiceEventRef.current){lastDiceEventRef.current=last.sequence;diceQueueRef.current=[];setDiceFaces(last.dice??null);setDicePhase('idle');return;}
  const unseen=rolls.filter(event=>event.sequence>lastDiceEventRef.current);if(!unseen.length)return;
  lastDiceEventRef.current=unseen[unseen.length-1]!.sequence;diceQueueRef.current.push(...unseen.map(event=>event.dice!));
  if(diceAnimationActiveRef.current)return;
  const schedule=(delay:number,callback:()=>void)=>diceTimersRef.current.push(window.setTimeout(callback,delay));
  const animateNext=()=>{const faces=diceQueueRef.current.shift();if(!faces){diceAnimationActiveRef.current=false;setDicePhase('idle');return;}diceAnimationActiveRef.current=true;setDicePhase('bounce');schedule(390,()=>playGameSound('dice'));for(let step=1;step<=6;step++){const spinningFaces:[number,number]=[((faces[0]+step)%6)+1,((faces[1]+step*2+2)%6)+1];schedule(step*100,()=>setDiceFaces(spinningFaces));}schedule(780,()=>{setDiceFaces(faces);setDicePhase('wobble');});schedule(1140,()=>{setDicePhase('idle');animateNext();});};
  animateNext();
 },[game]);
 useEffect(()=>()=>{for(const timer of diceTimersRef.current)window.clearTimeout(timer);diceTimersRef.current=[];diceQueueRef.current=[];diceAnimationActiveRef.current=false;},[]);
 useEffect(()=>{if(!game)return;const viewed=selectHudPlayer(game,spectator,viewedPlayerId),previous=inventoryRef.current;if(previous?.playerId===viewed.id){const changes=RESOURCE_IDS.map(resource=>({resource,delta:viewed.resources[resource]-previous.resources[resource]})).filter(item=>item.delta!==0);if(changes.length){setViewNotice({id:++noticeSequence.current,changes});if(noticeTimer.current)window.clearTimeout(noticeTimer.current);noticeTimer.current=window.setTimeout(()=>setViewNotice(null),3200);}}inventoryRef.current={playerId:viewed.id,resources:{...viewed.resources},eventCount:game.events.length};},[game,spectator,viewedPlayerId]);
 useEffect(()=>{
  if(!game)return;
  const viewed=selectHudPlayer(game,spectator,viewedPlayerId),shown=displayedInventoryRef.current;
  if(!shown||shown.seed!==game.seed||shown.playerId!==viewed.id||shown.eventCount>game.events.length){
   for(const timer of flightTimersRef.current)window.clearTimeout(timer);flightTimersRef.current=[];flightStartsRef.current.clear();countDueRef.current.clear();
   const initial={...viewed.resources};displayedInventoryRef.current={seed:game.seed,playerId:viewed.id,eventCount:game.events.length,shown:initial,pending:{wood:0,brick:0,ore:0,wheat:0,wool:0,water:0}};
   setDisplayedResources(initial);setResourcePops([]);return;
  }
  const fresh=game.events.slice(shown.eventCount);shown.eventCount=game.events.length;
  const sourcesByResource=Object.fromEntries(RESOURCE_IDS.map(resource=>[resource,[] as string[]])) as Record<ResourceId,string[]>;
  const flights:ResourcePop[]=[],flightDuration=1400,sequenceFrom=(key:string)=>{const now=performance.now(),next=flightStartsRef.current.get(key)??now,delayMs=Math.max(0,next-now);flightStartsRef.current.set(key,now+delayMs+250);return delayMs;};
  for(const event of fresh){
   if(event.type==='BankTradeCompleted'&&event.playerId===viewed.id){
    for(const resource of RESOURCE_IDS){const amount=Math.max(0,event.resources?.[resource]??0);for(let index=0;index<amount;index++)flights.push({id:++noticeSequence.current,playerId:viewed.id,fromCenter:true,resource,delayMs:sequenceFrom(`trade:${resource}`),kind:'gain'});}
   }
   if(event.type==='ResourceStolen'&&event.cardType!=='monopoly'&&event.otherPlayerId===viewed.id&&event.targetId){
    const tile=game.world.tiles[event.targetId],victimNodes=Object.values(game.structures).filter(item=>item.ownerId===viewed.id&&game.world.nodes[item.nodeId]?.adjacentTileIds.includes(event.targetId!));
    const source=victimNodes.sort((a,b)=>{const na=game.world.nodes[a.nodeId]!,nb=game.world.nodes[b.nodeId]!,cx=tile?1.5*tile.q:0,cy=tile?Math.sqrt(3)*(tile.r+tile.q/2):0;return Math.hypot(na.x-cx,na.y-cy)-Math.hypot(nb.x-cx,nb.y-cy);})[0];
    if(source)for(const resource of RESOURCE_IDS){const amount=event.resources?.[resource]??0;for(let i=0;i<amount;i++)flights.push({id:++noticeSequence.current,playerId:viewed.id,fromNodeId:source.nodeId,toTileId:event.targetId,resource,delayMs:sequenceFrom(`node:${source.nodeId}:${resource}`),kind:'theft'});}
   }
   if(event.playerId===viewed.id&&['RoadConstructed','SettlementConstructed','SettlementUpgraded'].includes(event.type)&&event.targetId){
    const isRoad=event.type==='RoadConstructed';for(const resource of RESOURCE_IDS){const amount=event.resources?.[resource]??0;for(let i=0;i<amount;i++)flights.push({id:++noticeSequence.current,playerId:viewed.id,fromInventory:true,...(isRoad?{toConnectionId:event.targetId}:{toNodeId:event.targetId}),resource,delayMs:sequenceFrom('construction-spend'),kind:'spend'});}
   }
   if(event.playerId!==viewed.id||!['ResourcesProduced','StartingResourcesGranted','TerritoryDiscovered'].includes(event.type))continue;
   for(const resource of RESOURCE_IDS){const amount=Math.max(0,event.resources?.[resource]??0);if(!amount)continue;const tiles=event.sourceTiles?.[resource]??[];for(const tileId of tiles.slice(0,amount))if(game.world.tiles[tileId])sourcesByResource[resource].push(tileId);let remaining=amount-Math.min(amount,tiles.length);const fallback=event.type==='TerritoryDiscovered'&&event.targetId?event.targetId:event.sourceTileId&&game.world.tiles[event.sourceTileId]?event.sourceTileId:event.targetId&&game.world.nodes[event.targetId]?game.world.nodes[event.targetId].adjacentTileIds.find(tileId=>game.world.tiles[tileId]?.deposits[0]?.resourceId===resource):undefined;if(fallback)while(remaining-->0)sourcesByResource[resource].push(fallback);}
  }
  const target={...viewed.resources},countClock=performance.now();
  for(const resource of RESOURCE_IDS){
   const change=target[resource]-shown.shown[resource]-shown.pending[resource];if(!change)continue;
   const amount=Math.abs(change),sources=sourcesByResource[resource],resourceFlights=flights.filter(flight=>flight.resource===resource),gainFlights=resourceFlights.filter(flight=>flight.kind==='gain'&&flight.fromCenter);
   for(const tileId of sources){const delayMs=sequenceFrom(`tile:${tileId}:${resource}`),flight:ResourcePop={id:++noticeSequence.current,playerId:viewed.id,tileId,resource,delayMs,kind:'gain'};gainFlights.push(flight);flights.push(flight);}
   const animatedGains=Math.min(change>0?amount:0,gainFlights.length),delayedGain=change>0?animatedGains:0;
   shown.shown[resource]+=change>0?amount-delayedGain:0;shown.pending[resource]+=change>0?delayedGain:-amount;
   const removalFlights=resourceFlights.filter(flight=>flight.kind==='theft'||flight.kind==='spend').sort((a,b)=>a.delayMs-b.delayMs),inventoryChangeFlights=change<0?removalFlights:[];
   if(change<0)setCountingDownResources(current=>current.includes(resource)?current:[...current,resource]);
   for(let index=0;index<amount;index++){
    const incoming=change>0,flight=incoming?gainFlights[index]:inventoryChangeFlights[index],wait=flight?flight.delayMs+(flight.kind==='spend'?820:flightDuration):0,timer=window.setTimeout(()=>{flightTimersRef.current=flightTimersRef.current.filter(id=>id!==timer);const current=displayedInventoryRef.current;if(!current||current.playerId!==viewed.id||current.seed!==game.seed)return;current.pending[resource]-=change>0?1:-1;current.shown[resource]=Math.max(0,current.shown[resource]+(change>0?1:-1));setDisplayedResources({...current.shown});if(change<0){setInventoryCountingDown(true);if(inventoryCountdownTimerRef.current)window.clearTimeout(inventoryCountdownTimerRef.current);inventoryCountdownTimerRef.current=window.setTimeout(()=>setInventoryCountingDown(false),420);}},wait);
    flightTimersRef.current.push(timer);
   }
   if(change<0){const clearCountdown=window.setTimeout(()=>setCountingDownResources(current=>current.filter(item=>item!==resource)),Math.max(...inventoryChangeFlights.map(flight=>flight.delayMs+(flight.kind==='spend'?820:flightDuration)),0)+180);flightTimersRef.current.push(clearCountdown);}
  }
  setDisplayedResources({...shown.shown});
  if(flights.length){setResourcePops(current=>[...current,...flights]);const removeTimer=window.setTimeout(()=>{setResourcePops(current=>current.filter(pop=>!flights.some(flight=>flight.id===pop.id)));flightTimersRef.current=flightTimersRef.current.filter(id=>id!==removeTimer);},Math.max(...flights.map(flight=>flight.delayMs+(flight.kind==='spend'?820:flightDuration)))+220);flightTimersRef.current.push(removeTimer);}
 },[game,spectator,viewedPlayerId]);
 useEffect(()=>()=>{for(const timer of flightTimersRef.current)window.clearTimeout(timer);},[]);
 useEffect(()=>{if(!resourcePops.length)return;const frame=window.requestAnimationFrame(()=>{for(const flight of resourcePops){const element=document.querySelector<HTMLElement>(`[data-resource-flight="${flight.id}"]`);if(!element)continue;const source=flight.fromInventory?document.querySelector<SVGElement>(`.topbar .resource[data-resource-hud="${flight.resource}"] .resource-icon`):element;if(flight.fromCenter){const layer=element.parentElement?.getBoundingClientRect();if(layer){element.style.left=`${layer.width/2}px`;element.style.top=`${layer.height/2}px`;}}const from=source?.getBoundingClientRect();if(!from)continue;if(flight.fromInventory){element.style.left=`${from.left+from.width/2}px`;element.style.top=`${from.top+from.height/2}px`;}const target=flight.kind==='gain'?document.querySelector<SVGElement>(`.topbar .resource[data-resource-hud="${flight.resource}"] .resource-icon`):document.querySelector<HTMLElement>(`[data-flight-target="${flight.id}"]`),to=target?.getBoundingClientRect();if(!to)continue;element.style.setProperty('--flight-x',`${to.left+to.width/2-(from.left+from.width/2)}px`);element.style.setProperty('--flight-y',`${to.top+to.height/2-(from.top+from.height/2)}px`);element.style.setProperty('--flight-delay',`${flight.delayMs}ms`);element.classList.add('flight-ready');}});return()=>window.cancelAnimationFrame(frame);},[resourcePops]);
 useEffect(()=>{if(game?.phase==='setup'&&currentPlayer(game).controller==='human')setMode(previous=>game.pendingSetupSettlementNodeId?(previous==='ship'?'ship':'road'):'settlement');else if(game?.turnStep==='moveRobber'&&currentPlayer(game).controller==='human'&&!spectator)setMode('robber');else if((game?.phase==='playing'&&game.turnStep==='awaitRoll')&&mode!=='inspect')setMode('inspect');},[game,spectator,mode]);
 const [goldTradeReady,setGoldTradeReady]=useState(false);
 const goldTradePending=!!game&&game.turnStep==='chooseGold'&&game.players.some(player=>player.controller==='human'&&(game.pendingGold?.[player.id]??0)>0);
 useEffect(()=>{setGoldTradeReady(false);if(!goldTradePending)return;setModal(false);const timer=window.setTimeout(()=>setGoldTradeReady(true),1000);return()=>window.clearTimeout(timer);},[goldTradePending,game?.seed]);
 useEffect(()=>{
  if(!game||aiRuntime)return;
  let cancelled=false;
  void import('@hexlands/ai').then(module=>{if(!cancelled)setAiRuntime(module);}).catch(()=>{if(!cancelled)setMessage('Computer players could not load. Return to the menu and try again.');});
  return()=>{cancelled=true;};
 },[!!game,aiRuntime]);
 useEffect(()=>{if(ambient.active||!aiRuntime||!game?.merchantTrains?.ballot)return;const next=aiRuntime.resolveAiWagonVotes(game);if(next!==game)setGame(next);},[game,aiRuntime,ambient.active]);
 useEffect(()=>{if(ambient.active||!aiRuntime||!game||(game.turnStep!=='chooseGold'&&game.turnStep!=='chooseFleetResource'))return;const next=aiRuntime.resolveAiDiscards(game);if(next!==game)setGame(next);},[game,aiRuntime,ambient.active]);
 useEffect(()=>{if(ambient.active||!aiRuntime||!game||game.turnStep!=='discard')return;const hasAiDiscard=game.players.some(item=>item.controller==='ai'&&game.pendingDiscards[item.id]!==undefined);if(hasAiDiscard){const next=aiRuntime.resolveAiDiscards(game);if(next!==game)setGame(next);}},[game,aiRuntime,ambient.active]);
 const aiTurnDelay=settings.aiTurnSpeed==='slow'?1200:settings.aiTurnSpeed==='fast'?140:650;
 useEffect(()=>{if(ambient.active||!aiRuntime||!game?.citiesKnights)return;const next=aiRuntime.resolveAiCitiesDecisions(game);if(next!==game)setGame(next);},[game,aiRuntime,ambient.active]);
 useEffect(()=>{if(ambient.active||!aiRuntime||!game?.pendingGoodsTrade)return;const command=aiRuntime.evaluateGoodsTradeResponse(game);if(!command)return;const timer=window.setTimeout(()=>setGame(previous=>{if(!previous)return previous;const result=dispatch(previous,command);return result.ok?result.state:previous;}),600);return()=>window.clearTimeout(timer);},[game,aiRuntime,ambient.active]);
 useEffect(()=>{if(ambient.active||!aiRuntime||!game?.pendingTrade)return;const command=aiRuntime.evaluateTradeResponse(game);if(!command)return;const timer=window.setTimeout(()=>setGame(previous=>{if(!previous)return previous;const result=dispatch(previous,command);return result.ok?result.state:previous;}),600);return()=>window.clearTimeout(timer);},[game,aiRuntime,ambient.active]);
 useEffect(()=>{if(ambient.active||!aiRuntime||!game||game.merchantTrains?.ballot||game.pendingTrade||game.pendingGoodsTrade||game.citiesKnights?.decisions.length||game.phase==='finished'||currentPlayer(game).controller!=='ai'||(spectator&&!autoPlay)||modal||showDevelopment)return;const timer=window.setTimeout(()=>setGame(aiRuntime.playAiTurn(game,spectator&&settings.aiTurnSpeed!=='fast'?1:12)),aiTurnDelay);return()=>window.clearTimeout(timer);},[ambient.active,game,spectator,autoPlay,aiTurnDelay,modal,showDevelopment,settings.aiTurnSpeed,aiRuntime]);
 const act=(command:GameCommand)=>{if(ambient.active||!game)return;const dispatchStarted=performance.now();const result=dispatch(game,command);setDiagnosticTimings(previous=>({...previous,dispatchMs:performance.now()-dispatchStarted}));if(result.ok){setMessage('');const next=result.state;setGame(next);if((next.forgotten?.heldPorts[command.playerId]?.length??0)>(game.forgotten?.heldPorts[command.playerId]?.length??0))setShowObjectives(true);if(game.phase==='setup')setMode(command.type==='buildSettlement'?'road':'settlement');if((command.type==='buildRoad'||command.type==='buildShip'||command.type==='buildBridge')&&next.phase==='playing'&&next.turnStep==='actions')setMode(legalActions(next).some(action=>action.type===command.type)?(command.type==='buildBridge'?'bridge':command.type==='buildShip'?'ship':'road'):'inspect');if(command.type==='bankTrade')setModal(false);if(command.type==='buyDevelopmentCard'||command.type==='playDevelopmentCard')setShowDevelopment(false);if(command.type==='moveRobber')setSelectedRobberTileId(null);if(command.type==='movePirate')setSelectedPirateTileId(null);if(command.type==='moveShip'){setMovingShipId(null);setMode('inspect');}}else{setMessage(result.reason);setHovered(current=>current?{...current,reason:result.reason}:current);}};
 const [shipTradePortId,setShipTradePortId]=useState<string|null>(null),[portTrade,setPortTrade]=useState<{portId:string;sequence:number}|null>(null);
 const actTrades=(commands:GameCommand[])=>{if(ambient.active||!game||!commands.length)return;const started=performance.now();let next=game;for(const command of commands){const result=dispatch(next,command);if(!result.ok){setMessage(result.reason);return;}next=result.state;}setDiagnosticTimings(previous=>({...previous,dispatchMs:performance.now()-started}));setGame(next);if(shipTradePortId)setPortTrade(previous=>({portId:shipTradePortId,sequence:(previous?.sequence??0)+1}));setShipTradePortId(null);setModal(false);};
 const navalAudioRef=useRef<{seed:number;sequence:number;ships:number;forts:Record<string,number>}|null>(null);
 useEffect(()=>{
  if(!game){navalAudioRef.current=null;return;}
  const sequence=Math.max(0,...game.events.map(event=>event.sequence));
  const ships=Object.keys(game.expansion?.ships??{}).length;
  const forts=Object.fromEntries(Object.values(game.naval?.fortresses??{}).map(f=>[f.nodeId,f.remaining]));
  const previous=navalAudioRef.current;
  if(previous?.seed===game.seed){
   const attack=game.events.find(event=>event.sequence>previous.sequence&&event.type==='FortressAttacked');
   if(attack){const node=attack.targetId?game.world.nodes[attack.targetId]:undefined,x=node?.x??0,y=node?.y??0;
    if(ships<previous.ships){playNavalSound('timber-crack',x,y);playNavalSound('ship-submerge',x,y);playNavalSound('water-splash',x,y);}
    if(attack.targetId&&(forts[attack.targetId]??3)<(previous.forts[attack.targetId]??3))playNavalSound('stone-fall',x,y);
   }
  }
  navalAudioRef.current={seed:game.seed,sequence,ships,forts};
 },[game]);
 useEffect(()=>{if(!game)return;const latest=game.events.reduce((max,event)=>Math.max(max,event.sequence),0);if(soundSequenceRef.current.seed!==game.seed){soundSequenceRef.current={seed:game.seed,sequence:latest};return;}for(const event of game.events){if(event.sequence<=soundSequenceRef.current.sequence)continue;if(event.type==='ResourcesProduced'){
  const local=selectHudPlayer(game,spectator,viewedPlayerId);
  if(event.playerId===local.id){if(event.resources?.wood)playGameSound('saw');if(event.resources?.wool)playGameSound('sheep');}
  for(let i=0;i<Math.min(3,Object.values(event.resources??{}).reduce((sum,value)=>sum+(value??0),0));i++)window.setTimeout(()=>playGameSound('resource'),i*90);
 }else if(['RoadConstructed','SettlementConstructed','SettlementUpgraded'].includes(event.type))playGameSound('build');else if(event.type==='BankTradeCompleted')playGameSound('trade');else if(event.type==='RobberMoved'&&event.targetId){const terrain=game.world.tiles[event.targetId]?.terrainId;playGameSound(terrain==='mountain'||terrain==='clay'?'banditGravel':terrain==='forest'||terrain==='pasture'||terrain==='farmland'?'banditGrass':'banditTrail');}else if(event.type==='ResourceStolen')playGameSound('robber');else if(event.type==='GameWon'){const local=selectHudPlayer(game,spectator,viewedPlayerId);playGameSound(!spectator&&local.controller==='human'&&local.id!==event.playerId?'defeat':'victory');}}soundSequenceRef.current.sequence=latest;},[game,settings.soundEffects,spectator,viewedPlayerId]);
 useEffect(()=>{if(ambient.active||!game||!settings.autoRoll||spectator||game.phase!=='playing'||game.turnStep!=='awaitRoll'||currentPlayer(game).controller!=='human')return;const player=currentPlayer(game),key=`${game.seed}:${game.turnCount}:${player.id}`;if(autoRollKeyRef.current===key)return;autoRollKeyRef.current=key;const timer=window.setTimeout(()=>act({type:'rollDice',playerId:player.id}),950);return()=>{window.clearTimeout(timer);autoRollKeyRef.current='';};},[ambient.active,game,settings.autoRoll,spectator]);
 const [inspectedFishingGround,setInspectedFishingGround]=useState<string|null>(null);
 const onPick=(kind:'node'|'connection'|'tile',id:string)=>{setSelected({kind,id});if(!game)return;const active=currentPlayer(game);if(mode==='inspect'&&kind==='node'&&game.citiesKnights&&game.phase!=='setup'&&game.structures[id]?.level===2){setCityDetailsNode(id);return;}if(active.controller!=='human')return;if(mode==='inspect'&&kind==='connection'&&game.expansion?.ships[id]?.ownerId===active.id&&game.turnStep==='actions'){setMovingShipId(id);return;}if(mode==='inspect'&&kind==='node'){const structure=game.structures[id];if(structure?.ownerId===active.id&&structure.level===1&&game.phase==='playing'&&game.turnStep==='actions'){setUpgradePopupNodeId(id);return;}}if(game.turnStep==='moveRobber'&&kind==='tile'&&game.expansion&&!game.naval&&game.expansion.modules?.pirate!==false&&game.world.tiles[id]?.terrainId==='lake'){const victims=pirateVictims(game,id,active.id);if(victims.length>1||game.expansion?.cloth?.official===true&&victims.some(v=>(game.expansion?.cloth?.holdings[v.id]??0)>0)){setSelectedPirateTileId(id);return;}act({type:'movePirate',playerId:active.id,tileId:id,...(victims[0]?{stealFromPlayerId:victims[0].id}:{})});return;}if(game.turnStep==='moveRobber'&&kind==='tile'){const victims=robberVictimsForTile(game,active.id,id);if(victims.length>1){setSelectedRobberTileId(id);return;}act({type:'moveRobber',playerId:active.id,tileId:id,...(victims[0]?{stealFromPlayerId:victims[0].id}:{})});return;}if(mode==='moveShip'&&kind==='connection'&&movingShipId)act({type:'moveShip',playerId:active.id,fromConnectionId:movingShipId,connectionId:id});const placement:WorldActionDescriptor<GameCommand>|undefined=
  mode==='ship'?{id:mode,targetKind:'connection',confirmation:'immediate',commandForTarget:connectionId=>({type:'buildShip',playerId:active.id,connectionId})}:
  mode==='bridge'?{id:mode,targetKind:'connection',confirmation:'immediate',commandForTarget:connectionId=>({type:'buildBridge',playerId:active.id,connectionId})}:
  mode==='road'?{id:mode,targetKind:'connection',confirmation:'immediate',commandForTarget:connectionId=>({type:'buildRoad',playerId:active.id,connectionId})}:
  mode==='settlement'?{id:mode,targetKind:'node',confirmation:'immediate',commandForTarget:nodeId=>({type:'buildSettlement',playerId:active.id,nodeId})}:
  mode==='upgrade'?{id:mode,targetKind:'node',confirmation:'immediate',commandForTarget:nodeId=>({type:'upgrade',playerId:active.id,nodeId})}:undefined;
 const command=resolveWorldAction(placement,kind,id);if(command)act(command);};
 const feedbackDialog=feedbackOpen&&<FeedbackDialog game={game} expedition={screen==='expedition-game'?expeditionStateRef.current??expeditionSession?.state:undefined} graphics={{graphicsQuality:settings.graphicsQuality,waterQuality:settings.waterQuality,adaptiveResolution:settings.adaptiveResolution,worldLighting:settings.worldLighting}} timings={diagnosticTimings} capture={game&&captureBoard.current?()=>captureBoard.current?.()??'':undefined} onClose={()=>setFeedbackOpen(false)}/>;
 const replayMenuInput=settingsOpen&&screen==='menu'&&<input ref={replayFileRef} type="file" accept=".json,application/json" hidden onChange={event=>{void openReplayFile(event.target.files?.[0]);event.target.value='';}}/>;
 const settingsDialog=settingsOpen&&<div className="overlay settings-overlay" onClick={()=>setSettingsOpen(false)}><section ref={settingsDialogRef} tabIndex={-1} className="settings-panel" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={event=>event.stopPropagation()}><header className="popup-topbar"><h2 id="settings-title">Settings</h2><button className="settings-close" onClick={()=>setSettingsOpen(false)} aria-label="Close settings">×</button></header><div className="dialog-scroll-body"><MobileDisplayControls/>{(screen==='game'||screen==='expedition-game')&&<div className="settings-row"><span><b>Ambient view</b><small>Watch the world with gameplay paused and the HUD hidden.</small></span><button onClick={()=>{setSettingsOpen(false);ambient.enter();}}>Enter ambient view</button></div>}<details className="settings-about"><summary>About</summary><p>Version {BUILD_VERSION}</p><p>Build ID: {BUILD_ID}</p></details><label className="settings-row"><span><b>Static menu background</b><small>Use a still image to reduce graphics use on the main menu.</small></span><input type="checkbox" checked={settings.staticMenu} onChange={event=>updateSettings({staticMenu:event.target.checked})}/></label><label className="settings-row"><span><b>Paintover visuals</b><small>Turn off to use the original terrain, lighting and water.</small></span><input type="checkbox" checked={settings.paintover} onChange={event=>updateSettings({paintover:event.target.checked})}/></label><label className="settings-row"><span><b>Lighting scene</b><small>Preview a time of day and weather combination.</small></span><select value={settings.environment.lightingScene} onChange={e=>{
 const lightingScene=e.target.value as LightingScene;
 const weatherMode=lightingScene==='storm'?'rainstorm':lightingScene==='rainfall'?'rainfall':lightingScene==='overcast'?'overcast':lightingScene==='live'?'daily':'clear';
 updateSettings({environment:{...settings.environment,lightingScene,weatherMode}});
 }}>{LIGHTING_SCENES.map(scene=><option key={scene} value={scene}>{({live:'Live',morning:'Clear morning',midday:'Bright midday',overcast:'Overcast afternoon',rainfall:'Rainfall',golden:'Golden hour',twilight:'Twilight',night:'Clear night',storm:'Storm'} as const)[scene]}</option>)}</select></label><label className="settings-row"><span><b>World lighting</b><small>Follow the simulated world clock.</small></span><select value={settings.worldLighting} onChange={e=>updateSettings({worldLighting:e.target.value as WorldLightingMode})}><option value="fixed">Fixed daylight</option><option value="daylight">Dynamic daylight</option><option value="dayNight">Day and night</option></select></label><label className="settings-row"><span><b>Dynamic wind</b><small>Let wind direction and strength change over time.</small></span><input type="checkbox" checked={settings.environment.dynamicWind} onChange={e=>updateSettings({environment:{...settings.environment,dynamicWind:e.target.checked}})}/></label><label className="settings-row"><span><b>Contextual hints</b><small>Show optional gameplay tips. Required decisions remain visible.</small></span><input type="checkbox" checked={settings.contextualHints} onChange={event=>updateSettings({contextualHints:event.target.checked})}/></label><label className="settings-row"><span><b>Reduced motion</b><small>Slow environmental animation.</small></span><input type="checkbox" checked={settings.environment.reducedMotion} onChange={e=>updateSettings({environment:{...settings.environment,reducedMotion:e.target.checked}})}/></label><label className="settings-row"><span><b>Compass</b><small>Show the world compass.</small></span><input type="checkbox" checked={settings.showCompass} onChange={e=>updateSettings({showCompass:e.target.checked})}/></label><label className="settings-row"><span><b>Auto-roll dice</b><small>Roll automatically when your turn begins.</small></span><input type="checkbox" checked={settings.autoRoll} onChange={event=>updateSettings({autoRoll:event.target.checked})}/></label><label className="settings-row"><span><b>Sound effects</b><small>Dice, resources, building, trading and robber sounds.</small></span><input type="checkbox" checked={settings.soundEffects} onChange={event=>updateSettings({soundEffects:event.target.checked})}/></label><label className="settings-row"><span><b>Adaptive soundtrack</b><small>Respond to local weather and time of day.</small></span><input type="checkbox" checked={settings.adaptiveMusic} onChange={event=>updateSettings({adaptiveMusic:event.target.checked})}/></label><label className="settings-row"><span><b>Music</b><small>Menu and game soundtracks.</small></span><input type="checkbox" checked={settings.music} onChange={event=>updateSettings({music:event.target.checked})}/></label><label className="settings-row settings-volume-row"><span><b>Sound volume</b><small>Effects · {settings.soundVolume}%</small></span><input aria-label="Sound volume" type="range" min="0" max="100" value={settings.soundVolume} onChange={event=>updateSettings({soundVolume:Number(event.target.value)})}/></label><label className="settings-row settings-volume-row"><span><b>Music volume</b><small>Music · {settings.musicVolume}%</small></span><input aria-label="Music volume" type="range" min="0" max="100" value={settings.musicVolume} onChange={event=>updateSettings({musicVolume:Number(event.target.value)})}/></label><label className="settings-row"><span><b>Environmental ambience</b><small>Wind, shore and woodland sounds.</small></span><input type="checkbox" checked={settings.ambienceEnabled} onChange={event=>updateSettings({ambienceEnabled:event.target.checked})}/></label><label className="settings-row settings-volume-row"><span><b>Ambience volume</b><small>{settings.ambienceVolume}%</small></span><input aria-label="Ambience volume" type="range" min="0" max="100" value={settings.ambienceVolume} onChange={event=>updateSettings({ambienceVolume:Number(event.target.value)})}/></label><label className="settings-row"><span><b>Weather audio</b><small>Rain and thunder independently of ambience.</small></span><input type="checkbox" checked={settings.weatherAudioEnabled} onChange={event=>updateSettings({weatherAudioEnabled:event.target.checked})}/></label><label className="settings-row settings-volume-row"><span><b>Weather volume</b><small>{settings.weatherVolume}%</small></span><input aria-label="Weather volume" type="range" min="0" max="100" value={settings.weatherVolume} onChange={event=>updateSettings({weatherVolume:Number(event.target.value)})}/></label><label className="settings-row settings-volume-row"><span><b>Interface volume</b><small>{settings.interfaceVolume}%</small></span><input aria-label="Interface volume" type="range" min="0" max="100" value={settings.interfaceVolume} onChange={event=>updateSettings({interfaceVolume:Number(event.target.value)})}/></label><label className="settings-row"><span><b>Weather</b><small>Daily weather follows the game clock. Choose a fixed condition to preview it.</small></span><select value={settings.environment.weatherMode} onChange={e=>updateSettings({environment:{...settings.environment,weatherMode:e.target.value as WeatherMode}})}><option value="daily">Daily</option>{WEATHER_IDS.map(id=><option key={id} value={id}>{WEATHER_CONFIGS[id].label}</option>)}</select></label><label className="settings-row settings-volume-row"><span><b>Lightning intensity</b><small>Set to zero to disable flashes.</small></span><input aria-label="Lightning intensity" type="range" min="0" max="100" value={Math.round(settings.environment.lightningIntensity*100)} onChange={e=>updateSettings({environment:{...settings.environment,lightningIntensity:Number(e.target.value)/100}})}/></label><label className="settings-row settings-volume-row"><span><b>Thunder volume</b><small>Relative to weather volume.</small></span><input aria-label="Thunder volume" type="range" min="0" max="100" value={Math.round(settings.environment.thunderVolume*100)} onChange={e=>updateSettings({environment:{...settings.environment,thunderVolume:Number(e.target.value)/100}})}/></label><label className="settings-row"><span><b>Graphics quality</b><small>Controls rendering resolution, shadows and water detail.</small></span><select value={settings.graphicsQuality} onChange={e=>{const quality=e.target.value as GraphicsPreset;updateSettings({graphicsQuality:quality,...(quality==='custom'?{}:{waterQuality:graphicsProfile(quality).water})});}}>{['low','medium','high','ultra','custom'].map(q=><option key={q}>{q}</option>)}</select></label><label className="settings-row"><span><b>Adaptive resolution</b><small>Adjust render resolution gradually when frame rates change.</small></span><input type="checkbox" checked={settings.adaptiveResolution} onChange={event=>updateSettings({adaptiveResolution:event.target.checked})}/></label><label className="settings-row"><span><b>Water quality</b><small>Reflection resolution and ocean detail.</small></span><select value={settings.waterQuality} onChange={event=>updateSettings({waterQuality:event.target.value as UserSettings['waterQuality'],graphicsQuality:'custom'})}>{['low','medium','high','ultra'].map(q=><option key={q}>{q}</option>)}</select></label><label className="settings-row"><span><b>AI turn speed</b><small>How quickly computer players take their turns.</small></span><select value={settings.aiTurnSpeed} onChange={event=>updateSettings({aiTurnSpeed:event.target.value as UserSettings['aiTurnSpeed']})}><option value="slow">Slow</option><option value="normal">Normal</option><option value="fast">Fast</option></select></label><label className="settings-row"><span><b>Placement options</b><small>Show legal road lines and building spots.</small></span><input type="checkbox" checked={settings.placementOptions} onChange={event=>updateSettings({placementOptions:event.target.checked})}/></label><label className="settings-row"><span><b>Resource numbers</b><small>Show or hide number markers on the hexes.</small></span><input type="checkbox" checked={settings.showResourceNumbers} onChange={event=>updateSettings({showResourceNumbers:event.target.checked})}/></label><label className="settings-row"><span><b>Road player colors</b><small>Show player colored lines along road edges.</small></span><input type="checkbox" checked={settings.showRoadHighlight} onChange={event=>updateSettings({showRoadHighlight:event.target.checked})}/></label><label className="settings-row"><span><b>Show port indicators</b><small>Trade ratios and resource icons beside the docks.</small></span><input type="checkbox" checked={settings.showPortIndicators} onChange={event=>updateSettings({showPortIndicators:event.target.checked})}/></label><label className="settings-row"><span><b>Hex borders</b><small>Show the outlines between terrain tiles.</small></span><input type="checkbox" checked={settings.hexBorders} onChange={event=>updateSettings({hexBorders:event.target.checked})}/></label><label className="settings-row settings-volume-row"><span><b>Terrain color transition</b><small>{settings.terrainTransitionAmount===0?'Off':`${settings.terrainTransitionAmount}% blend strength`} · soften terrain and shoreline color changes</small></span><input aria-label="Terrain color transition width" type="range" min="0" max="100" value={settings.terrainTransitionAmount} onChange={event=>updateSettings({terrainTransitionAmount:Number(event.target.value)})}/></label>{DEV_TOOLS&&<label className="settings-row"><span><b>Developer inspection</b><small>Show renderer diagnostics.</small></span><input type="checkbox" checked={developerMode} onChange={event=>setDeveloperMode(event.target.checked)}/></label>}</div>{replayMenuInput}{screen==='menu'&&saveError&&<p role="alert">{saveError}</p>}<footer className="dialog-footer settings-dialog-footer">{screen==='menu'&&<button onClick={()=>replayFileRef.current?.click()}>Open replay</button>}{screen==='game'&&<button onClick={exportReplay} title="Full replay includes all players’ private information">Export replay</button>}<button onClick={()=>{setSettingsOpen(false);setFeedbackOpen(true);}}>Feedback</button>{screen==='game'&&<button onClick={()=>{setSettingsOpen(false);returnToMenuMusic(settings.music);setScreen('menu');setGame(null);}}>Save &amp; Main Menu</button>}<button className="primary settings-done" onClick={()=>setSettingsOpen(false)}>Save</button></footer></section></div>;
 const cloudCurtain=cloudPhase!=='hidden'&&<CloudCurtain phase={cloudPhase}
  recovery={mapLoadingStalled?<div className="map-loading-recovery" role="status">
   <b>The map is taking longer than expected.</b>
   <span>Try a lower graphics setting to reduce memory use.</span>
   <button onClick={()=>{updateSettings({graphicsQuality:'low',waterQuality:'low',adaptiveResolution:true});boardReadyRef.current=false;setMapRecoveryAttempt(n=>n+1);}}>Retry with low graphics</button>
   <button onClick={()=>{setCloudPhase('hidden');setScreen('menu');setGame(null);returnToMenuMusic(settings.music);}}>Main menu</button>
  </div>:undefined}
  onMotionEnd={()=>{if(cloudPhase==='closing')revealLoadingWorld();else if(cloudPhase==='opening')setCloudPhase('hidden');}}/>;
 if(screen==='expedition-game'&&expeditionSession)return <><Suspense fallback={<p>Loading…</p>}>
  <ExpeditionGame key={expeditionSession.slot.id} onRematch={()=>{
   const seed=window.crypto.getRandomValues(new Uint32Array(1))[0]!;
   const sphericalWorld=expeditionSession.replay?.sphericalWorld?{...expeditionSession.replay.sphericalWorld,seed}:undefined;
   const state=createExplorationScenario(expeditionSession.state.scenario,seed,expeditionSession.state.players,sphericalWorld,expeditionSession.state.geographyConfig);
   setExpeditionSession({...expeditionSession,state,replay:{scenario:state.scenario,seed,players:state.players,commands:[],...(state.geographyConfig?{geographyConfig:state.geographyConfig}:{}),...(sphericalWorld?{sphericalWorld}:{})},slot:{id:newSaveId(),name:defaultSaveName(gameSaves)}});
  }} onStateChange={state=>{expeditionStateRef.current=state;}} settings={settings} ambientView={ambient} onAmbientSettings={updateSettings} dismissedGuidance={dismissedGuidance} onDismissGuidance={dismissGuidance} onSettings={()=>setSettingsOpen(true)} initialReplay={expeditionSession.replay} profiles={expeditionSession.profiles} initialState={expeditionSession.state} onBack={()=>{returnToMenuMusic(settings.music);expeditionStateRef.current=null;setScreen('menu');}}
   onSave={async (state,replay)=>{
    const slot:GameSave={...expeditionSession.slot,updatedAt:Date.now(),expedition:state,expeditionProfiles:expeditionSession.profiles,expeditionReplay:replay};
    await writeGameSave(slot);
    setGameSaves(current=>[slot,...current.filter(item=>item.id!==slot.id)]);
   }}/>
 </Suspense>{settingsDialog}{feedbackDialog}</>;
 if(DEV_TOOLS&&screen==='exploration-test-table')return <ExplorationTestTable onBack={()=>setScreen('menu')}/>;
 if(screen==='naval-combat-studio')return <NavalCombatStudio onBack={()=>setScreen('art-studio')}/>;
 if(screen==='cavalry-studio')return <CavalryStudio onBack={()=>setScreen('menu')}/>;
 if(screen==='art-studio')return <ArtStudio onMusicStudio={()=>setScreen('adaptive-music-studio')} onNavalCombatStudio={()=>setScreen('naval-combat-studio')} onBack={()=>setScreen('menu')} onOceanLab={()=>setScreen('ocean-lab')} onEnvironmentLab={()=>setScreen('environment-lab')} onCinematicStudio={()=>setScreen('cinematic-studio')} onTerrainStudio={()=>setScreen('terrain-studio')}/>;
 if(DEV_TOOLS&&screen==='adaptive-music-studio')return <AdaptiveMusicStudio onBack={()=>setScreen('art-studio')} musicEnabled={settings.music}/>;
 if(screen==='terrain-studio')return <TerrainStudio onBack={()=>setScreen('art-studio')}/>;
 if(screen==='cinematic-studio')return <CinematicStudio onBack={()=>setScreen('art-studio')}/>;
 if(screen==='environment-lab')return <EnvironmentLab onBack={()=>setScreen('art-studio')}/>;
 if(screen==='ocean-lab')return <OceanLab onBack={()=>setScreen('art-studio')}/>;
 if(screen==='gallery')return <ForestGallery onBack={()=>setScreen('menu')}/>;
 if(screen==='mountain-gallery')return <MountainGallery onBack={()=>setScreen('menu')}/>;
 if(screen==='lake-gallery')return <LakeGallery onBack={()=>setScreen('menu')}/>;
 if(screen==='building-gallery')return <BuildingGallery onBack={()=>setScreen('menu')}/>;
 if(screen==='farmland-gallery')return <FarmlandGallery onBack={()=>setScreen('menu')}/>;
 if(screen==='clay-gallery')return <ClayGallery onBack={()=>setScreen('menu')}/>;
 if(screen==='pasture-gallery')return <PastureGallery onBack={()=>setScreen('menu')}/>;
 const openPlayerSetup=()=>{setupSeatSequenceRef.current=4;setSetupPlayers(initialSetupPlayers());setAiDifficultyDrafts({});setScreen('new');};
 if(viewExpeditionReplay)return <Suspense fallback={<main>Loading replay…</main>}><ExpeditionReplayViewer replay={viewExpeditionReplay} onClose={()=>setViewExpeditionReplay(null)}/></Suspense>;
 if(viewReplay)return <Suspense fallback={<main>Loading replay…</main>}><StandardReplayViewer replay={viewReplay} onClose={()=>setViewReplay(null)}/></Suspense>;
 if(screen==='menu')return <main className="menu-showcase-shell">
  <MenuShowcase staticScene={settings.staticMenu}/>
  <div className="menu-scene-scrim" aria-hidden="true"/>
  <section className="menu-navigation" aria-label="Main menu">
   <MenuWordmark/>
   <nav className="menu-nav-actions">
    {savesLoaded&&gameSaves.length>0&&<button className="menu-continue-button" onClick={()=>setScreen('load')}><span>Load Game</span></button>}
    <button disabled={!savesLoaded||gameSaves.length>=MAX_GAME_SAVES} onClick={openPlayerSetup}>New Game</button>
    <button onClick={()=>setSettingsOpen(true)}>Settings</button>
   </nav>

  </section>
  <footer className="menu-scene-footer"><div className="menu-footer-details"><span className="menu-version" aria-label={`Version ${menuVersionLabel(BUILD_VERSION)}`}>{menuVersionLabel(BUILD_VERSION)}</span><button className="menu-feedback-link" onClick={()=>setFeedbackOpen(true)}>Feedback</button><MobileDisplayControls/>{INVITE_AUTH&&<form method="post" action="/auth/signout"><button className="menu-feedback-link" type="submit">Sign out</button></form>}</div>{DEV_TOOLS&&<details className="menu-tools"><summary>Studio &amp; tools</summary><div>{([['Exploration Test Table','exploration-test-table'],['Cavalry Studio','cavalry-studio'],['Forest Gallery','gallery'],['Mountain Gallery','mountain-gallery'],['Farmland Gallery','farmland-gallery'],['Clay Gallery','clay-gallery'],['Pasture Gallery','pasture-gallery'],['Lake Gallery','lake-gallery'],['Village & City Gallery','building-gallery'],['Art Studio','art-studio']] as const).map(([label,screen])=><button key={screen} onClick={()=>setScreen(screen)}>{label}</button>)}<button onClick={()=>setMessage('Simulation Lab is available from the simulator command line.')}>Simulation Lab</button></div></details>}</footer>
  {savesLoaded&&saveError&&<aside className="menu-tool-note" role="alert">{saveError}</aside>}
  {message&&<aside className="menu-tool-note">{message}<button onClick={()=>setMessage('')}>Dismiss</button></aside>}

  {settingsDialog}
  {feedbackDialog}
 </main>;
 if(screen==='load')return <main className="menu-showcase-shell menu-setup">
  <MenuShowcase staticScene={settings.staticMenu}/><div className="menu-scene-scrim" aria-hidden="true"/>
  <section className="setup-card load-game-panel"><header><button className="text-button" onClick={()=>{setRenamingId(null);setScreen('menu');}}>‹ Back</button><h2>Load Game</h2><span/></header>
   <div className="load-game-list">
    {savesLoaded&&<p className="save-slot-count">{gameSaves.length} / {MAX_GAME_SAVES} save slots</p>}
    {!savesLoaded&&<p>Loading saved games…</p>}
    {savesLoaded&&!gameSaves.length&&<p>No saved games yet. Start a new game to create one.</p>}
    {saveError&&<p role="alert">{saveError}</p>}
    <input ref={replayFileRef} type="file" accept=".json,application/json" hidden onChange={event=>{void openReplayFile(event.target.files?.[0]);event.target.value='';}}/>
    <button onClick={()=>replayFileRef.current?.click()}>Open replay file</button>
    {gameSaves.map(slot=><article className="load-game-row" key={slot.id}>
     {renamingId===slot.id?<form onSubmit={event=>{event.preventDefault();renameSlot(slot);}}>
      <input aria-label="Save name" autoFocus maxLength={60} value={saveNameDraft} onChange={event=>setSaveNameDraft(event.target.value)}/>
      <button disabled={!saveNameDraft.trim()} type="submit">Save name</button><button type="button" onClick={()=>setRenamingId(null)}>Cancel</button>
     </form>:<>
      <div><span className="save-name-line"><b>{slot.name}</b><button className="save-rename-button" aria-label={`Rename ${slot.name}`} title="Rename" onClick={()=>{setRenamingId(slot.id);setSaveNameDraft(slot.name);}}>
       <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14 5 5 5M4 20l4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L4 20Z"/></svg>
      </button></span><small>{slot.expedition?'Explorers & Pirates · '+slot.expedition.scenario:slot.game.tradersTrade?'Traders & Barbarians · Traders & Barbarians':slot.game.barbarianAttack?'Traders & Barbarians · Barbarian Attack':slot.game.fishing?'Traders & Barbarians · Fishermen':slot.game.merchantTrains?.variant==='caravans'?'Traders & Barbarians · The Caravans':slot.game.merchantTrains?'Traders & Barbarians · Merchant Trains':slot.game.rivers?'Traders & Barbarians · Rivers':slot.game.citiesKnights?'Cities & Knights':slot.game.expansion?'Seafarers · Island Crossing':'Classic'} · Round {slot.expedition?.turnNumber??slot.game?.round} · {new Date(slot.updatedAt).toLocaleString()}</small>
       {!(slot.expedition?slot.expedition.phase!=='finished':canLoadGame(slot.game))&&<small>{(slot.expedition?.phase??slot.game?.phase)==='finished'?'Game finished':'Incompatible save'}</small>}</div>
      <button disabled={!(slot.expedition?slot.expedition.phase!=='finished':canLoadGame(slot.game))} onClick={()=>loadSlot(slot)}>Load</button>
      {slot.expedition&&slot.expeditionReplay&&<button onClick={()=>setViewExpeditionReplay(slot.expeditionReplay!)}>Replay</button>}
      {!slot.expedition&&canLoadGame(slot.game)&&<button onClick={()=>setViewReplay(makeStandardReplay(slot.replayInitial??slot.game,slot.game,slot.replayPartial??!slot.replayInitial))}>Replay</button>}
      <button className="save-delete-button" onClick={()=>setDeleteSlotId(slot.id)} aria-label={`Delete ${slot.name}`}>Delete</button>
     </>}
    </article>)}
   </div>
  </section>
  {deleteSlotId&&<div className="overlay save-delete-overlay" onClick={()=>{if(!deletingSlot)setDeleteSlotId(null);}}><section className="save-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-save-title" onClick={event=>event.stopPropagation()}>
   <header className="popup-topbar"><b id="delete-save-title">Delete saved game?</b></header>
   <div><p>Delete {gameSaves.find(slot=>slot.id===deleteSlotId)?.name}? This cannot be undone.</p>
   <footer><button disabled={deletingSlot} onClick={()=>setDeleteSlotId(null)}>Cancel</button><button className="save-delete-button" disabled={deletingSlot} onClick={()=>{const slot=gameSaves.find(item=>item.id===deleteSlotId);if(slot)void deleteSlot(slot);}}>{deletingSlot?'Deleting…':'Delete'}</button></footer></div>
  </section></div>}
 {cloudCurtain}</main>;
 if(screen==='new')return <main className="menu-showcase-shell menu-setup"><MenuShowcase staticScene={settings.staticMenu}/><div className="menu-scene-scrim" aria-hidden="true"/><section className="setup-card"><header><button className="text-button" onClick={()=>setScreen('menu')}>‹ Back</button><h2>New Game</h2><span/></header><GameModePicker value={setupRuleset} previewChoice={setupRuleset==='seafarers'?{mode:'seafarers',scenario:seaPreset,modules:seaModules}:setupRuleset==='tradersBarbarians'?{mode:'tradersBarbarians',scenario:tradersScenario}:setupRuleset==='explorersPirates'?{mode:'explorersPirates',scenario:expeditionScenario}:undefined} onChange={mode=>{setSetupRuleset(mode);if(mode!=='explorersPirates')setSetupPlayers(current=>{if(current.length>=3)return current;const color=PLAYER_COLORS.find(c=>!current.some(s=>s.color===c.value))!;return [...current,{id:'seat-'+setupSeatSequenceRef.current++,controller:'ai',color:color.value,name:'Player 3',difficulty:'standard'}];});}}/><div className="scenario-select"><span>World geography</span><StyledDropdown<GeographyPreset|'legacy'> label="World geography" value={geographyChoice} options={[...GEOGRAPHY_PRESETS,'legacy' as const].map(value=>({value,label:value==='legacy'?'Original terrain':value.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase())}))} onChange={setGeographyChoice}/></div>{supportsSphericalStandardMode(setupRuleset,seaPreset)&&<label className="scenario-select"><span><input type="checkbox" checked={sphericalRegional} onChange={e=>setSphericalRegional(e.target.checked)}/> Spherical world (experimental)</span></label>}{setupRuleset==='seafarers'&&<Suspense fallback={null}><SeafarersSetup preset={seaPreset} modules={seaModules} clothSetup={clothSetup} onClothSetup={setClothSetup} onChange={(p,m)=>{setSeaPreset(p);setSeaModules(m);}}/></Suspense>}{setupRuleset==='tradersBarbarians'&&<div className="scenario-select"><span>Scenario</span><StyledDropdown<'rivers'|'merchantTrains'|'caravans'|'fishing'|'barbarianAttack'|'tradersTrade'> label="Traders & Barbarians scenario" value={tradersScenario} options={[{value:'rivers',label:'Rivers of Catan'},{value:'merchantTrains',label:'Merchant Trains'},{value:'caravans',label:'The Caravans'},{value:'fishing',label:'The Fishermen of Catan'},{value:'barbarianAttack',label:'Barbarian Attack'},{value:'tradersTrade',label:'Traders & Barbarians'}]} onChange={setTradersScenario}/></div>}{setupRuleset==='explorersPirates'&&<div className="scenario-select"><span>Scenario</span><StyledDropdown<ExplorationScenario> label="Explorers & Pirates scenario" value={expeditionScenario} options={Object.entries({landHo:'Land Ho!',pirateLairs:'Pirate Lairs',fish:'Fish for Catan',spices:'Spices for Catan',explorersPirates:'Explorers & Pirates'}).map(([value,label])=>({value:value as ExplorationScenario,label}))} onChange={setExpeditionScenario}/></div>}{<><div className="setup-player-heading"><b>Players</b><small>{setupRuleset==='explorersPirates'?'2–4 players':'3–4 players'}</small></div><div className="player-list setup-player-list">{setupPlayers.map((seat,index)=>{

  const color=PLAYER_COLORS.find(item=>item.value===seat.color)??PLAYER_COLORS[0];
  const availableColors=PLAYER_COLORS.filter(item=>item.value!==seat.color&&!setupPlayers.some(other=>other.id!==seat.id&&other.color===item.value));
  const difficultyCommitted=seat.difficulty==='beginner'?0:seat.difficulty==='standard'?1:2;
  const difficultyValue=aiDifficultyDrafts[seat.id]??difficultyCommitted;
  const difficultyStep=Math.max(0,Math.min(2,Math.round(difficultyValue)));
  const difficultyName=(['Easy','Normal','Strong'] as const)[difficultyStep]!;
  const difficultyColor=`hsl(${120-difficultyValue*60} 40% 42%)`;
  return <div className="player-config-wrap" key={seat.id}><div className="player-row setup-player-row">
   <button type="button" className="player-color-button" style={{'--seat-color':color.value} as CSSProperties} aria-label={`Change ${color.name} player color`} title={availableColors.length?'Click to cycle to an unused color':'All colors are in use'} disabled={!availableColors.length} onClick={()=>{if(availableColors.length)updateSeatColor(seat.id,availableColors[0]!.value);}}><i/></button>
   {seat.controller==='human'?<input className="player-name-input" aria-label={`Player ${index+1} name`} value={seat.name} onChange={event=>setSetupPlayers(current=>current.map(item=>item.id===seat.id?{...item,name:event.target.value}:item))} placeholder={`Player ${index+1}`}/>:<b className="ai-color-name">{seat.name||`Player ${index+1}`}</b>}
   {seat.controller==='ai'&&setupRuleset!=='explorersPirates'?<div className="player-difficulty-control"><label htmlFor={`ai-difficulty-${seat.id}`}>{difficultyName}</label><input id={`ai-difficulty-${seat.id}`} type="range" min={0} max={2} step="any" value={difficultyValue} aria-label={`Player ${index+1} AI difficulty: ${difficultyName}`} style={{'--difficulty-fill':`${difficultyValue/2*100}%`,'--difficulty-color':difficultyColor} as CSSProperties} onChange={event=>setAiDifficultyDrafts(current=>({...current,[seat.id]:Number(event.target.value)}))} onPointerUp={event=>commitAiDifficulty(seat.id,Number(event.currentTarget.value))} onKeyUp={event=>commitAiDifficulty(seat.id,Number(event.currentTarget.value))} onBlur={event=>commitAiDifficulty(seat.id,Number(event.currentTarget.value))}/></div>:<span className="difficulty-empty" aria-hidden="true"/>}
   <button type="button" className={`player-controller-toggle ${seat.controller==='ai'?'is-ai':'is-human'}`} role="switch" aria-checked={seat.controller==='human'} aria-label={`Player ${index+1}: ${seat.controller==='human'?'Human':'AI'}. Switch player type`} title={`Switch to ${seat.controller==='human'?'AI':'Human'}`} onClick={()=>setSetupPlayers(current=>current.map(item=>item.id===seat.id?{...item,controller:item.controller==='ai'?'human':'ai',name:item.controller==='ai'?(item.name||`Player ${index+1}`):`Player ${index+1}`} as SetupPlayer:item))}><span className="controller-toggle-thumb"/><span className="controller-toggle-icon robot-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3v2M9 3h6M5 9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><path d="M9 16h6M3 11v4m18-4v4"/></svg></span><span className="controller-toggle-icon human-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="7.5" r="4"/><path d="M3.5 21a8.5 8.5 0 0 1 17 0z"/></svg></span></button>
   <button type="button" className="remove-player-button" aria-label={`Remove player ${index+1}`} title={setupPlayers.length<=(setupRuleset==='explorersPirates'?2:3)?'Minimum player count reached':'Remove player'} disabled={setupPlayers.length<=(setupRuleset==='explorersPirates'?2:3)||setupRuleset==='explorersPirates'&&index===0} onClick={()=>setSetupPlayers(current=>current.length>(setupRuleset==='explorersPirates'?2:3)?current.filter(item=>item.id!==seat.id):current)}>−</button>
  </div></div>;
})}</div><button className="add-player-button" onClick={addSetupPlayer} disabled={setupPlayers.length>=4}><span aria-hidden="true">＋</span> Add player</button></>}<button className="primary start" onClick={start}>Start Game <span>→</span></button></section>{cloudCurtain}</main>;
 if(!game)return null;
 const recreateGame=(seed:number)=>createGame({seed,...(game.world.geographicalLayers?{geographyConfig:game.world.geographicalLayers.config}:{}),ruleset:game.tradersTrade||game.barbarianAttack||game.fishing||game.merchantTrains||game.rivers?'tradersBarbarians':game.citiesKnights?'citiesKnights':game.expansion?'seafarers':'classic',players:game.players.map(({name,color,controller,strategy})=>({name,color,controller,strategy})),...(game.tradersTrade?{tradersScenario:'tradersTrade' as const}:game.barbarianAttack?{tradersScenario:'barbarianAttack' as const}:game.fishing?{tradersScenario:'fishing' as const}:game.merchantTrains?{tradersScenario:game.merchantTrains.variant==='caravans'?'caravans' as const:'merchantTrains' as const}:{}),...(game.expansion?{seafarersPreset:game.expansion.preset,seafarersModules:game.expansion.modules,clothSetup:game.expansion.clothSetup,newWorldPortSetup:game.expansion.portSetup?.mode??'automatic',wonderBalance:game.wonderBalance}:{})});
 const activePlayer=currentPlayer(game),player=selectHudPlayer(game,spectator,viewedPlayerId),activeHuman=activePlayer.controller==='human',selectedNode=selected?.kind==='node'?game.world.nodes[selected.id]:null,selectedStruct=selectedNode?game.structures[selectedNode.id]:null,allAi=game.players.every(item=>item.controller==='ai'),buildKind=mode==='inspect'||mode==='robber'||mode==='ship'||mode==='moveShip'||mode==='bridge'?null:mode,humanDiscardPlayer=game.players.find(item=>item.controller==='human'&&game.pendingDiscards[item.id]!==undefined),humanDiscard=humanDiscardPlayer?game.pendingDiscards[humanDiscardPlayer.id]??0:0,robberVictims=selectedRobberTileId?robberVictimsForTile(game,activePlayer.id,selectedRobberTileId):[];
 const shipHighlightId=mode==='inspect'&&hovered?.kind==='connection'&&game.expansion?.ships[hovered.id]?hovered.id:selected?.kind==='connection'?selected.id:null;
 const selectedShipNetwork=shipHighlightId?shipNetworkAt(game,shipHighlightId):null;
 const selectedRoadNetwork=selected?.kind==='connection'?roadNetworkAt(game,selected.id):null,selectedRoadOwner=selectedRoadNetwork?game.players.find(item=>item.id===selectedRoadNetwork.ownerId):undefined,roadNetworkHighlight=selectedRoadNetwork&&selectedRoadOwner?{connectionIds:selectedRoadNetwork.connectionIds,color:selectedRoadOwner.id===player.id?'#398de8':'#f08c3d'}:null;

 const upgradePopupStructure=upgradePopupNodeId?game.structures[upgradePopupNodeId]:undefined,restoringCity=!!upgradePopupStructure?.cityRuins,upgradeCost=RULESET.construction.city as Partial<Record<ResourceId,number>>,upgradeMissingResources=restoringCity?[]:RESOURCE_IDS.filter(resource=>activePlayer.resources[resource]<(upgradeCost[resource]??0)),upgradeShortfallMessage=`You need ${upgradeMissingResources.map(resource=>`${(upgradeCost[resource]??0)-activePlayer.resources[resource]} more ${RESOURCE_INFO[resource].label}`).join(' and ')}.`;
 const restoreFirst=!!upgradePopupNodeId&&!restoringCity&&Object.values(game.structures).some(s=>s.ownerId===activePlayer.id&&s.cityRuins);
 // Resource counters must always show the authoritative inventory. Animated event
 // bookkeeping is kept for the flying card effects, but must never overstate spendable cards.
 const hudResources=player.resources;
 const inventoryCount=RESOURCE_IDS.reduce((total,resource)=>total+hudResources[resource],0)+(game.citiesKnights?Object.values(game.citiesKnights.commodities[player.id]!).reduce((a,b)=>a+b,0):0),inventoryLimit=RULESET.economy.robberDiscardThreshold+(game.citiesKnights?.walls.filter(n=>game.structures[n]?.ownerId===player.id).length??0)*2;
 const isPlacementMode=buildKind!==null||mode==='bridge'||mode==='ship'||mode==='moveShip',hasMoreLegalActions=availableActions.some(action=>action.type!=='endTurn'&&action.type!=='rollDice')||canPlayDevelopmentCard;
 const guidance=!spectator&&activeHuman&&!game.merchantTrains?.ballot&&!modal&&!showBuildMenu&&!developmentTrack&&!militaryBuild&&!upgradePopupNodeId?contextualGuidance(game,mode):null,turnPrompt=guidance&&(guidance.required||settings.contextualHints&&!dismissedGuidance.has(guidance.id))?guidance:null,shouldHintBuild=!spectator&&activeHuman&&canBuildSomething&&!showBuildMenu&&!isPlacementMode,shouldHintTrade=!spectator&&activeHuman&&game.phase==='playing'&&game.turnStep==='actions'&&canTradeSomething&&!isPlacementMode,shouldHintRoll=!spectator&&activeHuman&&game.phase==='playing'&&game.turnStep==='awaitRoll'&&!isPlacementMode&&dicePhase==='idle',shouldHintEndTurn=!spectator&&activeHuman&&game.phase==='playing'&&game.turnStep==='actions'&&!hasMoreLegalActions,shouldHintRobber=!spectator&&activeHuman&&game.phase==='playing'&&game.turnStep==='moveRobber',winner=game.players.find(item=>item.id===game.winnerId),localLost=!spectator&&player.controller==='human'&&player.id!==winner?.id;
 const hoveredUpgradeable=hoveredStructureNodeId&&mode==='inspect'&&!modal&&!upgradePopupNodeId&&!spectator&&activeHuman&&game.phase==='playing'&&game.turnStep==='actions'&&game.structures[hoveredStructureNodeId]?.ownerId===activePlayer.id&&game.structures[hoveredStructureNodeId]?.level===1?hoveredStructureNodeId:null;
 const hoveredBuilding=hoveredStructureNodeId&&!modal&&!upgradePopupNodeId?game.structures[hoveredStructureNodeId]:undefined,hoveredBuildingOwner=hoveredBuilding?game.players.find(item=>item.id===hoveredBuilding.ownerId):undefined,hoveredBuildingName=hoveredBuilding?RULESET.buildings[hoveredBuilding.level===1?'settlement':'city'].name:undefined;
 const hintPulses=[...(shouldHintRobber?[{id:'robber-selection',anchor:{type:'robber' as const},radius:.34,color:'#ffe36c',periodMs:3000}]:[]),...(hoveredPortId&&mode==='inspect'&&!modal&&!spectator&&activeHuman&&game.phase==='playing'&&game.turnStep==='actions'?[{id:'port-trade-hover',anchor:{type:'port' as const,portId:hoveredPortId},radius:.42,color:'#ffe36c',pulse:false}]:[]),...(hoveredUpgradeable?[{id:'upgrade-hover',anchor:{type:'structure' as const,nodeId:hoveredUpgradeable},radius:.43,color:'#ffe36c',pulse:false}]:[])];
 const mustAttack=!!game.naval&&game.phase==='playing'&&game.turnStep==='actions'&&!navalAttackReason(game,activePlayer.id);
 const end=()=>act({type:mustAttack?'attackFortress':'endTurn',playerId:activePlayer.id});
 const hoverTarget=hovered&&buildKind?hovered:null,hoverNode=hoverTarget?.kind==='node'?game.world.nodes[hoverTarget.id]:undefined;
 const preview=buildKind?<ConstructionCard game={game} player={player} kind={buildKind} site={hoverNode} developerId={hoverTarget?.id} hasLocation={!!hoverTarget} locationLabel={hoverTarget?.kind==='connection'?'Road connection':undefined} locationValid={hoverTarget?.legal} reason={hoverTarget?.reason} developerMode={developerMode}/>:null;
 const modeFor=(kind:BuildMode)=>setMode(kind);
 const toolButton=(kind:BuildMode)=>{
  const key=kind==='upgrade'?'city':kind,name=RULESET.buildings[key].name,cost:Partial<Record<ResourceId,number>>=RULESET.construction[key],requirements=RESOURCE_IDS.filter(resource=>(cost[resource]??0)>0),costLabel=requirements.map(resource=>`${cost[resource]} ${RESOURCE_INFO[resource].label}`).join(', ');
  const ownedStructures=Object.values(game.structures).filter(structure=>structure.ownerId===activePlayer.id),ownedSettlements=ownedStructures.filter(structure=>structure.level===1).length,ownedCities=ownedStructures.filter(structure=>structure.level===2).length;
  const pieceLimit=kind==='road'?RULESET.pieces.roads:kind==='settlement'?RULESET.pieces.settlements:RULESET.pieces.cities,hasPieceLimit=Number.isFinite(pieceLimit);
  const availablePieces=kind==='road'?Math.max(0,pieceLimit-Object.values(game.roads).filter(road=>road.ownerId===activePlayer.id).length):kind==='settlement'?Math.max(0,pieceLimit-ownedSettlements):Math.max(0,Math.min(ownedSettlements,pieceLimit-ownedCities));
  const affordableCount=game.phase==='setup'&&kind!=='upgrade'?availablePieces:requirements.length?Math.min(...requirements.map(resource=>Math.floor(activePlayer.resources[resource]/(cost[resource]??1)))):availablePieces;
  const buildableCount=hasPieceLimit?Math.max(0,Math.min(availablePieces,affordableCount)):undefined,affordable=hasPieceLimit?(buildableCount??0)>0:availablePieces>0&&(game.phase==='setup'&&kind!=='upgrade'||requirements.every(resource=>activePlayer.resources[resource]>=(cost[resource]??0)));
  const availabilityLabel=buildableCount===undefined?(affordable?'available':'not currently affordable'):(affordable?`${buildableCount} available`:'none available');
  return <ConstructionTool key={kind} label={name} cost={cost} inventory={activePlayer.resources}
   free={game.phase==='setup'} selected={mode===kind} availableCount={buildableCount}
   disabled={!activeHuman||game.phase==='playing'&&game.turnStep!=='actions'||game.phase==='setup'&&(kind==='upgrade'||(kind==='road'&&!game.pendingSetupSettlementNodeId)||(kind==='settlement'&&!!game.pendingSetupSettlementNodeId))}
   ariaLabel={`Build ${name} · ${game.phase==='setup'?'free setup':`costs ${costLabel}`} · ${availabilityLabel}`}
   onFocus={()=>setToolbarHint(kind)} onBlur={()=>setToolbarHint(null)} onMouseEnter={()=>setToolbarHint(kind)} onMouseLeave={()=>setToolbarHint(null)}
   onClick={()=>{modeFor(kind);setToolbarHint(null);setShowBuildMenu(false);}}
   art={kind==='road'?<RoadModelPreview color={activePlayer.color}/>:<BuildingModelPreview kind={kind==='settlement'?'village':'city'} color={activePlayer.color} size={64} height={60} modelScale={2.25}/>}/>;

 };
 const developmentCost=RULESET.construction.developmentCard as Partial<Record<ResourceId,number>>,developmentRequirements=RESOURCE_IDS.filter(resource=>(developmentCost[resource]??0)>0),developmentAffordableCount=Math.min(game.developmentDeck.length,...developmentRequirements.map(resource=>Math.floor(activePlayer.resources[resource]/(developmentCost[resource]??1)))),developmentAffordable=developmentAffordableCount>0,developmentToolButton=<button key="development-card" className={`build-tool development-build-tool ${developmentAffordable?'affordable':'unaffordable'}`} disabled={!activeHuman||game.phase!=='playing'||game.turnStep!=='actions'||!developmentAffordable||game.devCardBoughtThisTurn} aria-label={`Development card × ${developmentAffordableCount}`} onClick={()=>{setMode('inspect');act({type:'buyDevelopmentCard',playerId:activePlayer.id});}}><BuildingModelPreview kind="card" color={activePlayer.color} size={64} height={60} modelScale={2.25}/><span className="build-tool-info"><span className="build-tool-label build-tool-label-with-top-costs">Development card{developmentAffordableCount>0?` × ${developmentAffordableCount}`:''}</span><span className="build-tool-costs" aria-hidden="true">{developmentRequirements.map((resource,index)=><span style={{gridColumn:index%2===0?2:1,gridRow:index<2?2:1}} className={`build-tool-cost ${activePlayer.resources[resource]>=(developmentCost[resource]??0)?'ready':'missing'}`} key={resource}><b>{developmentCost[resource]}</b><ResourceIcon resource={resource} size={18}/></span>)}</span></span></button>;
 const saveBoardScreenshot=()=>{if(!boardCanvas.current||!captureBoard.current)return;const base64=captureBoard.current().split(',')[1];if(!base64)return;const binary=atob(base64),bytes=new Uint8Array(binary.length);for(let index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);const href=URL.createObjectURL(new Blob([bytes],{type:'image/png'})),link=document.createElement('a');link.href=href;link.download=`hexland-live-board-seed-${game.seed}-round-${game.round}.png`;link.style.display='none';document.body.append(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(href),1000);};
 const cardsButton=game.citiesKnights?<button className="reference-button cards-button" onClick={()=>setShowCitiesKnights(true)} title="Cities & Knights" aria-label="Cities and Knights"><InterfaceIcon kind="cards" className="cards-icon"/><b>{game.citiesKnights.hands[player.id]!.length}</b></button>:<button className="reference-button cards-button" onClick={()=>setShowDevelopment(true)} disabled={!activeHuman||game.phase!=='playing'||game.turnStep!=='actions'} aria-label={`Development cards: ${activePlayer.developmentCards.filter(card=>!card.played).length}`} title="Development cards"><InterfaceIcon kind="cards" className="cards-icon"/><b>{activePlayer.developmentCards.filter(card=>!card.played).length}</b></button>;
 const manualButton=<button className="reference-button manual-button" onClick={()=>setShowGuide(true)} aria-label="Open game manual" title="Game manual"><InterfaceIcon kind="manual" className="book-icon"/></button>;
 return <main className={`game-shell ${ambient.active?'ambient-view':''}`}><WorldView paintover={settings.paintover} onAtmosphereSample={updateAtmosphereMusic} onFishingGroundInspect={id=>{if(!ambient.active){setInspectedFishingGround(id);setShowFishing(true);}}} productionEvents={productionEvents} ambientOrbit={ambient.active&&ambient.orbit} onCameraControls={ambient.bindCamera} onViewSample={settings.ambienceEnabled?view=>setAudioPerspective(sampleAudioPerspective(game.world,game.structures,new Set(Object.keys(game.expansion?.fogTiles??{})),view,game.rivers?.riverTileIds)):undefined} key={mapRecoveryAttempt} state={game} onSheepFlee={()=>playGameSound('sheep')} onKnightTravel={setKnightGallop} showRobber={!game.fishing&&(!game.merchantTrains||game.merchantTrains.variant==='caravans')&&!game.tradersTrade&&!game.barbarianAttack&&!game.naval&&(!game.citiesKnights||game.citiesKnights.firstInvasion)} adaptiveResolution={settings.adaptiveResolution} graphicsQuality={settings.graphicsQuality} movingShipId={movingShipId} worldLighting={settings.worldLighting} showRoadPlayerColors={settings.showRoadHighlight} portTrade={portTrade} environmentOptions={settings.environment} showCompass={settings.showCompass} oceanOptions={{quality:settings.waterQuality}} mode={ambient.active?'inspect':mode} roadNetworkHighlight={roadNetworkHighlight} shipNetworkHighlight={selectedShipNetwork?{connectionIds:selectedShipNetwork.connectionIds,color:selectedShipNetwork.ownerId===player.id?'#398de8':'#f08c3d',kind:'ship'}:null} hintPulses={hintPulses} onPortHover={setHoveredPortId} onPortClick={portId=>{if(ambient.active)return;if(game.citiesKnights){setShowCitiesKnights(true);return;}setShipTradePortId(portId);const port=game.ports.find(item=>item.id===portId);setPreferredPortGive(port?.resourceId??null);setHoveredPortId(null);setModal(true);}} forestOptions={{cameraTilt,cameraRotation,showBoundaries:settings.hexBorders,showProductivity:settings.showResourceNumbers}} showPortIndicators={settings.showPortIndicators} terrainTransitionWidth={settings.terrainTransitionAmount/100*.4} terrainTransitions={{...TERRAIN_TRANSITION_PRESETS.classic,enabled:settings.terrainTransitionAmount>0,width:.42*settings.terrainTransitionAmount/75}} diagnostics={DEV_TOOLS&&(developerMode||new URLSearchParams(window.location.search).has('boardProbe'))} diagnosticTimings={diagnosticTimings} showPlacementOptions={settings.placementOptions} onFirstFrame={()=>{boardReadyRef.current=true;setCloudPhase(current=>current==='covered'?'opening':current);}} onCanvas={canvas=>boardCanvas.current=canvas} onCapture={capture=>captureBoard.current=capture} onPick={ambient.active?()=>{}:onPick} onDevelopmentClick={ambient.active?undefined:(owner,track)=>{setDevelopmentOwner(owner);setDevelopmentTrack(track);}} onTileInteraction={id=>{const tile=!game.expansion?.fogTiles?.[id]?game.world.tiles[id]:undefined;if(tile?.terrainId==='forest'&&!tile.goldField&&settings.ambienceEnabled)playTreeSwish(settings.ambienceVolume/100);}} onTileHover={id=>{const tile=id&&!game.expansion?.fogTiles?.[id]?game.world.tiles[id]:undefined;setHoveredAmbience(tile?.goldField?'gold':tile?.terrainId==='forest'?'forest':null);}} onHover={target=>{if(!target){setHovered(null);setHoveredStructureNodeId(null);return;}let command:GameCommand|undefined;if(mode==='bridge'&&target.kind==='connection')command={type:'buildBridge',playerId:currentPlayer(game).id,connectionId:target.id};if(mode==='road'&&target.kind==='connection')command={type:'buildRoad',playerId:currentPlayer(game).id,connectionId:target.id};if(mode==='settlement'&&target.kind==='node')command={type:'buildSettlement',playerId:currentPlayer(game).id,nodeId:target.id};if(mode==='upgrade'&&target.kind==='node')command={type:'upgrade',playerId:currentPlayer(game).id,nodeId:target.id};const reason=command?commandRejectionReason(game,command):undefined;setHovered({...target,reason});setHoveredStructureNodeId(target.kind==='node'&&game.structures[target.id]?target.id:null);}} overlays={<>{selectedRoadNetwork&&selectedRoadOwner&&selectedRoadOwner.id!==player.id&&selected?.kind==='connection'&&<span className="world-road-network-label" data-road-connection-id={selected.id}><b>{selectedRoadOwner.name}’s road</b><small>{selectedRoadNetwork.length} connections · longest {selectedLongestPath.length}</small></span>}{resourcePops.filter(pop=>pop.playerId===player.id).map(pop=><Fragment key={pop.id}><span className={`world-resource-flight ${pop.kind==='spend'?'world-resource-flight-spend':''}`} data-tile-id={pop.tileId} data-node-id={pop.fromNodeId} data-resource-flight={pop.id} aria-label={`${RESOURCE_INFO[pop.resource].label} resource card`}><ResourceIcon resource={pop.resource} size={22}/></span>{(pop.toNodeId||pop.toTileId||pop.toConnectionId)&&<span className="world-resource-flight-target" data-flight-target={pop.id} data-node-id={pop.toNodeId} data-tile-id={pop.toTileId} data-connection-id={pop.toConnectionId}/>}</Fragment>)}{hoveredBuilding&&hoveredBuildingOwner&&<span className="world-building-hover-label" data-node-id={hoveredBuilding.nodeId} data-building-hover="true" style={{'--building-owner-color':hoveredBuildingOwner.color} as CSSProperties}><i/>{hoveredBuildingOwner.name}’s {hoveredBuildingName}</span>}</>}/>
  {ambient.active&&<AmbientControls view={ambient} locations={ambientTourLocations(game)} worldKey={String(game.seed)} reducedMotion={settings.environment.reducedMotion} ambience={settings.ambienceEnabled} music={settings.music} lowPower={settings.graphicsQuality==='low'} onAmbience={value=>updateSettings({ambienceEnabled:value})} onMusic={value=>updateSettings({music:value})} onLowPower={value=>updateSettings({graphicsQuality:value?'low':'high'})}/>}
  <GameHudHeader round={game.round} turnLabel={activeHuman?'YOUR TURN':`${activePlayer.name.toUpperCase()}’S TURN`} inventory={<div className="inventory-meter" aria-label={`Inventory ${inventoryCount} cards. Discard threshold ${inventoryLimit}.`} title={`${inventoryCount} resource cards · discard half when over ${inventoryLimit} after a seven is rolled`}><div className="inventory-track"><span className={`inventory-fill ${inventoryCount===inventoryLimit?'at-limit':inventoryCount>inventoryLimit?'over-limit':''}`} style={{width:`${Math.min(inventoryCount/inventoryLimit,1)*100}%`}}/><b className={inventoryCountingDown?'counting-down':''}>{inventoryCount}/{inventoryLimit}</b></div><InterfaceIcon kind="inventory" className="backpack-icon"/></div>}><ResourceReadouts resources={hudResources} countingDown={countingDownResources}/>
   {game.citiesKnights&&(['paper','cloth','coin'] as const).map((good,index)=><SpecialResourceReadout key={good} id={good} label={good==='coin'?'Gold coins':good[0]!.toUpperCase()+good.slice(1)} count={game.citiesKnights!.commodities[player.id]![good]} icon={<CommodityIcon good={good} size={26}/>} row={6+index} onClick={()=>setShowCitiesKnights(true)}/>)}
   {game.rivers&&<SpecialResourceReadout id="river-gold" label="Gold" count={game.rivers.gold[player.id]??0} icon={<ResourceIcon resource="gold" size={26}/>} row={6} onClick={()=>setShowRiverGold(true)}/>}
   {game.barbarianAttack&&<SpecialResourceReadout id="attack-gold" label="Gold" count={game.barbarianAttack.gold[player.id]??0} icon={<ResourceIcon resource="gold" size={26}/>} row={6} onClick={()=>setShowAttackGold(true)}/>}
   {game.tradersTrade&&<SpecialResourceReadout id="trade-gold" label="Gold" count={game.tradersTrade.gold[player.id]??0} icon={<ResourceIcon resource="gold" size={26}/>} row={6} onClick={()=>setShowTradeWagon(true)}/>}
   {game.expansion?.cloth&&<SpecialResourceReadout id="trade-cloth" label="Cloth" count={game.expansion.cloth.holdings[player.id]??0} icon={<CommodityIcon good="cloth" size={26}/>} row={6}/>}
   {game.fishing&&<SpecialResourceReadout id="fish" label="Fish tokens" count={game.fishing.hands[player.id]?.length??0} icon={<ResourceIcon resource="fish" size={26}/>} row={6} onClick={()=>setShowFishing(true)}/>}
   <div className="resource-actions-stack"><button className={`topbar-trade-button ${shouldHintTrade?'hint-ready':''}`} onClick={()=>{if(game.citiesKnights){setShowCitiesKnights(true);return;}setShipTradePortId(null);setPreferredPortGive(null);setModal(true);}} disabled={!activeHuman||spectator||game.phase!=='playing'||game.turnStep!=='actions'||!canTradeSomething} aria-label="Trade resources" title="Trade with bank and ports"><InterfaceIcon kind="trade"/></button>{cardsButton}</div></GameHudHeader>{message&&screen==='game'&&<div className="turn-action-prompt" role="status">{message}</div>}{!message&&turnPrompt&&<GuidancePrompt guidance={turnPrompt} onDismiss={dismissGuidance}/>}
  <button className={`dice-result-bottom ${dicePhase==='idle'?'':`dice-${dicePhase}`}`} type="button" aria-disabled={!activeHuman||spectator||game.phase!=='playing'||game.turnStep!=='awaitRoll'} onClick={()=>{if(!activeHuman||spectator||game.phase!=='playing'||game.turnStep!=='awaitRoll'){setDiceNudge(value=>value+1);return;}act({type:'rollDice',playerId:activePlayer.id});}} aria-label={game.lastRoll?`Roll dice. Last roll ${game.lastRoll[0]} and ${game.lastRoll[1]}`:'Roll dice'} title={game.turnStep==='awaitRoll'?'Roll dice':'Dice result'}><span key={diceNudge} onAnimationEnd={()=>setDiceNudge(0)} className={`dice-pair ${shouldHintRoll?'hint-pulse dice-roll-ready':''} ${diceNudge?'dice-nudge':''}`}><DieFace value={diceFaces?.[0]??6}/><DieFace value={diceFaces?.[1]??6}/>{game.citiesKnights?.lastEvent&&<EventDieIcon face={game.citiesKnights.lastEvent}/>}</span></button>

  <PlayerStandings players={game.players.map(item=>({id:item.id,name:item.name,color:item.color,points:item.victoryPoints,cardCount:RESOURCE_IDS.reduce((total,resource)=>total+item.resources[resource],0)}))}
   activeId={player.id} viewedId={spectator?player.id:undefined} open={showPlayers} onToggle={()=>setShowPlayers(!showPlayers)}/>
  {spectator&&allAi&&<Suspense fallback={null}><SpectatorPanel game={game} viewedPlayerId={player.id} onViewPlayer={setViewedPlayerId}/></Suspense>}
  <footer className="actionbar"><div className="actionbar-left-controls">{game.tradersTrade&&!spectator&&<button className="icon-button" disabled={!activeHuman||game.turnStep!=='actions'} onClick={()=>setShowTradeWagon(true)} aria-label="Wagon and trade">▣</button>}<button className="icon-button settings-button" onClick={()=>setSettingsOpen(true)} aria-label="Settings" title="Settings"><InterfaceIcon kind="settings"/></button><button className="icon-button home-button" onClick={()=>{returnToMenuMusic(settings.music);setScreen('menu');setGame(null);}} aria-label="Home" title="Main menu"><HudNavigationIcon kind="home"/></button>{!spectator&&manualButton}{game.expansion&&<button className="icon-button" onClick={()=>setShowObjectives(true)} aria-label="Scenario objectives" title="Scenario objectives">◎</button>}<button className="icon-button" onClick={()=>setShowHistory(true)} title="Match history" aria-label="Match history"><HudNavigationIcon kind="history"/></button></div>{spectator&&allAi?<div className="spectator-controls"><b>Spectating</b><button onClick={()=>setAutoPlay(!autoPlay)}>{autoPlay?'Pause':'Play'}</button><button disabled={!aiRuntime} onClick={()=>{if(aiRuntime&&game.phase!=='finished')setGame(aiRuntime.playAiTurn(game,1));}}>Step action</button><button disabled={!aiRuntime} onClick={()=>{if(aiRuntime&&game.phase!=='finished')setGame(aiRuntime.playAiTurn(game,12));}}>Step turn</button><button onClick={saveBoardScreenshot}>Save board PNG</button><button onClick={()=>{const next=recreateGame(game.seed);setGame(next);setMode('inspect');setAutoPlay(false);}}>Restart seed</button><button onClick={()=>{const next=recreateGame(game.seed+1);setGame(next);setMode('inspect');setAutoPlay(false);}}>New seed</button><label>AI speed<select value={settings.aiTurnSpeed} onChange={event=>updateSettings({aiTurnSpeed:event.target.value as UserSettings['aiTurnSpeed']})}><option value="slow">Slow</option><option value="normal">Normal</option><option value="fast">Fast</option></select></label><span>AI uses the same validated game commands.</span></div>:null}{!spectator&&<button className={`end-turn ${shouldHintEndTurn?'hint-pulse':''}`} onClick={end} title={game.turnStep==='moveRobber'?'Move the robber before ending your turn.':game.turnStep==='awaitRoll'?'Roll the dice before ending your turn.':undefined} disabled={!activeHuman||game.phase!=='playing'||game.turnStep!=='actions'}>{mustAttack?'Resolve fortress':'Next'}</button>}</footer>
  {!spectator&&<><button ref={buildToggleRef} className={`build-drawer-toggle ${shouldHintBuild&&!showBuildMenu?'hint-ready':''}`} onClick={()=>setShowBuildMenu(value=>!value)} aria-label={showBuildMenu?"Close build menu":"Build"} aria-expanded={showBuildMenu} title="Build"><InterfaceIcon kind="hammer"/></button><GameBuildDrawer ref={buildDrawerRef} open={showBuildMenu} title="Build" label="Buildings you can build" closeLabel="Close build menu" onClose={()=>setShowBuildMenu(false)}>{showBuildMenu&&<>{(['road','settlement','upgrade'] as BuildMode[]).map(toolButton)}{game.rivers&&<ConstructionTool label="Bridge" cost={RIVER_BRIDGE_COST} inventory={activePlayer.resources}
 selected={mode==='bridge'} availableCount={Math.max(0,RIVER_BRIDGES_PER_PLAYER-Object.values(game.roads).filter(road=>road.ownerId===activePlayer.id&&road.bridge).length)}
 disabled={!activeHuman||game.phase!=='playing'||game.turnStep!=='actions'} art={<BuildingModelPreview kind="ship" color={activePlayer.color} modelUrl="/assets/docks/hexland-port-dock.glb" size={64} height={60} modelScale={2.25}/>}
 description="Connect your network across a marked river crossing. Bridges earn three gold."
 onClick={()=>{setMode('bridge');setShowBuildMenu(false);}}/>}{game.expansion&&<ConstructionTool label="Ship" cost={ISLAND_CROSSING.shipCost} inventory={activePlayer.resources}
 free={game.phase==='setup'} selected={mode==='ship'}
 disabled={!activeHuman||game.phase==='playing'&&game.turnStep!=='actions'||game.phase==='setup'&&!game.pendingSetupSettlementNodeId}
 art={<BuildingModelPreview kind="ship" color={activePlayer.color} size={64} height={60} modelScale={2.25}/>}
 onClick={()=>{setMode('ship');setShowBuildMenu(false);}}/>}{game.naval&&<button className="build-tool" disabled={!activeHuman||game.phase!=='playing'||game.turnStep!=='actions'} aria-label="Warship · convert an eligible ship" onClick={()=>{setShowWarship(true);setShowBuildMenu(false);}}><WarshipPreview thumbnail/><span className="build-tool-info"><span className="build-tool-label">Warship</span><span className="build-tool-costs"><span className="build-tool-cost ready"><InterfaceIcon kind="cards" className="cards-icon"/></span></span></span></button>}{game.citiesKnights&&showBuildMenu&&<Suspense fallback={<span role="status">Loading…</span>}><MilitaryBuildCards game={game} playerId={activePlayer.id} enabled={activeHuman&&game.phase==='playing'&&game.turnStep==='actions'} onOpen={kind=>{setMilitaryBuild(kind);setShowBuildMenu(false);}}/><DevelopmentBuildCards game={game} playerId={activePlayer.id} enabled={activeHuman&&game.phase==='playing'&&game.turnStep==='actions'} onOpen={track=>{setDevelopmentOwner(null);setDevelopmentTrack(track);setShowBuildMenu(false);}}/></Suspense>}{developmentToolButton}{game.expansion?.wonders&&<button className="build-tool" disabled={!activeHuman||game.phase!=='playing'||game.turnStep!=='actions'} onClick={()=>{setShowWonders(true);setShowBuildMenu(false);}}><BuildingModelPreview kind="city" color={activePlayer.color} modelUrl={`/assets/monuments/${'asset' in wonderDefinitions(game)[0]! ? (wonderDefinitions(game)[0] as {asset:string}).asset : wonderDefinitions(game)[0]!.id}-1.glb`} size={64} height={60} modelScale={2.25}/><span className="build-tool-label">Wonders</span></button>}</>}</GameBuildDrawer></>}
  {toolbarHint&&!spectator&&<div className="toolbar-construction-tip"><div className="toolbar-tip-title"><BuildingArt kind={toolbarHint==='upgrade'?'city':toolbarHint} size={28}/><b>{RULESET.buildings[toolbarHint==='upgrade'?'city':toolbarHint].name}</b><span>★ {RULESET.buildings[toolbarHint==='upgrade'?'city':toolbarHint].victoryPoints}</span></div><ResourceCost cost={RULESET.construction[toolbarHint==='upgrade'?'city':toolbarHint]} player={player} showOwned={false}/><p>{RULESET.buildings[toolbarHint==='upgrade'?'city':toolbarHint].function}</p></div>}
  {game.citiesKnights&&(showCitiesKnights&&!developmentTrack||game.citiesKnights.decisions.length>0||!!game.pendingGoodsTrade||!!humanDiscardPlayer&&humanDiscard>0||game.turnStep==='chooseGold')&&<Suspense fallback={null}><CitiesKnightsPanel key={game.citiesKnights.decisions[0]?.playerId??game.pendingGoodsTrade?.to??humanDiscardPlayer?.id??player.id} game={game} playerId={game.citiesKnights.decisions[0]?.playerId??game.pendingGoodsTrade?.to??humanDiscardPlayer?.id??Object.keys(game.pendingGold??{}).find(id=>game.players.find(p=>p.id===id)?.controller==='human')??player.id} open={showCitiesKnights} onClose={()=>{setShowCitiesKnights(false);setDevelopmentTrack(null);}} onCommand={command=>{act(command);if(command.type==='chaseRobber')setShowCitiesKnights(false);}}/></Suspense>}
  {game.phase==='setup'&&game.expansion?.portSetup?.remaining.length&&activePlayer.controller==='human'&&<Suspense fallback={panelLoading}><NewWorldPortsDialog game={game} onCommand={act}/></Suspense>}
  {game.expansion?.clothRobberPending&&activePlayer.controller==='human'&&<ClothRobberDialog game={game} onCommand={act}/>}
  {!game.citiesKnights&&goldTradeReady&&game.turnStep==='chooseGold'&&<GoldTradeDialog game={game} onCommand={act}/>}
  {showWarship&&game.naval&&<Suspense fallback={null}><WarshipDialog game={game} playerId={activePlayer.id} onCommand={act} onClose={()=>setShowWarship(false)}/></Suspense>}
  {showObjectives&&<Suspense fallback={null}><ScenarioObjectives game={game} playerId={player.id} canAct={activeHuman&&!spectator&&game.turnStep==='actions'} onCommand={command=>{act(command);setShowObjectives(false);}} onClose={()=>setShowObjectives(false)}/></Suspense>}
  <Suspense fallback={panelLoading}>{showWonders&&<WonderPanel game={game} playerId={activePlayer.id} onBuild={(wonderId,claim)=>act({type:claim?'claimWonder':'buildWonder',playerId:activePlayer.id,wonderId})} onClose={()=>setShowWonders(false)}/>} </Suspense>
  {showRiverGold&&game.rivers&&<div className="overlay" onClick={()=>setShowRiverGold(false)}><section className="building-reference" role="dialog" aria-modal="true" aria-label="River gold" onClick={e=>e.stopPropagation()}><header className="popup-topbar"><span>River gold · {game.rivers.gold[player.id]} gold</span><button onClick={()=>setShowRiverGold(false)}>×</button></header><div className="dialog-scroll-body"><p>Spend 2 gold for one resource, up to twice per turn. Exchange resources for gold at your port rate.</p>{RESOURCE_IDS.map(resource=><div key={resource} className="ck-good"><ResourceIcon resource={resource}/> {RESOURCE_INFO[resource].label} <button disabled={!!commandRejectionReason(game,{type:'riverBuyResource',playerId:player.id,resource})} onClick={()=>act({type:'riverBuyResource',playerId:player.id,resource})}>Buy for 2 gold</button> <button disabled={!!commandRejectionReason(game,{type:'riverSellResource',playerId:player.id,resource})} onClick={()=>act({type:'riverSellResource',playerId:player.id,resource})}>Sell for gold</button></div>)}</div></section></div>}
  {showHistory&&<MatchHistory game={game} viewerId={spectator?undefined:player.id} onClose={()=>setShowHistory(false)}/>} {showGuide&&<GameManual game={game} onClose={()=>setShowGuide(false)}/>} {!game.citiesKnights&&showDevelopment&&<DevelopmentDialog game={game} onCommand={act} onClose={()=>setShowDevelopment(false)}/>} {!game.citiesKnights&&humanDiscardPlayer&&humanDiscard>0&&<DiscardDialog player={humanDiscardPlayer} required={humanDiscard} onCommand={act}/>} {movingShipId&&mode==='inspect'&&<Suspense fallback={null}><ShipInspection game={game} connectionId={movingShipId} onMove={()=>setMode('moveShip')} onCommand={act} onClose={()=>setMovingShipId(null)}/></Suspense>} {selectedPirateTileId&&<div className="overlay robber-victim-overlay"><section className="robber-victim-picker" role="dialog" aria-modal="true"><header className="popup-topbar">Choose a player to rob</header><div className="dialog-scroll-body">{pirateVictims(game,selectedPirateTileId,activePlayer.id).map(victim=><div key={victim.id}>
    {Object.values(victim.resources).some(n=>n>0)&&<button onClick={()=>act({type:'movePirate',playerId:activePlayer.id,tileId:selectedPirateTileId,stealFromPlayerId:victim.id})}>{victim.name} · resource</button>}
    {(game.expansion?.cloth?.holdings[victim.id]??0)>0&&<button onClick={()=>act({type:'movePirate',playerId:activePlayer.id,tileId:selectedPirateTileId,stealFromPlayerId:victim.id,stealCloth:true})}>{victim.name} · cloth</button>}
   </div>)}<button onClick={()=>setSelectedPirateTileId(null)}>Cancel</button></div></section></div>} {selectedRobberTileId&&<div className="overlay robber-victim-overlay"><section className="robber-victim-picker" role="dialog" aria-modal="true"><header className="popup-topbar">Choose an opponent to rob</header><div className="dialog-scroll-body">{robberVictims.length>0?<><p>Steal one random resource card from a settlement beside this hex.</p>{robberVictims.map(victim=><button key={victim.id} onClick={()=>act({type:'moveRobber',playerId:activePlayer.id,tileId:selectedRobberTileId,stealFromPlayerId:victim.id})}><i style={{background:victim.color}}/>{victim.name} · {RESOURCE_IDS.reduce((sum,resource)=>sum+victim.resources[resource],0)} cards</button>)}</>:<><p>No eligible opponent has a resource card to steal on this hex.</p><button onClick={()=>setSelectedRobberTileId(null)}>Choose another hex</button></>}</div></section></div>}
  {game.turnStep==='chooseFleetResource'&&game.players.find(p=>p.id===game.pendingFleetChoices?.[0])?.controller==='human'&&<div className="overlay"><section className="robber-victim-picker" role="dialog" aria-modal="true"><header className="popup-topbar">Choose a resource</header><div className="dialog-scroll-body">{RESOURCE_IDS.map(r=><button key={r} disabled={!game.bank[r]} onClick={()=>act({type:'fleetChooseResource',playerId:game.pendingFleetChoices![0]!,resource:r})}><ResourceIcon resource={r} size={24}/> {RESOURCE_INFO[r].label}</button>)}</div></section></div>}
  {game.turnStep==='chooseFleetVictim'&&activeHuman&&<div className="overlay"><section className="robber-victim-picker" role="dialog" aria-modal="true"><header className="popup-topbar">Choose a player</header><div className="dialog-scroll-body">{game.players.filter(p=>p.id!==activePlayer.id&&RESOURCE_IDS.some(r=>p.resources[r]>0)).map(p=><button key={p.id} onClick={()=>act({type:'fleetSteal',playerId:activePlayer.id,victimId:p.id})}>{p.name}</button>)}<button onClick={()=>act({type:'fleetSteal',playerId:activePlayer.id})}>Skip</button></div></section></div>}
  {game.phase==='finished'&&<div className="overlay victory-overlay"><section className={`victory victory-screen ${localLost?'defeat-screen':''}`} role="dialog" aria-modal="true" aria-labelledby="victory-title"><div className="victory-rays" aria-hidden="true"/><div className="dialog-scroll-body"><div className="victory-crown" aria-hidden="true">{localLost?'☾':'♛'}</div><p className="victory-kicker">{localLost?'CAMPAIGN ENDED':'THE ISLAND IS SETTLED'}</p><h2 id="victory-title">{localLost?'Defeat':`${winner?.name??'A player'} is victorious!`}</h2><p className="victory-caption">{localLost?`${winner?.name??'Your rival'} claimed victory in round ${game.round}. You finished with ${player.victoryPoints} points.`:`A brilliant campaign, completed in round ${game.round}.`}</p><div className="victory-trophy">✦ <strong>{winner?.victoryPoints??0}</strong><small>VICTORY POINTS</small></div><div className="victory-standings">{[...game.players].sort((a,b)=>b.victoryPoints-a.victoryPoints).map((item,index)=><div className={item.id===game.winnerId?'winner-row':''} key={item.id}><i style={{background:item.color}}/><span>{index+1}. {item.name}</span><b>{item.victoryPoints} VP</b></div>)}</div><MatchSummary game={game}/></div><footer className="dialog-footer victory-actions"><button className="primary" onClick={()=>{const next=recreateGame((game.seed+1)>>>0);enterGame(next,next.players.every(p=>p.controller==='ai'));setMode('inspect');}}>Play Again</button><button onClick={()=>{const next=recreateGame(game.seed);enterGame(next,next.players.every(player=>player.controller==='ai'));setMode('inspect');}}>Rematch seed</button><button onClick={exportReplay}>Export replay</button><button onClick={()=>{setSessionFinished(true);setScreen('menu');setGame(null);}}>Main Menu</button></footer></section></div>}
  <Suspense fallback={panelLoading}>{game.tradersTrade&&!spectator&&activeHuman&&(showTradeWagon||['tradeMove','tradeBarbarian'].includes(game.turnStep))&&<TradersTradePanel key={game.turnStep} game={game} onCommand={act} onClose={()=>setShowTradeWagon(false)}/>} </Suspense>
  {game.barbarianAttack&&!spectator&&activeHuman&&(showAttackGold||['attackCard','attackMove','attackSteal'].includes(game.turnStep))&&<BarbarianAttackPanel key={game.turnStep} game={game} onCommand={act} onClose={()=>setShowAttackGold(false)}/>}
  {game.fishing&&showFishing&&<FishingPanel game={game} playerId={activePlayer.id} groundId={inspectedFishingGround} onCommand={act} onClose={()=>{setShowFishing(false);setInspectedFishingGround(null);}}/>}
  {game.merchantTrains?.ballot&&<WagonVoteDialog key={wagonDecisionPlayer(game)?.id+':'+!!game.merchantTrains.ballot.chooserId+':'+!!game.merchantTrains.ballot.allocating} game={game} onCommand={act}/>}
  <Suspense fallback={panelLoading}>{game.citiesKnights&&cityDetailsNode&&game.structures[cityDetailsNode]?.level===2&&<CityDetailsPopup game={game} nodeId={cityDetailsNode} readOnly={spectator||currentPlayer(game).controller!=='human'||game.structures[cityDetailsNode]!.ownerId!==currentPlayer(game).id||game.turnStep!=='actions'||game.phase!=='playing'} onClose={()=>setCityDetailsNode(null)} onTrack={track=>{setDevelopmentOwner(game.structures[cityDetailsNode]!.ownerId);setCityDetailsNode(null);setDevelopmentTrack(track);}} onCommand={act}/>} </Suspense>
  <Suspense fallback={panelLoading}>{game.citiesKnights&&developmentTrack&&<DevelopmentPopup key={developmentTrack+":"+(developmentOwner??activePlayer.id)} game={game} playerId={developmentOwner??activePlayer.id} readOnly={!activeHuman||spectator||game.phase!=='playing'||game.turnStep!=='actions'||!!developmentOwner&&developmentOwner!==activePlayer.id} track={developmentTrack} onClose={()=>setDevelopmentTrack(null)} onCommand={act}/>} </Suspense>
  <Suspense fallback={panelLoading}>{game.citiesKnights&&militaryBuild&&<MilitaryPopup key={militaryBuild} game={game} playerId={activePlayer.id} kind={militaryBuild} onClose={()=>setMilitaryBuild(null)} onCommand={act}/>} </Suspense>
  {upgradePopupNodeId&&upgradePopupStructure?.level===1&&<BuildingUpgradePopup title={restoringCity?"Restore city?":"Upgrade village?"} onClose={()=>setUpgradePopupNodeId(null)} footer={<button disabled={restoreFirst} className="primary upgrade-confirm" onClick={()=>{if(upgradeMissingResources.length){setUpgradeShortfallOpen(true);return;}act({type:'upgrade',playerId:activePlayer.id,nodeId:upgradePopupNodeId});setUpgradePopupNodeId(null);}}><span className="upgrade-confirm-label">{restoringCity?'Restore':'Confirm'}</span>{!restoringCity&&<span className="upgrade-confirm-cost" aria-label="Upgrade cost">{RESOURCE_IDS.filter(resource=>((RULESET.construction.city as Partial<Record<ResourceId,number>>)[resource]??0)>0).map(resource=><span className={`upgrade-confirm-cost-item ${activePlayer.resources[resource]>=((RULESET.construction.city as Partial<Record<ResourceId,number>>)[resource]??0)?'ready':'missing'}`} key={resource}><b>{(RULESET.construction.city as Partial<Record<ResourceId,number>>)[resource]}</b><ResourceIcon resource={resource} size={18}/></span>)}</span>}</button>}><UpgradeComparison current={<><BuildingModelPreview kind="village" color={activePlayer.color} size={128} height={88} pastureBackground/><b>Village</b><small>{restoringCity?'Pillaged city':'Current building'}</small></>} next={<><BuildingModelPreview kind="city" color={activePlayer.color} size={128} height={88} pastureBackground/><b>City</b><small>{restoringCity?'Free restoration · +1 point':'Double production · +1 point'}</small></>}/>{restoreFirst&&<p role="status">Restore your pillaged city before upgrading another settlement.</p>}</BuildingUpgradePopup>}
  {upgradeShortfallOpen&&<div className="overlay upgrade-shortfall-overlay" onClick={()=>setUpgradeShortfallOpen(false)}><section className="upgrade-shortfall-popup" role="dialog" aria-modal="true" aria-labelledby="upgrade-shortfall-title" onClick={event=>event.stopPropagation()}><header className="popup-topbar"><h2 id="upgrade-shortfall-title">More resources needed</h2><button onClick={()=>setUpgradeShortfallOpen(false)} aria-label="Close message">×</button></header><div className="dialog-scroll-body"><p>{upgradeShortfallMessage}</p></div><footer className="dialog-footer"><button className="primary" onClick={()=>setUpgradeShortfallOpen(false)}>OK</button></footer></section></div>}{playerTradeOpen&&<PlayerTradeDialog key={playerTradeOpen} game={game} counter={playerTradeOpen==='counter'} onCommand={act} onClose={()=>setPlayerTradeOpen(null)}/>}
  {game.pendingTrade&&game.players.find(p=>p.id===game.pendingTrade?.to)?.controller==='human'&&!playerTradeOpen&&<TradeResponseDialog game={game} onCommand={act} onCounter={()=>setPlayerTradeOpen('counter')}/>}
  {modal&&<TradeDialog onPlayerTrade={!shipTradePortId?()=>{setModal(false);setPlayerTradeOpen('offer');}:undefined} game={game} preferredGive={preferredPortGive??undefined} onCommands={actTrades} onClose={()=>{setModal(false);setShipTradePortId(null);setPreferredPortGive(null);}}/>}
 {settingsDialog}
  {feedbackDialog}
  {cloudCurtain}
 </main>;
}

function formatProduction(game:GameState,nodeId:string,level:1|2){const rates=expectedProductionPerRound(game,nodeId,level);return <div className="selected-rate-list">{RESOURCE_IDS.filter(resource=>(rates[resource]??0)>0).map(resource=><span key={resource}><ResourceIcon resource={resource} size={18}/>{(rates[resource]??0).toFixed(1)}</span>)}</div>}

function hideCanonicalIds(message:string){return message.replace(/\b[a-z]+:-?\d+(?:,-?\d+)+\b/gi,'a location');}

export default function AppRoot(){return <Suspense fallback={<main className="studio-loading" role="status">Loading studio…</main>}><App/></Suspense>;}
