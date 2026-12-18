import {useLayoutEffect,useRef,useSyncExternalStore,type ReactNode} from 'react';

function needsLandscape(){
 if(typeof window==='undefined')return false;
 const touchDevice=window.matchMedia('(any-pointer: coarse)').matches||navigator.maxTouchPoints>0;
 // Responsive emulators often retain the desktop pointer and screen dimensions.
 const narrowViewport=window.innerWidth<=900;
 const mobileScreen=Math.min(window.screen.width,window.screen.height)<=1024;
 const portrait=window.innerHeight>window.innerWidth;
 return portrait&&(narrowViewport||(touchDevice&&mobileScreen));
}

function subscribe(listener:()=>void){
 const orientation=window.matchMedia('(orientation: portrait)');
 orientation.addEventListener('change',listener);
 window.addEventListener('resize',listener);
 window.addEventListener('orientationchange',listener);
 return()=>{orientation.removeEventListener('change',listener);window.removeEventListener('resize',listener);window.removeEventListener('orientationchange',listener);};
}

/** Keep the game mounted while preventing portrait interaction on touch devices. */
export function MobileLandscapeGate({children}:{children:ReactNode}){
 const blocked=useSyncExternalStore(subscribe,needsLandscape,()=>false);
 const content=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{if(content.current)content.current.inert=blocked;},[blocked]);
 return <>
  <div ref={content} style={{display:'contents'}}>{children}</div>
  {blocked&&<div className="landscape-gate" role="alert" aria-live="polite">
   <div className="landscape-gate-card">
    <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
     <rect x="21" y="13" width="22" height="38" rx="4" transform="rotate(-32 32 32)"/>
     <path d="M8 28a25 25 0 0 1 39-17m-1-7 2 8-8 1M56 36a25 25 0 0 1-39 17m1 7-2-8 8-1"/>
    </svg>
    <h1>Rotate your device</h1>
    <p>HexLand is played in landscape mode.</p>
   </div>
  </div>}
 </>;
}
