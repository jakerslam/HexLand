import {useCallback,useEffect,useRef,useState} from 'react';
import type {WorldCameraControls} from '@hexlands/renderer';

/** Presentation-only controls. No game state is stored or changed here. */
export function useAmbientView(){
 const [active,setActive]=useState(false),[orbit,setOrbit]=useState(false),[fullscreen,setFullscreen]=useState(false);
 const camera=useRef<WorldCameraControls|null>(null);
 const bindCamera=useCallback((controls:WorldCameraControls|null)=>{camera.current=controls;},[]);
 const saveView=(key:string)=>{try{const view=camera.current?.capture();if(view){localStorage.setItem('hexland-viewpoint-'+key,JSON.stringify(view));return true;}}catch{}return false;};
 const restoreView=(key:string)=>{try{const saved=localStorage.getItem('hexland-viewpoint-'+key);if(saved)camera.current?.restore(JSON.parse(saved));}catch{}};
 useEffect(()=>{
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){setActive(false);setOrbit(false);}};
  const change=()=>setFullscreen(!!document.fullscreenElement);
  window.addEventListener('keydown',key);document.addEventListener('fullscreenchange',change);
  return()=>{window.removeEventListener('keydown',key);document.removeEventListener('fullscreenchange',change);};
 },[]);
 const exit=()=>{setActive(false);setOrbit(false);if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});};
 const toggleFullscreen=()=>{
  if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});
  else if(document.documentElement.requestFullscreen)void document.documentElement.requestFullscreen().catch(()=>{});
 };
 return {active,orbit,fullscreen,enter:()=>setActive(true),exit,setOrbit,toggleFullscreen,bindCamera,saveView,restoreView};
}
export function AmbientControls({view,reducedMotion=false,worldKey='world',ambience,music,lowPower,onAmbience,onMusic,onLowPower}:{view:ReturnType<typeof useAmbientView>;reducedMotion?:boolean;worldKey?:string;ambience?:boolean;music?:boolean;lowPower?:boolean;onAmbience?:(v:boolean)=>void;onMusic?:(v:boolean)=>void;onLowPower?:(v:boolean)=>void}){
 const [saved,setSaved]=useState(false);
 useEffect(()=>{try{setSaved(!!localStorage.getItem('hexland-viewpoint-'+worldKey));}catch{setSaved(false);}},[worldKey,view.active]);
 if(!view.active)return null;
 return <nav className="ambient-controls" aria-label="Ambient viewing controls">
  <span>Ambient view</span>
  <button onClick={()=>view.setOrbit(!view.orbit)} disabled={reducedMotion} aria-pressed={view.orbit}>{view.orbit?'Stop orbit':'Gentle orbit'}</button>
  <button onClick={view.toggleFullscreen}>{view.fullscreen?'Exit fullscreen':'Fullscreen'}</button>
  <button onClick={()=>{if(view.saveView(worldKey))setSaved(true);}}>Save view</button>
  <button disabled={!saved} onClick={()=>view.restoreView(worldKey)}>Saved view</button>
  {onAmbience&&<button aria-pressed={ambience} onClick={()=>onAmbience(!ambience)}>Ambience {ambience?'on':'off'}</button>}
  {onMusic&&<button aria-pressed={music} onClick={()=>onMusic(!music)}>Music {music?'on':'off'}</button>}
  {onLowPower&&<button aria-pressed={lowPower} onClick={()=>onLowPower(!lowPower)}>Low power {lowPower?'on':'off'}</button>}
  <button onClick={view.exit}>Return to game</button>
 </nav>;
}
