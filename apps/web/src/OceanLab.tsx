import {generateElevation} from '@hexlands/world';
import {useEffect,useMemo,useRef,useState} from 'react';
import {createGame,createPorts} from '@hexlands/engine';
import type {TerrainId} from '@hexlands/world';
import {WorldView,DEFAULT_OCEAN,WATER_PROFILES,WATER_DEBUG_VIEWS,normalizeOcean,type OceanSettings,type ForestRenderStats} from '@hexlands/renderer';
import {setPreviewTerrain} from './galleryWorld';
import './ocean-lab.css';

const SCENES=['Open ocean','Sandy coastline','Rocky coastline','Forested coastline','Mountain coastline','Village coastline','Harbor','Multiple vessels','Classic board 19','Classic board 37','Classic board 61','Classic board 217'] as const;
type Scene=typeof SCENES[number];
type Route='circuit'|'s-curve'|'straight';
const BENCH_SCENES:Scene[]=['Classic board 19','Classic board 37','Classic board 61','Open ocean'];
const BENCH_CASES=BENCH_SCENES.flatMap(scene=>[2,5,10,25,50].map(vessels=>({scene,vessels})));
export function createOceanScene(scene:Scene,seed=42851){
 const game=createGame({seed,radius:scene==='Classic board 217'?8:scene==='Classic board 61'?4:scene==='Classic board 37'?3:scene==='Classic board 19'?2:scene==='Open ocean'?0:1,preview:true,players:[{name:'Blue',controller:'human'},{name:'Red',controller:'ai'}]});
 if(!scene.startsWith('Classic board')){
  const terrain:TerrainId=scene==='Open ocean'?'lake':scene==='Rocky coastline'?'clay':scene==='Mountain coastline'?'mountain':scene==='Forested coastline'?'forest':'pasture';
  for(const tile of Object.values(game.world.tiles)){
   const mixed=scene==='Village coastline'?(tile.q===-1?'forest':tile.q===1?'mountain':tile.r===-1?'clay':'pasture'):terrain;
   setPreviewTerrain(tile,mixed);
  }
  if(scene==='Village coastline'||scene==='Harbor'){
   const ports=createPorts(game.world,game.seed);
   game.ports=scene==='Harbor'?ports.filter((_,index)=>index%3===0):ports.slice(0,1);
   for(const port of game.ports){
    const edge=game.world.connections[port.connectionId];if(!edge)continue;
    const nodeId=edge.fromNodeId;game.structures[nodeId]={id:'preview-port:'+nodeId,nodeId,ownerId:'p1',level:1};
   }
  }
  if(scene==='Village coastline'||scene==='Harbor'||scene==='Multiple vessels'){
   const nodes=Object.values(game.world.nodes).filter(n=>n.type==='vertex').sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y));
   if(scene==='Harbor')for(const port of game.ports){const connection=game.world.connections[port.connectionId];if(connection){const nodeId=connection.fromNodeId;game.structures[nodeId]={id:'ocean:'+nodeId,nodeId,ownerId:'p1',level:1};}}
   for(const [i,node] of nodes.filter((_,i)=>i%4===0).slice(0,4).entries())game.structures[node.id]={id:'ocean:'+node.id,nodeId:node.id,ownerId:i%2?'p2':'p1',level:i===1?2:1};
  }
 }
 game.phase='playing';game.robberTileId='ocean:none';game.world.elevation=generateElevation(game.world);return game;
}
export function OceanLab({onBack}:{onBack:()=>void}){
 const [scene,setScene]=useState<Scene>('Village coastline'),[settings,setSettings]=useState<OceanSettings>(normalizeOcean()),[profile,setProfile]=useState<keyof typeof WATER_PROFILES>('ocean'),[route,setRoute]=useState<Route>('circuit'),[vessels,setVessels]=useState(2),[tilt,setTilt]=useState(38),[rotation,setRotation]=useState(18),[sun,setSun]=useState(315),[recording,setRecording]=useState(false),[zoom,setZoom]=useState(2.1),[paused,setPaused]=useState(false),[stats,setStats]=useState<ForestRenderStats>({fps:0,drawCalls:0,triangles:0,geometries:0,textures:0}),[error,setError]=useState('');
 const latestStats=useRef<ForestRenderStats|null>(null),benchResults=useRef<object[]>([]);
 const [benchIndex,setBenchIndex]=useState<number|null>(null);
 useEffect(()=>{
  if(benchIndex===null)return;
  const item=BENCH_CASES[benchIndex];if(!item)return;
  setScene(item.scene);setVessels(item.vessels);setRoute('circuit');setZoom(item.scene==='Open ocean'?1.5:1);
  const timer=window.setTimeout(()=>{
   const st=latestStats.current;
   benchResults.current.push({...item,actualVessels:st?.vessels??0,fps:st?.fps,frameP95Ms:st?.frameP95Ms,frameP99Ms:st?.frameP99Ms,frameMaxMs:st?.frameMaxMs,cpuRenderP95Ms:st?.cpuRenderP95Ms,animationUpdateP95Ms:st?.animationUpdateP95Ms,reflectionMs:st?.reflectionMs,reflectionBytes:st?.reflectionBytes,drawCalls:st?.drawCalls,triangles:st?.triangles,geometries:st?.geometries,textures:st?.textures,initializationMs:st?.initializationMs,wakeSamples:st?.wakeSamples});
   if(benchIndex+1<BENCH_CASES.length)setBenchIndex(benchIndex+1);
   else{
    const data=JSON.stringify({seed:42851,quality:settings.quality,secondsPerCase:4,results:benchResults.current},null,2);
    const url=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='hexland-ocean-benchmark.json';a.click();URL.revokeObjectURL(url);
    if(import.meta.env.DEV)void fetch('/__ocean-lab/benchmark',{method:'POST',headers:{'Content-Type':'application/json'},body:data}).then(r=>r.ok?setError('Benchmark saved locally.'):setError('Benchmark download ready.'));
    setBenchIndex(null);
   }
  },4000);
  return()=>window.clearTimeout(timer);
 },[benchIndex]);
 const recorder=useRef<MediaRecorder|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);if(recorder.current?.state==='recording')recorder.current.stop();},[]);
 const record=()=>{
  if(recorder.current?.state==='recording'){recorder.current.stop();return;}
  if(!canvas.current?.captureStream||typeof MediaRecorder==='undefined'){setError('Canvas recording is unavailable in this browser.');return;}
  try{
   const stream=canvas.current.captureStream(30),r=new MediaRecorder(stream),chunks:BlobPart[]=[];
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   r.onstop=()=>{stream.getTracks().forEach(t=>t.stop());const blob=new Blob(chunks,{type:r.mimeType||'video/webm'});
   if(import.meta.env.DEV)void fetch('/__ocean-lab/recording',{method:'POST',headers:{'Content-Type':'video/webm'},body:blob}).then(response=>{if(!response.ok)throw Error();return response.json();}).then(result=>setError('Saved local recording: '+result.name)).catch(()=>setError('Local recording save failed. Download is still available.'));
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='hexland-ocean-motion.webm';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setRecording(false);recorder.current=null;};
   recorder.current=r;r.start();setRecording(true);timer.current=setTimeout(()=>{if(r.state==='recording')r.stop();},10000);
  }catch{setError('Could not start canvas recording.');}
 };
 const game=useMemo(()=>createOceanScene(scene),[scene]),canvas=useRef<HTMLCanvasElement|null>(null),file=useRef<HTMLInputElement>(null);
 const patch=<K extends keyof OceanSettings,>(key:K,value:OceanSettings[K])=>setSettings(current=>normalizeOcean({...current,[key]:value}));
 const wave=<K extends keyof OceanSettings['waves'],>(key:K,value:OceanSettings['waves'][K])=>setSettings(current=>normalizeOcean({...current,waves:{...current.waves,[key]:value}}));
 const range=(label:string,value:number,min:number,max:number,step:number,change:(value:number)=>void)=><label className="ocean-range"><span>{label} <b>{value.toFixed(2)}</b></span><input type="range" min={min} max={max} step={step} value={value} onChange={e=>change(+e.target.value)}/></label>;
 const exportPreset=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(settings,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='hexland-ocean.json';a.click();URL.revokeObjectURL(url);};
 const importPreset=async(f:File|undefined)=>{if(!f)return;try{const value=JSON.parse(await f.text());if(!value||typeof value!=='object'||Array.isArray(value))throw Error();setSettings(normalizeOcean(value));setError('');}catch{setError('Invalid ocean preset JSON.');}};
 return <main className="ocean-lab"><header><button onClick={onBack}>‹ Art Studio</button><strong>Ocean Lab</strong><span>Production water renderer · Seed 42851</span><button onClick={()=>setPaused(!paused)}>{paused?'Resume':'Pause'}</button></header>
 <section className="ocean-stage"><WorldView state={game} mode="inspect" onPick={()=>{}} oceanLab oceanLabOpen={scene==='Open ocean'} oceanLabVessels={vessels} oceanLabRoute={route} oceanOptions={settings} animationPaused={paused} forestOptions={{gallery:true,zoom,cameraTilt:tilt,cameraRotation:rotation,sunDirection:sun,showBoundaries:false,showProductivity:false}} onCanvas={c=>canvas.current=c} onRenderStats={value=>{latestStats.current=value;setStats(value);}}/></section>
 <aside><h2>Scene</h2><label>Preview<select value={scene} onChange={e=>setScene(e.target.value as Scene)}>{SCENES.map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Profile<select value={profile} onChange={e=>{const p=e.target.value as keyof typeof WATER_PROFILES;setProfile(p);setSettings(c=>({...c,waves:{...c.waves,...WATER_PROFILES[p]}}));}}>{Object.keys(WATER_PROFILES).map(p=><option key={p}>{p}</option>)}</select></label>
 <label>Quality<select value={settings.quality} onChange={e=>patch('quality',e.target.value as OceanSettings['quality'])}>{['low','medium','high','ultra'].map(q=><option key={q}>{q}</option>)}</select></label>
 <label>Route<select value={route} onChange={e=>setRoute(e.target.value as Route)}><option value="circuit">Island circuit</option><option value="s-curve">S curve</option><option value="straight">Long crossing</option></select></label>
 {range('Vessels',vessels,0,50,1,v=>setVessels(Math.round(v)))}
 {range('Camera zoom',zoom,.45,6,.05,setZoom)}{range('Camera tilt',tilt,0,75,1,setTilt)}{range('Camera rotation',rotation,0,360,1,setRotation)}{range('Sun direction',sun,0,360,1,setSun)}
 <details open><summary>Waves and wind</summary>{range('Amplitude',settings.waves.amplitude,0,3,.05,v=>wave('amplitude',v))}{range('Wavelength',settings.waves.wavelength,.4,3,.05,v=>wave('wavelength',v))}{range('Speed',settings.waves.speed,0,3,.05,v=>wave('speed',v))}{range('Steepness',settings.waves.steepness,0,1,.05,v=>wave('steepness',v))}{range('Wind direction',settings.waves.direction*180/Math.PI,-180,180,1,v=>wave('direction',v*Math.PI/180))}{range('Wave count',settings.waves.count,1,5,1,v=>wave('count',Math.round(v)))}{range('Normal detail',settings.normalStrength,0,2,.05,v=>patch('normalStrength',v))}{range('Wind intensity',settings.windIntensity,0,2,.05,v=>patch('windIntensity',v))}</details>
 <details><summary>Reflections and color</summary><label><input type="checkbox" checked={settings.reflection} onChange={e=>patch('reflection',e.target.checked)}/> Planar reflections</label>
 {(['reflectionIntensity','reflectionRoughness','skyIntensity','fresnel','sunGlint','caustics','transparency','refraction','reflectionHz'] as const).map(k=><div key={k}>{range(k,settings[k],k==='reflectionHz'?1:0,k==='reflectionHz'?30:k==='transparency'?1:2,.05,v=>patch(k,v))}</div>)}
 <label>Reflection resolution<select value={settings.reflectionResolution} onChange={e=>patch('reflectionResolution',+e.target.value)}>{[0,128,256,512,768,1024].map(n=><option key={n} value={n}>{n||'Quality default'}</option>)}</select></label>
 {(['deepColor','shallowColor'] as const).map(k=><label key={k}>{k}<input type="color" value={settings[k]} onChange={e=>patch(k,e.target.value)}/></label>)}</details>
 <details><summary>Coast and vessels</summary>{(['shallowDistance','foam','foamWidth','coastalAttenuation','wakeIntensity','wakeLifetime','buoyancy','shoreSpeed'] as const).map(k=><div key={k}>{range(k,settings[k],k==='wakeLifetime'?2:k==='shallowDistance'?.4:k==='foamWidth'?.05:0,k==='wakeLifetime'?40:k==='shallowDistance'?6:k==='foamWidth'?1:2,.05,v=>patch(k,v))}</div>)}</details>
 <label>Debug view<select value={settings.debug} onChange={e=>patch('debug',e.target.value as OceanSettings['debug'])}>{WATER_DEBUG_VIEWS.map(d=><option key={d}>{d}</option>)}</select></label>
 <h3>Renderer</h3><p>{stats.fps} FPS · {stats.drawCalls} calls<br/>P95 {stats.frameP95Ms?.toFixed(1)??'—'} ms · P99 {stats.frameP99Ms?.toFixed(1)??'—'} ms<br/>{stats.triangles.toLocaleString()} triangles · {stats.geometries} geometries<br/>Reflection {stats.reflectionMs?.toFixed(1)??'0'} ms CPU · {((stats.reflectionBytes??0)/1048576).toFixed(1)} MiB target<br/>{stats.vessels??0} vessels · {stats.wakeSamples??0} wake samples</p>
 <button onClick={exportPreset}>Export preset</button><button onClick={()=>file.current?.click()}>Import preset</button><input hidden type="file" accept=".json" ref={file} onChange={e=>void importPreset(e.target.files?.[0])}/>{error&&<p role="alert">{error}</p>}
 <button onClick={()=>{if(benchIndex!==null){setBenchIndex(null);return;}benchResults.current=[];setBenchIndex(0);}}>{benchIndex===null?'Run 20-case benchmark':`Cancel benchmark · ${benchIndex+1}/${BENCH_CASES.length}`}</button>
 <button onClick={record}>{recording?'Stop recording':'Record 10 seconds'}</button><button onClick={()=>{if(!canvas.current)return;const a=document.createElement('a');a.href=canvas.current.toDataURL('image/png');a.download='hexland-ocean.png';a.click();}}>Capture frame</button>
 </aside></main>;
}
