import {generateElevation} from '@hexlands/world';
import {useEffect,useMemo,useRef,useState} from 'react';
import {LIGHTING_SCENES,type LightingScene,WEATHER_IDS,WEATHER_CONFIGS,type WeatherMode,ENVIRONMENT_DEFAULTS,environmentPreset,normalizeEnvironment,sampleEnvironment,sampleAtmosphere,type EnvironmentConfig,type EnvironmentPreset,type EnvironmentalSample,type GraphicsPreset} from '@hexlands/world';
import {WorldView,type ForestRenderStats,type MaterialSettingsById} from '@hexlands/renderer';
import {createOceanScene} from './OceanLab';
import {createFlagshipScene} from './flagshipScene';
import {GOLDEN_SCENES,createGoldenScene} from './livingWorldScenes';
import {setPreviewTerrain} from './galleryWorld';
import './ocean-lab.css';

const SCENES=['Flagship environment','Village coastline','City','Farmland','Pasture','Forested coastline','Mountain coastline','Harbor','Sandy coastline','Rocky coastline','Multiple vessels','Open ocean','Classic board 19','Classic board 37','Classic board 61','Classic board 217'] as const;
const PRESETS:EnvironmentPreset[]=['living','calm','breezy','golden','inspection'];
// Deliberately opt-in studio treatment. These use the existing authored color
// textures as low-strength bump maps; production gameplay never receives them.
const SURFACE_STUDY_OVERRIDES:MaterialSettingsById={
 'terrain.grass':{surfaceRelief:.028},
 'terrain.forest-soil':{surfaceRelief:.025},
 'terrain.agricultural-soil':{surfaceRelief:.025},
 'terrain.clay':{surfaceRelief:.03},
 'terrain.mountain-rock':{surfaceRelief:.035},
 'architecture.cut-stone':{surfaceRelief:.025},
 'architecture.roof-tiles':{surfaceRelief:.022},
 'architecture.timber':{surfaceRelief:.018},
};
const SOLAR:[keyof EnvironmentConfig,string,number,number,number][]=[
 ['sunPower','Sun intensity',0,3,.05],['ambientPower','Ambient intensity',0,3,.05],['warmth','Warmth',0,2,.05],['shadowStrength','Shadow strength',0,1,.01],['shadowHz','Shadow updates per second',1,30,1],
 ['solarStart','Solar bearing',0,360,1],['solarElevation','Fixed elevation',5,85,1],['minElevation','Minimum elevation',5,85,1],['maxElevation','Maximum elevation',5,85,1],['cycleSeconds','Cycle seconds',30,3600,1],['speed','Playback speed',0,20,.1]
];
const WIND:[keyof EnvironmentConfig,string,number,number,number][]=[
 ['windOrigin','Wind origin',0,360,1],['prevailingWind','Prevailing wind',0,360,1],['minWind','Minimum intensity',0,2,.05],['maxWind','Maximum intensity',0,2,.05],['variation','Direction variation',0,180,1],['changeSeconds','Change interval',10,300,1],['intensitySeconds','Intensity interval',5,300,1],['maxTurnRate','Maximum turn rate',.01,30,.1],['gustSeconds','Gust duration',1,60,1],['gustInterval','Gust interval',5,300,1],['gustStrength','Gust strength',0,1,.01],['calmProbability','Calm probability',0,1,.01],['calmSeconds','Calm duration',1,120,1]
];
export function EnvironmentLab({onBack}:{onBack:()=>void}){
 const [golden,setGolden]=useState('');
 const [worldSeed,setWorldSeed]=useState(42851),[vegetation,setVegetation]=useState(1),[detail,setDetail]=useState(1),[wildlife,setWildlife]=useState(1);
 const [config,setConfig]=useState<EnvironmentConfig>({...ENVIRONMENT_DEFAULTS}),[scene,setScene]=useState<typeof SCENES[number]>(SCENES[0]),[paused,setPaused]=useState(false),[time,setTime]=useState(0),[scrub,setScrub]=useState<number|undefined>(),[rotation,setRotation]=useState(18),[tilt,setTilt]=useState(38),[zoom,setZoom]=useState(1.7),[error,setError]=useState('');
 const [labQuality,setLabQuality]=useState<GraphicsPreset|'custom'>('custom');
 const [surfaceStudy,setSurfaceStudy]=useState(false);
 const [previewHour,setPreviewHour]=useState(12),[lightingPreview,setLightingPreview]=useState<'environment'|'dayNight'>('environment');
 const [constructionPreview,setConstructionPreview]=useState(0),[workerPreview,setWorkerPreview]=useState(0),[cityUpgradePreview,setCityUpgradePreview]=useState(0);
 const [savedFrame,setSavedFrame]=useState<string|null>(null),[comparisonFrames,setComparisonFrames]=useState<{a:string;b:string}|null>(null);
 const [live,setLive]=useState<EnvironmentalSample>(()=>sampleEnvironment(0,ENVIRONMENT_DEFAULTS));
 const [probe,setProbe]=useState({x:0,y:0});
 const atmosphere=sampleAtmosphere(config.seed,probe,lightingPreview==='dayNight'?previewHour/24:live.time/90,config.weatherMode);
 const game=useMemo(()=>{
  const fixture=GOLDEN_SCENES.find(item=>item.name===golden);if(fixture)return createGoldenScene(fixture,worldSeed);
  if(scene==='Flagship environment')return createFlagshipScene();
  if(scene==='City'||scene==='Farmland'||scene==='Pasture'){
   const g=createOceanScene('Village coastline');
   if(scene==='City')Object.values(g.structures).forEach(s=>{s.level=2;});
   else Object.values(g.world.tiles).forEach(tile=>setPreviewTerrain(tile,scene==='Farmland'?'farmland':'pasture'));
   g.world.elevation=generateElevation(g.world);return g;
  }
  return createOceanScene(scene);
 },[scene,golden,worldSeed]),file=useRef<HTMLInputElement>(null),canvas=useRef<HTMLCanvasElement|null>(null);
 const litGame=useMemo(()=>({...game,worldClock:game.worldClock?{...game.worldClock,elapsedMinutes:0,config:{...game.worldClock.config,startMinute:previewHour*60,mode:'frozen' as const}}:undefined}),[game,previewHour]);
 const stats=useRef<ForestRenderStats|null>(null),results=useRef<object[]>([]),[bench,setBench]=useState<number|null>(null),[recording,setRecording]=useState(false);
 const cases=useMemo(()=>[
  ...SCENES.flatMap(scene=>['fixed','sun','wind','both'].map(mode=>({scene,mode}))),
  ...(['camera','construction','workers','upgrade'] as const).map(mode=>({scene:'Flagship environment' as const,mode}))
 ],[]);
 const recorder=useRef<MediaRecorder|null>(null),recordTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(recordTimer.current)clearTimeout(recordTimer.current);if(recorder.current?.state==='recording')recorder.current.stop();},[]);
 useEffect(()=>{
  if(bench===null)return;
  const item=cases[bench];if(!item)return;
  setScene(item.scene);setLightingPreview('environment');setPaused(false);setScrub(undefined);setZoom(item.scene==='Classic board 217'?.5:item.scene.includes('Classic')?1:1.7);setRotation(18);setTilt(38);
  setConfig({...ENVIRONMENT_DEFAULTS,dynamicSun:item.mode==='sun'||item.mode==='both',dynamicWind:item.mode==='wind'||item.mode==='both'});
  let measurement:ReturnType<typeof setTimeout>|undefined,rotationTimer:ReturnType<typeof setInterval>|undefined;
  const timer=setTimeout(()=>{
   if(item.mode==='camera')rotationTimer=setInterval(()=>setRotation(r=>(r+3)%360),100);
   if(item.mode==='construction')setConstructionPreview(n=>n+1);
   if(item.mode==='workers')setWorkerPreview(n=>n+1);
   if(item.mode==='upgrade')setCityUpgradePreview(n=>n+1);
   measurement=setTimeout(()=>{
   if(rotationTimer)clearInterval(rotationTimer);
   const st=stats.current,frames=[...(st?.recentFrameTimes??[])].sort((a,b)=>a-b);results.current.push({...item,quality:labQuality,p50:frames[Math.floor(frames.length*.5)]??null,fps:st?.fps,p95:st?.frameP95Ms,p99:st?.frameP99Ms,max:st?.frameMaxMs,cpuRenderP95:st?.cpuRenderP95Ms,gpuFrameMs:st?.gpuFrameMs??null,gpuTimingSupported:st?.gpuTimingSupported??false,animationP95:st?.animationUpdateP95Ms,reflectionMs:st?.reflectionMs,drawCalls:st?.drawCalls,triangles:st?.triangles,geometries:st?.geometries,initializationMs:st?.initializationMs,initializationCount:st?.initializationCount,terrainBuilds:st?.terrainLayerBuildCount,estimatedTextureBytes:st?.estimatedTextureMemoryBytes,reflectionBytes:st?.reflectionBytes,wakeSamples:st?.wakeSamples,vessels:st?.vessels});
   if(bench+1<cases.length)setBench(bench+1);
   else{const body=JSON.stringify({seed:42851,warmupSeconds:2,measurementSeconds:4,results:results.current},null,2);
    if(import.meta.env.DEV)void fetch('/__environment-lab/benchmark',{method:'POST',headers:{'Content-Type':'application/json'},body}).then(r=>setError(r.ok?'Benchmark saved locally.':'Benchmark save failed.'));
    else{const url=URL.createObjectURL(new Blob([body],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='hexland-environment-benchmark.json';a.click();URL.revokeObjectURL(url);setError('Benchmark complete.');}setBench(null);
   }
  },4000);
  },2000);return()=>{clearTimeout(timer);if(measurement)clearTimeout(measurement);if(rotationTimer)clearInterval(rotationTimer);};
 },[bench,cases,labQuality]);
 const record=()=>{
  if(recorder.current?.state==='recording'){recorder.current.stop();return;}
  if(!canvas.current?.captureStream||typeof MediaRecorder==='undefined'){setError('Recording is unavailable.');return;}
  try{const stream=canvas.current.captureStream(30),r=new MediaRecorder(stream),chunks:BlobPart[]=[];
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   r.onstop=()=>{stream.getTracks().forEach(t=>t.stop());const blob=new Blob(chunks,{type:'video/webm'});
    if(import.meta.env.DEV)void fetch('/__environment-lab/recording',{method:'POST',headers:{'Content-Type':'video/webm'},body:blob}).then(r=>r.json()).then(v=>setError('Saved '+v.name)).catch(()=>setError('Recording save failed.'));
    else{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='hexland-environment.webm';a.click();URL.revokeObjectURL(url);}
    setRecording(false);recorder.current=null;
   };
   recorder.current=r;r.start();setRecording(true);recordTimer.current=setTimeout(()=>{if(r.state==='recording')r.stop();},10000);
  }catch{setError('Could not start recording.');}
 };
 const update=(patch:Partial<EnvironmentConfig>)=>setConfig(current=>normalizeEnvironment({...current,...patch}));
 const sample=scrub!==undefined?sampleEnvironment(scrub,config):live;
 const range=([key,label,min,max,step]:typeof SOLAR[number])=><label key={key}>{label}<span>{String(config[key])}</span><input type="range" min={min} max={max} step={step} value={Number(config[key])} onChange={e=>update({[key]:Number(e.target.value)})}/></label>;
 const toggle=(key:'dynamicSun'|'dynamicWind'|'reducedMotion',label:string)=><label><input type="checkbox" checked={config[key]} onChange={e=>update({[key]:e.target.checked})}/> {label}</label>;
 const exportConfig=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(config,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='hexland-environment.json';a.click();URL.revokeObjectURL(url);};
 const capture=useRef<(()=>string)|null>(null);
 const captureFrame=()=>{if(!capture.current)return;const data=capture.current();
  void fetch(data).then(response=>response.blob()).then(blob=>{
  if(import.meta.env.DEV)void fetch('/__environment-lab/frame',{method:'POST',headers:{'Content-Type':'image/png'},body:blob}).then(r=>r.json()).then(v=>setError('Saved '+v.name)).catch(()=>setError('Frame save failed.'));
  else{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='hexland-environment.png';a.click();URL.revokeObjectURL(url);}
  }).catch(()=>setError('Frame capture failed.'));
 };
 const saveComparisonA=()=>{if(!capture.current)return;setSavedFrame(capture.current());setComparisonFrames(null);setError('Saved A reference frame.');};
 const compareFrames=()=>{if(!savedFrame||!capture.current)return;setComparisonFrames({a:savedFrame,b:capture.current()});setError('Captured matching A/B frames.');};
 const importConfig=async(f?:File)=>{if(!f)return;try{const raw=JSON.parse(await f.text());if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error();setConfig(normalizeEnvironment(raw));setError('');}catch{setError('Invalid environment JSON.');}};
 return <main className="ocean-lab"><header><button onClick={onBack}>‹ Art Studio</button><b>Environment Lab</b><span>Production renderer</span><button onClick={()=>{setPaused(!paused);setScrub(undefined);}}> {paused?'Resume':'Pause'}</button></header>
 <section className="ocean-stage">{comparisonFrames?<div className="environment-ab"><figure><img src={comparisonFrames.a} alt="Saved baseline A"/><figcaption>A · Saved baseline</figcaption></figure><figure><img src={comparisonFrames.b} alt="Current experimental preview B"/><figcaption>B · Current preview</figcaption></figure><button onClick={()=>setComparisonFrames(null)}>Return to live view</button></div>:<WorldView state={litGame} wildlifeDensity={wildlife} graphicsQuality={labQuality==='custom'?undefined:labQuality} worldLighting={lightingPreview==='dayNight'?'dayNight':undefined} constructionPreview={constructionPreview} workerPreview={workerPreview} cityUpgradePreview={cityUpgradePreview} measureGpu mode="inspect" onPick={()=>{}} showPortIndicators={scene!=='Flagship environment'} showIndicators={scene!=='Flagship environment'} environmentOptions={config} environmentPaused={paused} animationPaused={paused} environmentTime={scrub} onEnvironmentSample={setLive} showCompass={!golden} forestOptions={{gallery:true,zoom,density:vegetation,detailDensity:detail,cameraTilt:tilt,cameraRotation:rotation,showBoundaries:false,showProductivity:scene!=='Flagship environment'}} materialOverrides={surfaceStudy?SURFACE_STUDY_OVERRIDES:undefined} oceanLab oceanLabVessels={golden?0:2} onRenderStats={s=>stats.current=s} onCapture={c=>capture.current=c} onCanvas={c=>canvas.current=c}/> }</section>
 <aside><h2>Environment</h2><label>Golden scene<select value={golden} onChange={e=>{
  const name=e.target.value;setGolden(name);const fixture=GOLDEN_SCENES.find(item=>item.name===name);
  if(fixture){setConfig({...ENVIRONMENT_DEFAULTS,lightingScene:fixture.lighting,weatherMode:fixture.weather});setZoom(fixture.layout==='transport'||fixture.layout==='mixed'?1.2:2.35);setRotation(18);setTilt(38);setLightingPreview('environment');}
 }}>{<option value="">Custom scene</option>}{GOLDEN_SCENES.map(item=><option key={item.name}>{item.name}</option>)}</select></label>
 <label>Scene<select value={scene} onChange={e=>{setGolden('');setScene(e.target.value as typeof scene);}}>{SCENES.map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Graphics quality<select value={labQuality} onChange={e=>setLabQuality(e.target.value as typeof labQuality)}>{(['custom','low','medium','high','ultra'] as const).map(q=><option key={q}>{q}</option>)}</select></label>
 <label>Preset<select value={config.preset} onChange={e=>setConfig(environmentPreset(e.target.value as EnvironmentPreset))}>{PRESETS.map(p=><option key={p}>{p}</option>)}</select></label>
 <label>Lighting scene<select value={config.lightingScene} onChange={e=>{
  const lightingScene=e.target.value as LightingScene;
  const weatherMode=lightingScene==='storm'?'rainstorm':lightingScene==='rainfall'?'rainfall':lightingScene==='overcast'?'overcast':lightingScene==='live'?'daily':'clear';
  update({lightingScene,weatherMode});
 }}>{LIGHTING_SCENES.map(scene=><option key={scene} value={scene}>{scene}</option>)}</select></label>
 <label>Weather<select value={config.weatherMode} onChange={e=>update({weatherMode:e.target.value as WeatherMode})}><option value="daily">Daily weather</option>{WEATHER_IDS.map(id=><option key={id} value={id}>{WEATHER_CONFIGS[id].label}</option>)}</select></label>
 <details><summary>Experimental material study</summary><label><input type="checkbox" checked={surfaceStudy} onChange={e=>setSurfaceStudy(e.target.checked)}/> Surface relief from authored textures</label><p>Studio preview only. Uses restrained bump relief on the existing terrain and architecture textures. Off by default; does not affect gameplay.</p></details>
 <details><summary>Atmospheric field inspection</summary>
 {(['x','y'] as const).map(axis=><label key={axis}>World {axis}<input type="number" step=".5" value={probe[axis]} onChange={e=>setProbe({...probe,[axis]:Number(e.target.value)})}/></label>)}
 <p>{atmosphere.temperature.toFixed(1)}°C · Humidity {Math.round(atmosphere.humidity*100)}%<br/>
 Clouds {Math.round(atmosphere.cloudCoverage*100)}% · {atmosphere.precipitation} {Math.round(atmosphere.precipitationIntensity*100)}%<br/>
 Wind {atmosphere.windSpeed.toFixed(2)} · Visibility {Math.round(atmosphere.visibility*100)}%</p>
 </details>
 <label>Camera rotation<input type="range" min="0" max="360" value={rotation} onChange={e=>setRotation(+e.target.value)}/></label>
 <label>Camera tilt<input type="range" min="0" max="75" value={tilt} onChange={e=>setTilt(+e.target.value)}/></label>
 <label>Zoom<input type="range" min=".5" max="5" step=".05" value={zoom} onChange={e=>setZoom(+e.target.value)}/></label>
 <details><summary>Landscape composition</summary>
 <label>Golden scene seed<input type="number" value={worldSeed} onChange={e=>setWorldSeed(Math.max(0,Math.min(2147483647,Math.trunc(Number(e.target.value)||0))))}/></label>
 <label>Vegetation density<input type="range" min="0" max="2" step=".05" value={vegetation} onChange={e=>setVegetation(+e.target.value)}/></label>
 <label>Vegetation detail<input type="range" min="0" max="2" step=".05" value={detail} onChange={e=>setDetail(+e.target.value)}/></label>
 <label>Deer and hen density<input type="range" min="0" max="1" step=".05" value={wildlife} onChange={e=>setWildlife(+e.target.value)}/></label>
 </details>
 <details open><summary>Solar lighting</summary><label>Lighting source<select value={lightingPreview} onChange={e=>setLightingPreview(e.target.value as typeof lightingPreview)}><option value="environment">Environment controls</option><option value="dayNight">World clock</option></select></label><label>World hour <span>{previewHour}:00</span><input type="range" min="0" max="23" value={previewHour} onChange={e=>setPreviewHour(+e.target.value)}/></label>{toggle('dynamicSun','Moving sun')}{(['morning','midday','afternoon','golden'] as const).map((p,i)=><button key={p} onClick={()=>update({dynamicSun:false,solarStart:[90,180,255,280][i]!,solarElevation:[30,72,42,25][i]!})}>{p}</button>)}{SOLAR.map(range)}<label>Shadow resolution<select value={config.shadowResolution} onChange={e=>update({shadowResolution:+e.target.value})}>{[1024,2048,3072].map(n=><option key={n}>{n}</option>)}</select></label><label>Rotation<select value={config.rotation} onChange={e=>update({rotation:+e.target.value as 1|-1})}><option value={1}>Clockwise</option><option value={-1}>Counterclockwise</option></select></label></details>
 <details open><summary>Wind</summary>{toggle('dynamicWind','Dynamic wind')}{WIND.map(range)}<label>Seed<input type="number" value={config.seed} onChange={e=>update({seed:+e.target.value})}/></label></details>
 <details><summary>Time and motion</summary>{toggle('reducedMotion','Reduced motion')}<label>Preview time (seconds)<input type="range" min="0" max={config.cycleSeconds} value={scrub??0} onChange={e=>{setScrub(+e.target.value);setPaused(true);setTime(+e.target.value);}}/></label><button onClick={()=>{setScrub(undefined);setPaused(false);}}>Resume live</button></details>
 <p>Sun {sample.solarBearing.toFixed(0)}° · {sample.solarElevation.toFixed(0)}° elevation<br/>Wind from {sample.windOrigin.toFixed(0)}° · {Math.round(sample.windIntensity*100)}%</p>
 <button onClick={()=>setConstructionPreview(n=>n+1)}>Preview construction</button><button onClick={()=>setWorkerPreview(n=>n+1)}>Preview resource workers</button><button disabled={!Object.values(game.structures).some(s=>s.level===2)} onClick={()=>setCityUpgradePreview(n=>n+1)}>Preview city upgrade</button><button onClick={saveComparisonA}>Save A reference</button><button disabled={!savedFrame} onClick={compareFrames}>Compare A/B side by side</button><button onClick={captureFrame}>Capture frame</button><button onClick={record}>{recording?'Stop recording':'Record 10 seconds'}</button>
 <button onClick={()=>{if(bench!==null)setBench(null);else{results.current=[];setBench(0);}}}>{bench===null?'Run environment benchmark':`Cancel benchmark ${bench+1}/${cases.length}`}</button>
 <button onClick={exportConfig}>Export preset</button><button onClick={()=>file.current?.click()}>Import preset</button><input hidden ref={file} type="file" accept=".json" onChange={e=>void importConfig(e.target.files?.[0])}/><button onClick={()=>{setConfig({...ENVIRONMENT_DEFAULTS});setScrub(0);setPaused(false);setError('');}}>Reset</button>{error&&<p role="alert">{error}</p>}
 </aside></main>;
}
