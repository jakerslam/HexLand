import {useEffect,useMemo,useState} from 'react';
import {ENVIRONMENT_DEFAULTS,LIGHTING_SCENES,WEATHER_IDS,type LightingScene,type WeatherMode} from '@hexlands/world';
import {WorldView} from '@hexlands/renderer';
import {GOLDEN_SCENES,createGoldenScene} from './livingWorldScenes';
import {adaptiveMusicDiagnostics,configureAdaptiveMusic,getAdaptiveMusicConfig,previewAdaptiveTrack,returnToMenuMusic,setMusicEnabled,updateAtmosphereMusic} from './audio';
import {validateMusicConfig,type MusicConfig,type MusicWeather,type MusicPeriod} from './adaptiveMusic';
import './terrain-studio.css';

const weather:MusicWeather[]=['clear','cloudy','overcast','lightRain','heavyRain','storm','fog','snow'];
const periods:MusicPeriod[]=['dawn','morning','midday','afternoon','golden','dusk','night'];
export function AdaptiveMusicStudio({onBack,musicEnabled}:{onBack:()=>void;musicEnabled:boolean}){
 const [draft,setDraft]=useState<MusicConfig>(getAdaptiveMusicConfig),[profile,setProfile]=useState('default');
 const [scene,setScene]=useState(0),[weatherMode,setWeather]=useState<WeatherMode>('clear'),[lighting,setLighting]=useState<LightingScene>('morning');
 const [playing,setPlaying]=useState(false),[manual,setManual]=useState(false),[status,setStatus]=useState(''),[diagnostics,setDiagnostics]=useState(adaptiveMusicDiagnostics);
 const game=useMemo(()=>createGoldenScene(GOLDEN_SCENES[scene]!,42851),[scene]);
 const selected=draft.profiles.find(p=>p.id===profile)??draft.profiles[0]!;
 useEffect(()=>()=>returnToMenuMusic(musicEnabled),[musicEnabled]);
 const apply=()=>{if(!configureAdaptiveMusic(draft)){setStatus('Invalid configuration');return false;}setStatus('Configuration saved');return true;};
 const patchProfile=(patch:Partial<typeof selected>)=>setDraft(c=>({...c,profiles:c.profiles.map(p=>p.id===selected.id?{...p,...patch}:p)}));
 const toggle=<T extends string,>(values:T[]|undefined,v:T)=>values?.includes(v)?values.filter(x=>x!==v):[...(values??[]),v];
 const exportFile=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download='hexland-music.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const start=()=>{if(!apply())return;setManual(false);setPlaying(true);setMusicEnabled(true,'game');};
 const stop=()=>{setPlaying(false);returnToMenuMusic(musicEnabled);};
 return <main className="terrain-studio">
  <header><button onClick={onBack}>‹ Art Studio</button><strong>Adaptive Music Studio</strong><span>Production audio and environment</span></header>
  <section className="terrain-stage"><WorldView state={game} mode="inspect" onPick={()=>{}} showCompass={false} showPlacementOptions={false}
   environmentOptions={{...ENVIRONMENT_DEFAULTS,weatherMode,lightingScene:lighting}} worldLighting="dayNight"
   onAtmosphereSample={(w,p)=>{if(playing&&!manual){updateAtmosphereMusic(w,p);setDiagnostics(adaptiveMusicDiagnostics());}}}/></section>
  <aside>
   <label>World<select value={scene} onChange={e=>setScene(+e.target.value)}>{GOLDEN_SCENES.map((s,i)=><option key={s.name} value={i}>{s.name}</option>)}</select></label>
   <label>Weather<select value={weatherMode} onChange={e=>setWeather(e.target.value as WeatherMode)}>{['daily',...WEATHER_IDS].map(w=><option key={w}>{w}</option>)}</select></label>
   <label>Time of day<select value={lighting} onChange={e=>setLighting(e.target.value as LightingScene)}>{LIGHTING_SCENES.map(t=><option key={t}>{t}</option>)}</select></label>
   <div className="terrain-actions"><button onClick={start}>Preview adaptive</button><button onClick={stop}>Stop preview</button></div>
   <p role="status">{playing?(manual?'Track preview':`Profile: ${diagnostics.profile??'waiting'} · Track: ${diagnostics.track??'silence'} · ${diagnostics.activeInstances} audio instances`):status}</p>
   <label>Track preview<select defaultValue="" onChange={e=>{if(!e.target.value||!apply())return;setManual(true);setPlaying(true);previewAdaptiveTrack(e.target.value);setDiagnostics(adaptiveMusicDiagnostics());}}>
    <option value="">Choose track</option>{draft.tracks.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
   <label>Profile<select value={selected.id} onChange={e=>setProfile(e.target.value)}>{draft.profiles.map(p=><option key={p.id}>{p.id}</option>)}</select></label>
   <button onClick={()=>{let id='profile';let i=1;while(draft.profiles.some(p=>p.id===id))id='profile-'+i++;setDraft(c=>({...c,profiles:[...c.profiles,{id,priority:1,tracks:[],selection:'weighted',volume:1}]}));setProfile(id);}}>Add profile</button>
   <label>Playlist volume<input type="range" min={0} max={1} step={.05} value={selected.volume} onChange={e=>patchProfile({volume:+e.target.value})}/></label>
   <label>Priority<input type="number" min={-100} max={100} value={selected.priority} onChange={e=>patchProfile({priority:+e.target.value})}/></label>
   <label>Selection<select value={selected.selection} onChange={e=>patchProfile({selection:e.target.value as typeof selected.selection})}>{['weighted','sequential','shuffle'].map(v=><option key={v}>{v}</option>)}</select></label>
   <details><summary>Weather conditions</summary>{weather.map(w=><label key={w}>{w}<input type="checkbox" checked={selected.weather?.includes(w)??false} onChange={()=>patchProfile({weather:toggle(selected.weather,w)})}/></label>)}</details>
   <details><summary>Time conditions</summary>{periods.map(p=><label key={p}>{p}<input type="checkbox" checked={selected.periods?.includes(p)??false} onChange={()=>patchProfile({periods:toggle(selected.periods,p)})}/></label>)}</details>
   <label>Ambience only<input type="checkbox" checked={!!selected.ambienceOnly} onChange={e=>patchProfile({ambienceOnly:e.target.checked})}/></label>
   {draft.tracks.map(t=><section key={t.id}><label>{t.name}<input type="checkbox" checked={selected.tracks.includes(t.id)} onChange={()=>patchProfile({tracks:toggle(selected.tracks,t.id)})}/></label>
    <small>{t.artist} · {t.license} · {t.duration.toFixed(1)} s</small><label>Weight<input type="number" min={0} max={100} value={t.weight} onChange={e=>setDraft(c=>({...c,tracks:c.tracks.map(x=>x.id===t.id?{...x,weight:+e.target.value}:x)}))}/></label></section>)}
   {(['fadeSeconds','stabilitySeconds','minProfileSeconds','minTrackSeconds','silenceMin','silenceMax','history'] as const).map(k=><label key={k}>{k}<input type="number" min={0} value={draft[k]} onChange={e=>setDraft(c=>({...c,[k]:+e.target.value}))}/></label>)}
   <div className="terrain-actions"><button onClick={apply}>Apply</button><button onClick={exportFile}>Export JSON</button></div>
   <label>Import JSON<input type="file" accept=".json" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{const v:unknown=JSON.parse(await f.text());if(!validateMusicConfig(v))throw Error();setDraft(v);setProfile(v.fallback);setStatus('Imported configuration');}catch{setStatus('Invalid configuration');}e.target.value='';}}/></label>
  </aside>
 </main>;
}
