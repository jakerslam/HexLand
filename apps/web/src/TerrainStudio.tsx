import {useMemo,useRef,useState} from 'react';
import {createGame} from '@hexlands/engine';
import {DEFAULT_ELEVATION,generateElevation,TERRAIN_TRANSITION_PRESETS,sampleTerrainInfluences,sampleTerrainHeight,sampleTerrainSlope,sampleTerrainCurvature,getTerrainBoundaryDistance,sampleVegetationSuitability,sampleGeologicalExposure,logicalTerrainAt,DEFAULT_GEOLOGY,ENVIRONMENT_DEFAULTS,type GeologicalConfig,type TerrainTransitionSettings,type ElevationConfig,type TerrainId} from '@hexlands/world';
import {WorldView,type TerrainDiagnostic,type ForestRenderStats} from '@hexlands/renderer';
import {setPreviewTerrain} from './galleryWorld';
import './terrain-studio.css';

const SCENES=['Flagship coast','Flat lowland','Rolling pasture','Agricultural valley','Elevated forest','Foothills','Mountain range','Single mountain hex','Two mountain hexes','Three mountain hexes','Mountain valley with settlements','Mountain pass','Clay hills','Terracotta cliffs','Mountain to clay','River valley','Forested foothills','Coastal lowland','Coastal cliffs','Inland lake','Multiple islands','Classic board','Stress board'] as const;
type Scene=typeof SCENES[number];
type TerrainPreset={seed:number;config:ElevationConfig;scene:Scene;peakScale:number;clayScale:number;borders:boolean;camera:{tilt:number;rotation:number;zoom:number};transitions?:TerrainTransitionSettings;geology?:GeologicalConfig};
const TERRAINS:TerrainId[]=['farmland','pasture','forest','clay','mountain','desert','lake'];
const defaults=(seed:number):ElevationConfig=>({...structuredClone(DEFAULT_ELEVATION),seed:(seed^0x57e1a710)>>>0});
function terrainScene(scene:Scene,seed:number,config:ElevationConfig){
 const game=createGame({seed,radius:scene==='Stress board'?4:scene==='Multiple islands'?3:2,preview:true});
 if(scene!=='Classic board'){
  for(const tile of Object.values(game.world.tiles)){
   const {q,r}=tile,x=1.5*q,y=Math.sqrt(3)*(r+q/2),radius=Math.hypot(x,y);
   let terrain:TerrainId='pasture';
   switch(scene){
    case 'Flat lowland':terrain='farmland';break;
    case 'Rolling pasture':terrain='pasture';break;
    case 'Elevated forest':terrain='forest';break;
    case 'Mountain range':terrain='mountain';break;
    case 'Single mountain hex':terrain=tile.id==='0,0'?'mountain':'pasture';break;
    case 'Two mountain hexes':terrain=['0,0','1,0'].includes(tile.id)?'mountain':'pasture';break;
    case 'Three mountain hexes':terrain=['0,0','1,0','0,1'].includes(tile.id)?'mountain':'pasture';break;
    case 'Mountain valley with settlements':case 'River valley':terrain=Math.abs(x)<1.15?'farmland':'mountain';break;
    case 'Terracotta cliffs':terrain=y< -2?'pasture':'clay';break;
    case 'Mountain to clay':terrain=x< -1?'mountain':x>1?'clay':'forest';break;
    case 'Forested foothills':terrain=y>1?'mountain':y>-.8?'forest':'pasture';break;

    case 'Clay hills':terrain='clay';break;
    case 'Mountain pass':terrain=Math.abs(x)<1?'pasture':'mountain';break;
    case 'Foothills':terrain=y>1?'mountain':y< -1?'farmland':'forest';break;
    case 'Agricultural valley':terrain=Math.abs(x)>2.2?'forest':y>2?'mountain':'farmland';break;
    case 'Inland lake':terrain=radius<1.9?'lake':y>1?'forest':'pasture';break;
    case 'Multiple islands':terrain=Math.sin(q*1.7+r*.6)+Math.cos(r*1.5-q*.4)<-.25?'lake':y>1?'mountain':'forest';break;
    case 'Coastal lowland':terrain=y< -1.5?'lake':'pasture';break;
    case 'Coastal cliffs':terrain=y< -1.5?'lake':x<0?'clay':'mountain';break;
    default:terrain=y>2.4?(x<.5?'mountain':'forest'):y< -2.5?'lake':x< -1.5?'forest':x>2.2?'clay':y<.2?'farmland':'pasture';
   }
   if(scene==='Flagship coast'&&terrain==='lake'){delete game.world.tiles[tile.id];continue;}
   setPreviewTerrain(tile,terrain);
  }
 }
 if(scene==='Flagship coast'||scene==='Mountain valley with settlements'||scene==='Mountain pass'){
  for(const [id,n] of Object.entries(game.world.nodes)){n.adjacentTileIds=n.adjacentTileIds.filter(t=>!!game.world.tiles[t]);if(!n.adjacentTileIds.length)delete game.world.nodes[id];}
  for(const [id,e] of Object.entries(game.world.connections)){e.adjacentTileIds=e.adjacentTileIds.filter(t=>!!game.world.tiles[t]);if(!e.adjacentTileIds.length||!game.world.nodes[e.fromNodeId]||!game.world.nodes[e.toNodeId])delete game.world.connections[id];}
  const nodes=Object.values(game.world.nodes).filter(n=>n.type==='vertex');
  const nearest=(x:number,y:number)=>[...nodes].sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]!;
  const sites=[nearest(.1,-1),nearest(1.8,-.7),nearest(.6,-2)];
  for(const [i,n] of sites.entries())game.structures[n.id]={id:'studio:'+n.id,nodeId:n.id,ownerId:'p1',level:i===0?2:1};
  const edges=Object.values(game.world.connections).filter(e=>e.kind==='perimeter');
  const coast=edges.find(e=>e.adjacentTileIds.length===1&&game.world.nodes[e.fromNodeId]!.y<0);
  if(coast){game.ports=[{id:'studio-port',connectionId:coast.id,ratio:3}];const n=game.world.nodes[coast.fromNodeId]!;game.structures[n.id]={id:'studio:port',nodeId:n.id,ownerId:'p1',level:1};}
  const connected=new Set([sites[0]!.id]);
  for(const site of sites.slice(1)){
   const queue=[...connected].map(id=>({id,path:[] as string[]})),seen=new Set(connected);
   while(queue.length){const item=queue.shift()!;if(item.id===site.id){for(const id of item.path){const e=game.world.connections[id]!;game.roads[id]={id:'studio:'+id,connectionId:id,ownerId:'p1'};connected.add(e.fromNodeId);connected.add(e.toNodeId);}break;}
    for(const e of edges){const next=e.fromNodeId===item.id?e.toNodeId:e.toNodeId===item.id?e.fromNodeId:null;if(next&&!seen.has(next)){seen.add(next);queue.push({id:next,path:[...item.path,e.id]});}}
   }
  }
 }
 game.world.elevation=generateElevation(game.world,config);game.phase='playing';game.robberTileId='studio:none';return game;
}

