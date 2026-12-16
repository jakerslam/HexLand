import {useMemo,useRef,useState} from 'react';
import {WorldView,type CinematicKeyframe} from '@hexlands/renderer';
import {createMenuCoast} from './MenuShowcase';
import {ENVIRONMENT_DEFAULTS} from '@hexlands/world';
import './cinematic-studio.css';

type Site='valley'|'harbor'|'woodland';
const DEFAULT_FRAMES:CinematicKeyframe[]=[
 {x:-.5,y:-.5,rotation:18,tilt:50,zoom:1},
 {x:1,y:0,rotation:32,tilt:56,zoom:1.12}
];
const LIMITS:{key:keyof CinematicKeyframe;label:string;min:number;max:number;step:number}[]=[
 {key:'x',label:'Focus X',min:-6,max:6,step:.1},{key:'y',label:'Focus Y',min:-6,max:6,step:.1},
 {key:'rotation',label:'Camera bearing',min:-180,max:180,step:1},
 {key:'tilt',label:'Camera tilt',min:5,max:75,step:1},{key:'zoom',label:'Zoom',min:.5,max:2.5,step:.05}
];
export function CinematicStudio({onBack}:{onBack:()=>void}){
 const [site,setSite]=useState<Site>('valley'),[frames,setFrames]=useState(DEFAULT_FRAMES),[selected,setSelected]=useState(0);
 const [playing,setPlaying]=useState(false),[position,setPosition]=useState(0),[duration,setDuration]=useState(30);
 const [sun,setSun]=useState(135),[wind,setWind]=useState(242),[light,setLight]=useState(1),[error,setError]=useState('');
 const file=useRef<HTMLInputElement>(null),game=useMemo(()=>createMenuCoast(site),[site]);
 const frame=frames[selected]??frames[0]!;
 const patchFrame=(key:keyof CinematicKeyframe,value:number)=>setFrames(current=>current.map((f,i)=>i===selected?{...f,[key]:value}:f));
 const selectFrame=(i:number)=>{setSelected(i);setPlaying(false);setPosition(i/Math.max(1,frames.length-1));};
 const exportPath=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify({site,frames,duration,sun,wind,light},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='hexland-cinematic.json';a.click();URL.revokeObjectURL(url);
 };
 const importPath=async(f?:File)=>{
  if(!f)return;
  try{
   const v=JSON.parse(await f.text());
   if(!['valley','harbor','woodland'].includes(v.site)||!Array.isArray(v.frames)||!v.frames.length||v.frames.length>12||
     !v.frames.every((frame:Record<string,unknown>)=>LIMITS.every(l=>typeof frame[l.key]==='number'&&Number.isFinite(frame[l.key])&&(frame[l.key] as number)>=l.min&&(frame[l.key] as number)<=l.max))||
     !Number.isFinite(v.duration)||v.duration<1||v.duration>180||!Number.isFinite(v.sun)||v.sun<0||v.sun>360||!Number.isFinite(v.wind)||v.wind<0||v.wind>360||!Number.isFinite(v.light)||v.light<.25||v.light>2)throw Error();
   setSite(v.site);setFrames(v.frames);setDuration(v.duration);setSun(v.sun);setWind(v.wind);setLight(v.light);setSelected(0);setPosition(0);setPlaying(false);setError('');
  }catch{setError('Invalid cinematic preset.');}
 };
 return <main className="cinematic-studio">
  <header><button onClick={onBack}>‹ Art Studio</button><strong>Cinematic Studio</strong><span>Production coastal scene</span></header>
  <section className="cinematic-stage"><WorldView state={game} mode="inspect" onPick={()=>{}} showCompass={false} showPortIndicators={false} showPlacementOptions={false}
   forestOptions={{cameraTilt:50,cameraRotation:18,showBoundaries:false,showProductivity:false}}
   cinematicCamera cinematicPath={{keyframes:frames,duration,playing,position}} onCinematicPosition={setPosition}
   environmentOptions={{...ENVIRONMENT_DEFAULTS,solarStart:sun,prevailingWind:wind,windOrigin:wind,sunPower:light,dynamicSun:false}} oceanOptions={{quality:'medium'}}/></section>
  <aside>
   <h2>Scene</h2><label>Settlement placement<select value={site} onChange={e=>setSite(e.target.value as Site)}><option value="valley">Agricultural valley</option><option value="harbor">Harbor</option><option value="woodland">Woodland</option></select></label>
   <h2>Camera sequence</h2><div className="cinematic-actions"><button onClick={()=>setPlaying(!playing)}>{playing?'Pause':'Play'}</button><button disabled={frames.length>=12} onClick={()=>{setFrames(current=>[...current,{...frame}]);setSelected(frames.length);setPlaying(false);setPosition(1);}}>Add keyframe</button></div>
   <label>Preview position<input type="range" min="0" max="1" step=".001" value={position} onChange={e=>{setPlaying(false);setPosition(+e.target.value);}}/></label>
   <label>Duration · {duration}s<input type="range" min="1" max="180" value={duration} onChange={e=>setDuration(+e.target.value)}/></label>
   <div className="cinematic-actions">{frames.map((_,i)=><button className={i===selected?'selected':''} key={i} onClick={()=>selectFrame(i)}>{i+1}</button>)}</div>
   {LIMITS.map(l=><label key={l.key}>{l.label} · {frame[l.key].toFixed(2)}<input type="range" min={l.min} max={l.max} step={l.step} value={frame[l.key]} onChange={e=>{setPlaying(false);setPosition(selected/Math.max(1,frames.length-1));patchFrame(l.key,+e.target.value);}}/></label>)}
   <button disabled={frames.length<=1} onClick={()=>{setFrames(current=>current.filter((_,i)=>i!==selected));setSelected(Math.max(0,selected-1));setPosition(Math.max(0,selected-1)/Math.max(1,frames.length-2));setPlaying(false);}}>Remove keyframe</button>
   <h2>Environment</h2>
   {([['Sun bearing',sun,0,360,1,setSun],['Wind bearing',wind,0,360,1,setWind],['Sun intensity',light,.25,2,.05,setLight]] as const).map(([label,value,min,max,step,set])=><label key={label}>{label} · {value}<input type="range" min={min} max={max} step={step} value={value} onChange={e=>set(+e.target.value)}/></label>)}
   <div className="cinematic-actions"><button onClick={exportPath}>Export</button><button onClick={()=>file.current?.click()}>Import</button><input hidden ref={file} type="file" accept=".json" onChange={e=>void importPath(e.target.files?.[0])}/></div>{error&&<p role="alert">{error}</p>}
  </aside>
 </main>;
}
