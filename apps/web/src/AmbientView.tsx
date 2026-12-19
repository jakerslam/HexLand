import {useCallback,useEffect,useRef,useState} from 'react';
import type {WorldCameraControls} from '@hexlands/renderer';

/** Presentation-only controls. No game state is stored or changed here. */
export function useAmbientView(){
 const [active,setActive]=useState(false),[orbit,setOrbit]=useState(false),[fullscreen,setFullscreen]=useState(false);
 const [touring,setTouring]=useState(false);
 const [following,setFollowing]=useState('');
 const tourFrame=useRef<number>();
 const camera=useRef<WorldCameraControls|null>(null);
 const bindCamera=useCallback((controls:WorldCameraControls|null)=>{camera.current=controls;},[]);
 const saveView=(key:string)=>{try{const view=camera.current?.capture();if(view){localStorage.setItem('hexland-viewpoint-'+key,JSON.stringify(view));return true;}}catch{}return false;};
 const restoreView=(key:string)=>{try{const saved=localStorage.getItem('hexland-viewpoint-'+key);if(saved)camera.current?.restore(JSON.parse(saved));}catch{}};
 const stopTour=useCallback(()=>{
  if(tourFrame.current!==undefined)cancelAnimationFrame(tourFrame.current);
  tourFrame.current=undefined;setTouring(false);setFollowing('');
 },[]);
 const subjects=useCallback(()=>camera.current?.subjects()??[],[]);
 const follow=(id:string)=>{
  stopTour();setOrbit(false);
  if(!id)return;
  const controls=camera.current;if(!controls)return;
  setFollowing(id);let last:number|undefined;
  const step=(now:number)=>{
   const subject=controls.subjects().find(item=>item.id===id);
   if(!subject){stopTour();return;}
   if(last===undefined)last=now;
   const elapsed=now-last;
   if(elapsed>=40){
    const view=controls.capture(),blend=1-Math.exp(-Math.min(elapsed,200)/240);
    controls.restore({...view,x:view.x+(subject.x-view.x)*blend,y:view.y+(subject.y-view.y)*blend});
    last=now;
   }
   tourFrame.current=requestAnimationFrame(step);
  };
  tourFrame.current=requestAnimationFrame(step);
 };
 const startTour=(locations:readonly {x:number;y:number}[])=>{
  stopTour();setOrbit(false);
  const controls=camera.current;
  if(!controls||!locations.length)return;
  const start=controls.capture();
  const stops=[start,...locations.slice(0,5).map(location=>({...start,...location})) ,start];
  let started:number|undefined,lastUpdate=0;
  const step=(now:number)=>{
   started??=now;
   const progress=Math.min(1,(now-started)/((stops.length-1)*6000));
   if(now-lastUpdate>=50||progress===1){
    const position=progress*(stops.length-1),index=Math.min(stops.length-2,Math.floor(position));
    const from=stops[index]!,to=stops[index+1]!,fraction=position-index;
    const eased=fraction*fraction*(3-2*fraction);
    controls.restore({...start,x:from.x+(to.x-from.x)*eased,y:from.y+(to.y-from.y)*eased});
    lastUpdate=now;
   }
   if(progress<1)tourFrame.current=requestAnimationFrame(step);
   else {tourFrame.current=undefined;setTouring(false);}
  };
  setTouring(true);tourFrame.current=requestAnimationFrame(step);
 };
 useEffect(()=>{
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){stopTour();setActive(false);setOrbit(false);}};
  const change=()=>setFullscreen(!!document.fullscreenElement);
  const manual=(event:Event)=>{if(event.target instanceof HTMLCanvasElement&&tourFrame.current!==undefined)stopTour();};
  window.addEventListener('keydown',key);document.addEventListener('fullscreenchange',change);window.addEventListener('pointerdown',manual,true);window.addEventListener('wheel',manual,{capture:true,passive:true});
  return()=>{window.removeEventListener('keydown',key);document.removeEventListener('fullscreenchange',change);window.removeEventListener('pointerdown',manual,true);window.removeEventListener('wheel',manual,true);if(tourFrame.current!==undefined)cancelAnimationFrame(tourFrame.current);};
 },[stopTour]);
 const exit=()=>{stopTour();setActive(false);setOrbit(false);if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});};
 const toggleFullscreen=()=>{
  if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});
  else if(document.documentElement.requestFullscreen)void document.documentElement.requestFullscreen().catch(()=>{});
 };
 return {active,orbit,fullscreen,touring,following,subjects,follow,startTour,stopTour,enter:()=>setActive(true),exit,setOrbit,toggleFullscreen,bindCamera,saveView,restoreView};
}
export function AmbientControls({view,locations=[],reducedMotion=false,worldKey='world',ambience,music,lowPower,onAmbience,onMusic,onLowPower}:{view:ReturnType<typeof useAmbientView>;locations?:readonly {x:number;y:number}[];reducedMotion?:boolean;worldKey?:string;ambience?:boolean;music?:boolean;lowPower?:boolean;onAmbience?:(v:boolean)=>void;onMusic?:(v:boolean)=>void;onLowPower?:(v:boolean)=>void}){
 const [saved,setSaved]=useState(false);
 const [followOptions,setFollowOptions]=useState<{id:string;label:string}[]>([]);
 const getSubjects=view.subjects;
 useEffect(()=>{
  if(!view.active)return;
  const refresh=()=>{
   const next=getSubjects().map(({id,label})=>({id,label}));
   setFollowOptions(previous=>previous.length===next.length&&previous.every((item,i)=>item.id===next[i]?.id&&item.label===next[i]?.label)?previous:next);
  };
  refresh();const timer=window.setInterval(refresh,1000);
  return()=>window.clearInterval(timer);
 },[view.active,getSubjects]);
 useEffect(()=>{try{setSaved(!!localStorage.getItem('hexland-viewpoint-'+worldKey));}catch{setSaved(false);}},[worldKey,view.active]);
 if(!view.active)return null;
 return <nav className="ambient-controls" aria-label="Ambient viewing controls">
  <span>Ambient view</span>
  <button onClick={()=>{view.stopTour();view.setOrbit(!view.orbit);}} disabled={reducedMotion} aria-pressed={view.orbit}>{view.orbit?'Stop orbit':'Gentle orbit'}</button>
  <button disabled={reducedMotion||!locations.length} onClick={()=>view.touring?view.stopTour():view.startTour(locations)}>{view.touring?'Stop tour':'World tour'}</button>
  {(followOptions.length>0||view.following)&&<select aria-label="Follow a character or vehicle" value={view.following} disabled={reducedMotion} onChange={event=>view.follow(event.target.value)}>
   <option value="">Follow an entity</option>{followOptions.map((subject,index)=><option key={subject.id} value={subject.id}>{subject.label} {index+1}</option>)}
  </select>}
  <button onClick={view.toggleFullscreen}>{view.fullscreen?'Exit fullscreen':'Fullscreen'}</button>
  <button onClick={()=>{if(view.saveView(worldKey))setSaved(true);}}>Save view</button>
  <button disabled={!saved} onClick={()=>view.restoreView(worldKey)}>Saved view</button>
  {onAmbience&&<button aria-pressed={ambience} onClick={()=>onAmbience(!ambience)}>Ambience {ambience?'on':'off'}</button>}
  {onMusic&&<button aria-pressed={music} onClick={()=>onMusic(!music)}>Music {music?'on':'off'}</button>}
  {onLowPower&&<button aria-pressed={lowPower} onClick={()=>onLowPower(!lowPower)}>Low power {lowPower?'on':'off'}</button>}
  <button onClick={view.exit}>Return to game</button>
 </nav>;
}