export function TerrainStudio({onBack}:{onBack:()=>void}){
 const [scene,setScene]=useState<Scene>('Flagship coast'),[seed,setSeed]=useState(42851);
 const [draft,setDraft]=useState(()=>defaults(42851)),[applied,setApplied]=useState(()=>defaults(42851)),[previous,setPrevious]=useState<ElevationConfig|null>(null),[appliedSeed,setAppliedSeed]=useState(42851);
 const [diagnostic,setDiagnostic]=useState<TerrainDiagnostic|'off'>('off'),[terrain,setTerrain]=useState<TerrainId>('forest'),[contourInterval,setContourInterval]=useState(.1);
 const [inspection,setInspection]=useState<{x:number;y:number}|null>(null);
 const [tilt,setTilt]=useState(48),[rotation,setRotation]=useState(18),[zoom,setZoom]=useState(2.15),[paused,setPaused]=useState(false),[recording,setRecording]=useState(false),[error,setError]=useState('');
 const [stats,setStats]=useState<ForestRenderStats|null>(null),[preset,setPreset]=useState<'subtle'|'moderate'|'dramatic'>('moderate');
 const [geologyDraft,setGeologyDraft]=useState(()=>structuredClone(DEFAULT_GEOLOGY)),[geologyApplied,setGeologyApplied]=useState(()=>structuredClone(DEFAULT_GEOLOGY)),[previousGeology,setPreviousGeology]=useState<GeologicalConfig|null>(null);
 const [peakScale,setPeakScale]=useState(1),[clayScale,setClayScale]=useState(1),[borders,setBorders]=useState(false);
 const [transitionDraft,setTransitionDraft]=useState<TerrainTransitionSettings>({...TERRAIN_TRANSITION_PRESETS.classic}),[transitions,setTransitions]=useState<TerrainTransitionSettings>({...TERRAIN_TRANSITION_PRESETS.classic}),[previousTransitions,setPreviousTransitions]=useState<TerrainTransitionSettings|null>(null);
 const [transitionStyle,setTransitionStyle]=useState<keyof typeof TERRAIN_TRANSITION_PRESETS>('classic');
 const [presetName,setPresetName]=useState(''),[savedPresets,setSavedPresets]=useState<Record<string,TerrainPreset|ElevationConfig>>(()=>{try{return JSON.parse(localStorage.getItem('hexland-terrain-presets')??'{}');}catch{return {};}});
 const currentPreset=():TerrainPreset=>({seed,config:draft,scene,peakScale,clayScale,borders,camera:{tilt,rotation,zoom},transitions:transitionDraft,geology:geologyDraft});
 const loadPresentation=(v:Partial<TerrainPreset>)=>{
  if(v.geology&&v.geology.version===1&&typeof v.geology.enabled==='boolean'&&[v.geology.connectivity,v.geology.mixed,v.geology.blend,...[v.geology.mountain,v.geology.clay].flatMap(p=>[p?.elevation,p?.ridge,p?.frequency,p?.roughness,p?.direction,p?.foothills])].every(Number.isFinite))setGeologyDraft(structuredClone(v.geology));
  if(v.scene&&SCENES.includes(v.scene))setScene(v.scene);
  if(Number.isFinite(v.peakScale))setPeakScale(Math.max(.5,Math.min(1.5,v.peakScale!)));
  if(Number.isFinite(v.clayScale))setClayScale(Math.max(.5,Math.min(1.5,v.clayScale!)));
  if(typeof v.borders==='boolean')setBorders(v.borders);
  if(v.transitions?.version===1&&typeof v.transitions.enabled==='boolean'){
   const t=v.transitions,keys=['rounding','width','displacement','frequency','elevationResponse','slopeResponse','vegetation','geology','cultivation'] as const;
   if(keys.every(k=>Number.isFinite(t[k])&&t[k]>=0&&t[k]<=2))setTransitionDraft({...t});
  }
  if(v.camera){const c=v.camera;if(Number.isFinite(c.tilt))setTilt(Math.max(0,Math.min(75,c.tilt)));if(Number.isFinite(c.rotation))setRotation(Math.max(0,Math.min(360,c.rotation)));if(Number.isFinite(c.zoom))setZoom(Math.max(.4,Math.min(4,c.zoom)));}
 };
 const canvas=useRef<HTMLCanvasElement|null>(null),capture=useRef<(()=>string)|null>(null),file=useRef<HTMLInputElement>(null),recorder=useRef<MediaRecorder|null>(null);
 const game=useMemo(()=>{const game=terrainScene(scene,appliedSeed,applied);game.world.geology=geologyApplied;return game;},[scene,appliedSeed,applied,geologyApplied]);
 const sample=useMemo(()=>{if(!inspection)return null;const {x,y}=inspection,w=game.world;return {
  logical:logicalTerrainAt(w,x,y)?.terrainId??'lake',weights:sampleTerrainInfluences(w,x,y,transitions),
  height:sampleTerrainHeight(w,x,y),slope:sampleTerrainSlope(w,x,y).gradient,curvature:sampleTerrainCurvature(w,x,y),
  boundary:getTerrainBoundaryDistance(w,x,y),vegetation:sampleVegetationSuitability(w,x,y,transitions),geology:sampleGeologicalExposure(w,x,y,transitions)
 };},[inspection,game,transitions]);
 const patch=(key:'verticalScale'|'variation'|'noiseFrequency'|'neighborhood'|'seed',value:number)=>setDraft(c=>({...c,[key]:value}));
 const apply=()=>{setPreviousGeology(geologyApplied);setGeologyApplied(structuredClone(geologyDraft));setPrevious(applied);setPreviousTransitions(transitions);setTransitions(transitionDraft);setApplied(draft);setAppliedSeed(seed);};
 const choosePreset=(p:typeof preset)=>{setPreset(p);setDraft(c=>({...c,verticalScale:p==='subtle'?.07:p==='dramatic'?.28:.14}));};
 const range=(label:string,value:number,min:number,max:number,step:number,change:(n:number)=>void)=><label key={label}>{label} · {value.toFixed(2)}<input type="range" min={min} max={max} step={step} value={value} onChange={e=>change(+e.target.value)}/></label>;
 const download=(url:string,name:string)=>{const a=document.createElement('a');a.href=url;a.download=name;a.click();};
 const exportConfig=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(currentPreset(),null,2)],{type:'application/json'}));download(url,'hexland-elevation.json');URL.revokeObjectURL(url);};
 const importConfig=async(f?:File)=>{if(!f)return;try{
  const v=JSON.parse(await f.text()),c=v.config;
  if(!Number.isInteger(v.seed)||c?.version!==1||!Number.isInteger(c.seed)||!Number.isFinite(c.verticalScale)||c.verticalScale<0||c.verticalScale>1||!Number.isFinite(c.variation)||c.variation<0||c.variation>3||!Number.isFinite(c.noiseFrequency)||c.noiseFrequency<.01||c.noiseFrequency>2||!Number.isFinite(c.neighborhood)||c.neighborhood<0||c.neighborhood>1||!TERRAINS.every(t=>{const r=c.terrain?.[t];return r&&[r.min,r.default,r.max].every(Number.isFinite)&&r.min<=r.default&&r.default<=r.max&&r.min>=-3&&r.max<=4;}))throw Error();
  setSeed(v.seed);setDraft(c);loadPresentation(v);setError('');
 }catch{setError('Invalid elevation configuration.');}};
 const record=()=>{
  if(recorder.current?.state==='recording'){recorder.current.stop();return;}
  if(!canvas.current?.captureStream||typeof MediaRecorder==='undefined'){setError('Recording unavailable in this browser.');return;}
  try{const stream=canvas.current.captureStream(30),r=new MediaRecorder(stream),chunks:BlobPart[]=[];
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   r.onstop=()=>{stream.getTracks().forEach(t=>t.stop());const blob=new Blob(chunks,{type:r.mimeType});void saveCapture(blob);const url=URL.createObjectURL(blob);download(url,'hexland-terrain.webm');setTimeout(()=>URL.revokeObjectURL(url),1000);setRecording(false);recorder.current=null;};
   recorder.current=r;r.start();setRecording(true);
  }catch{setError('Could not start recording.');}
 };
 const saveCapture=async(blob:Blob)=>{
  if(!import.meta.env.DEV)return;
  try{const response=await fetch('/__terrain-studio/capture',{method:'POST',headers:{'Content-Type':blob.type.startsWith('video/')?'video/webm':'image/png','X-Terrain-Reference':applied.verticalScale===0?'flat':'elevated'},body:blob});
   if(!response.ok)throw Error();setError('Saved to docs/assets/terrain.');
  }catch{setError('Could not save capture to the checkout.');}
 };
 const screenshot=async()=>{const url=capture.current?.();if(!url)return;const blob=await (await fetch(url)).blob();await saveCapture(blob);download(url,'hexland-terrain.png');};
 return <main className="terrain-studio">
  <header><button onClick={onBack}>‹ Art Studio</button><strong>Terrain Studio</strong><span>Production terrain surface</span><button onClick={()=>setPaused(!paused)}>{paused?'Resume':'Pause'}</button></header>
  <section className="terrain-stage"><WorldView state={game} mode="inspect" onPick={()=>{}} showCompass={false} showPortIndicators={false} showPlacementOptions={false}
   environmentOptions={{...ENVIRONMENT_DEFAULTS,weatherMode:'clear',lightingScene:'midday'}} environmentPaused worldLighting="fixed"
   forestOptions={{gallery:true,zoom,cameraTilt:tilt,cameraRotation:rotation,showBoundaries:borders,showProductivity:false}}
   mountainOptions={{peakScale}} clayOptions={{reliefScale:clayScale}} terrainTransitions={transitions} onTerrainInspect={setInspection}
   oceanLab oceanLabVessels={2} terrainDiagnostic={diagnostic==='off'?undefined:diagnostic} terrainContourInterval={contourInterval} animationPaused={paused} onCanvas={c=>canvas.current=c} onCapture={c=>capture.current=c} onRenderStats={setStats}/></section>
  <aside>
   <label>Scene<select value={scene} onChange={e=>setScene(e.target.value as Scene)}>{SCENES.map(s=><option key={s}>{s}</option>)}</select></label>
   <label>World seed<input type="number" value={seed} onChange={e=>setSeed(Math.trunc(+e.target.value))}/></label>
   <label>Elevation seed<input type="number" value={draft.seed} onChange={e=>patch('seed',Math.trunc(+e.target.value))}/></label>
   <details open><summary>Geological formations</summary>
    <label>Formation renderer<select value={geologyDraft.mode??'connected'} onChange={e=>{const mode=e.target.value as GeologicalConfig['mode'];setGeologyDraft(g=>({...g,mode}));setGeologyApplied(g=>({...g,mode,enabled:true}));}}><option value="original">Original detailed</option><option value="continuous">Continuous smooth</option><option value="connected">Connected detailed</option></select></label>
    <label>Varied mountain ridges<input type="checkbox" checked={geologyDraft.variedRidges!==false} onChange={e=>{const variedRidges=e.target.checked;setGeologyDraft(g=>({...g,variedRidges}));setGeologyApplied(g=>({...g,variedRidges}));}}/></label>
    <label>Connected formations<input type="checkbox" checked={geologyDraft.enabled} onChange={e=>setGeologyDraft(g=>({...g,enabled:e.target.checked}))}/></label>
    {(['connectivity','mixed','blend'] as const).map(key=>range(key,geologyDraft[key],0,1,.05,n=>setGeologyDraft(g=>({...g,[key]:n}))))}
    {geologyDraft.mode==='continuous'&&(['mountain','clay'] as const).map(kind=><details key={kind}><summary>{kind==='mountain'?'Mountain':'Clay'} profile</summary>
     {(['elevation','ridge','frequency','roughness','direction','foothills'] as const).map(key=>range(key,geologyDraft[kind][key],key==='frequency'?.2:0,key==='direction'?360:key==='elevation'?2:key==='frequency'?2:1,key==='direction'?1:.05,n=>setGeologyDraft(g=>({...g,[kind]:{...g[kind],[key]:n}}))))}
    </details>)}
   </details>
   <label>Vertical style<select value={preset} onChange={e=>choosePreset(e.target.value as typeof preset)}>{['subtle','moderate','dramatic'].map(p=><option key={p}>{p}</option>)}</select></label>
   {range('Vertical scale',draft.verticalScale,0,.5,.01,n=>patch('verticalScale',n))}
   {range('Variation',draft.variation,0,3,.05,n=>patch('variation',n))}
   {range('Noise frequency',draft.noiseFrequency,.01,2,.01,n=>patch('noiseFrequency',n))}
   {range('Neighborhood',draft.neighborhood,0,1,.01,n=>patch('neighborhood',n))}
   <label>Terrain range<select value={terrain} onChange={e=>setTerrain(e.target.value as TerrainId)}>{TERRAINS.map(t=><option key={t}>{t}</option>)}</select></label>
   {(['min','default','max'] as const).map(key=>range(key,draft.terrain[terrain][key],terrain==='lake'?-3:0,terrain==='lake'?-1:4,.1,n=>setDraft(c=>{
    const r={...c.terrain[terrain],[key]:n};r.default=Math.max(r.min,Math.min(r.max,r.default));if(r.min>r.max)return c;
    return {...c,terrain:{...c.terrain,[terrain]:r}};
   })))}
   <div className="terrain-actions"><button onClick={apply}>Apply</button><button onClick={()=>{setPrevious(applied);setPreviousTransitions(transitions);const flat={...applied,verticalScale:0};setApplied(flat);setDraft(flat);setPreviousGeology(geologyApplied);const flatGeology={...geologyApplied,mountain:{...geologyApplied.mountain,elevation:0},clay:{...geologyApplied.clay,elevation:0}};setGeologyApplied(flatGeology);setGeologyDraft(flatGeology);}}>Flat reference</button><button disabled={!previous} onClick={()=>{if(previous){setApplied(previous);setDraft(previous);if(previousGeology){setGeologyApplied(previousGeology);setGeologyDraft(previousGeology);setPreviousGeology(geologyApplied);}setPrevious(applied);if(previousTransitions){setTransitions(previousTransitions);setTransitionDraft(previousTransitions);setPreviousTransitions(transitions);}}}}>Compare previous</button></div>
   <label>Boundary profile<select value={transitionStyle} onChange={e=>{const k=e.target.value as keyof typeof TERRAIN_TRANSITION_PRESETS;setTransitionStyle(k);setTransitionDraft({...TERRAIN_TRANSITION_PRESETS[k]});}}>{Object.keys(TERRAIN_TRANSITION_PRESETS).map(k=><option key={k}>{k}</option>)}</select></label>
   <label>Organic boundaries<input type="checkbox" checked={transitionDraft.enabled} onChange={e=>setTransitionDraft(t=>({...t,enabled:e.target.checked}))}/></label>
   {(['rounding','width','displacement','frequency','elevationResponse','slopeResponse','vegetation','geology','cultivation'] as const).map(k=><div key={k}>{range(k,transitionDraft[k],0,k==='frequency'?2:1,.01,n=>setTransitionDraft(t=>({...t,[k]:n})))}</div>)}
   <div className="terrain-actions"><button onClick={()=>{const c=defaults(seed);setDraft(c);setGeologyDraft(structuredClone(DEFAULT_GEOLOGY));setPreset('moderate');setTransitionDraft({...TERRAIN_TRANSITION_PRESETS.classic});setTransitionStyle('classic');}}>Reset</button><button onClick={exportConfig}>Export</button><button onClick={()=>file.current?.click()}>Import</button><input hidden ref={file} type="file" accept=".json" onChange={e=>void importConfig(e.target.files?.[0])}/></div>
   <label>Preset name<input value={presetName} onChange={e=>setPresetName(e.target.value)}/></label>
   <div className="terrain-actions"><button disabled={!presetName.trim()} onClick={()=>{const next={...savedPresets,[presetName.trim()]:structuredClone(currentPreset())};setSavedPresets(next);localStorage.setItem('hexland-terrain-presets',JSON.stringify(next));}}>Save preset</button></div>
   <label>Saved presets<select value="" onChange={e=>{const c=savedPresets[e.target.value];if(!c)return;if('config' in c){setDraft(structuredClone(c.config));setSeed(c.seed);loadPresentation(c);}else setDraft(structuredClone(c));}}><option value="">Choose preset</option>{Object.keys(savedPresets).map(name=><option key={name}>{name}</option>)}</select></label>
   {range('Mountain prominence',peakScale,.5,1.5,.05,n=>{setPeakScale(n);setGeologyDraft(g=>({...g,mountain:{...g.mountain,elevation:DEFAULT_GEOLOGY.mountain.elevation*n}}));})}
   {range('Clay relief',clayScale,.5,1.5,.05,n=>{setClayScale(n);setGeologyDraft(g=>({...g,clay:{...g.clay,elevation:DEFAULT_GEOLOGY.clay.elevation*n}}));})}
   <label>Hex borders<input type="checkbox" checked={borders} onChange={e=>setBorders(e.target.checked)}/></label>
   <label>Diagnostic<select value={diagnostic} onChange={e=>setDiagnostic(e.target.value as typeof diagnostic)}>{['off','elevation','slope','triangles','water-depth','contours','normals','vertices','influence','vegetation','geology'].map(d=><option key={d}>{d}</option>)}</select></label>
   {diagnostic==='contours'&&range('Contour interval',contourInterval,.025,.3,.025,setContourInterval)}
   <p>Click the terrain to inspect a position.</p>
   {sample&&<section className="terrain-inspection"><strong>{sample.logical}</strong><p>Height {sample.height.toFixed(2)} · slope {sample.slope.toFixed(2)} · curvature {sample.curvature.toFixed(2)}</p><p>Boundary {Number.isFinite(sample.boundary)?sample.boundary.toFixed(2):'—'} · vegetation {sample.vegetation.toFixed(2)} · geology {sample.geology.toFixed(2)}</p>{Object.entries(sample.weights).filter(([,v])=>v>.01).map(([id,v])=><div key={id}>{id} {Math.round(v*100)}%</div>)}</section>}
   {range('Camera tilt',tilt,0,75,1,setTilt)}{range('Rotation',rotation,0,360,1,setRotation)}{range('Zoom',zoom,.4,4,.05,setZoom)}
   <p>{stats?.fps??'—'} FPS · {stats?.drawCalls??'—'} calls · p95 {stats?.frameP95Ms?.toFixed(1)??'—'} ms</p>
   <div className="terrain-actions"><button onClick={()=>void screenshot()}>Screenshot</button><button onClick={record}>{recording?'Stop recording':'Record'}</button></div>
   {error&&<p role="alert">{error}</p>}
  </aside>
 </main>;
}
