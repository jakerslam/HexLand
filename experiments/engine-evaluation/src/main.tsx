import React,{useEffect,useRef,useState,useCallback} from 'react';
import {createRoot} from 'react-dom/client';
import {startPortable} from './portableRenderer';

type Backend='production'|'webgl'|'webgpu';
type Camera='world'|'settlement'|'ground';
function App(){
 const [backend,setBackend]=useState<Backend>(()=>{const b=new URLSearchParams(location.search).get('backend');return b==='webgl'||b==='webgpu'?b:'production';}),[radius,setRadius]=useState(3);
 const [camera,setCamera]=useState<Camera>('world'),[light,setLight]=useState('midday'),[weather,setWeather]=useState('clear');
 const [stats,setStats]=useState<Record<string,unknown>>({}),[error,setError]=useState(''),[Production,setProduction]=useState<React.ComponentType<any>|null>(null);
 const host=useRef<HTMLDivElement>(null),controller=useRef<Awaited<ReturnType<typeof startPortable>>|null>(null);
 const report=useCallback((s:Record<string,unknown>)=>setStats(s),[]);
 const productionStats=useCallback((s:any)=>setStats({backend:'Production WebGL',initMs:s.initializationMs,p50:null,p95:s.frameP95Ms,p99:s.frameP99Ms,calls:s.drawCalls,triangles:s.triangles,geometries:s.geometries,textures:s.textures}),[]);
 useEffect(()=>{
  let cancelled=false,local:Awaited<ReturnType<typeof startPortable>>|undefined;
  setError('');setStats({});
  if(backend==='production'){
   import('./production').then(m=>{if(!cancelled)setProduction(()=>m.Production);}).catch(e=>setError(String(e)));
  }else if(host.current){
   const container=host.current;
   startPortable(container,radius,backend,report).then(c=>{
    if(cancelled){c.dispose();return;}local=c;controller.current=c;
    c.setCamera(camera);c.setLight(light,weather);
   }).catch(e=>{if(!cancelled)setError(String(e));});
  }
  return()=>{cancelled=true;local?.dispose();controller.current=null;};
 },[backend,radius,report]);
 useEffect(()=>{controller.current?.setCamera(camera);},[camera]);
 useEffect(()=>{controller.current?.setLight(light,weather);},[light,weather]);
 const save=()=>{
  const blob=new Blob([JSON.stringify({date:new Date().toISOString(),backend,radius,camera,light,weather,viewport:[innerWidth,innerHeight],userAgent:navigator.userAgent,stats},null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='hexland-engine-benchmark.json';a.click();URL.revokeObjectURL(a.href);
 };
 return <>
  <header><strong>HexLand · Engine lab</strong>
   <label>Renderer <select value={backend} onChange={e=>setBackend(e.target.value as Backend)}><option value="production">Production Three.js</option><option value="webgl">Portable WebGL</option><option value="webgpu">Portable WebGPU</option></select></label>
   <label>Board <select value={radius} onChange={e=>setRadius(+e.target.value)}>{[2,3,4,8].map((r,i)=><option key={r} value={r}>{[19,37,61,217][i]} hexes</option>)}</select></label>
   <label>View <select value={camera} disabled={backend==='production'} onChange={e=>setCamera(e.target.value as Camera)}>{['world','settlement','ground'].map(v=><option key={v}>{v}</option>)}</select></label>
   <label>Light <select value={light} onChange={e=>setLight(e.target.value)}>{['midday','golden','night'].map(v=><option key={v}>{v}</option>)}</select></label>
   <label>Weather <select value={weather} onChange={e=>setWeather(e.target.value)}>{['clear','rainfall','rainstorm'].map(v=><option key={v}>{v}</option>)}</select></label>
   <button onClick={save}>Export metrics</button>
  </header>
  <main id="stage">
   {backend==='production'?(Production&&<Production radius={radius} light={light} weather={weather} onStats={productionStats}/>):<div ref={host} style={{position:'absolute',inset:0}}/>}
   {error&&<aside id="error">{error}</aside>}
  </main>
  <footer>{Object.entries(stats).map(([k,v])=><span key={k} style={{marginRight:16}}>{k}: {typeof v==='number'?v.toFixed(1):String(v??'n/a')}</span>)}</footer>
 </>;
}
createRoot(document.getElementById('app')!).render(<App/>);
