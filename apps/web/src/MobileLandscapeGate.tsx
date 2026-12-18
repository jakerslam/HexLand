import {useLayoutEffect,useState,type ReactNode} from 'react';

const LANDSCAPE_WIDTH=800;
const LANDSCAPE_HEIGHT=460;

function needsLandscapeViewport(){
 if(typeof window==='undefined')return false;
 // The inner document already has its own landscape viewport.
 if(window.frameElement?.id==='hexland-landscape-viewport')return false;
 const touch=window.matchMedia('(any-pointer: coarse)').matches||navigator.maxTouchPoints>0;
 const phoneScreen=Math.min(window.screen.width,window.screen.height)<=1024;
 return (touch&&phoneScreen)||window.innerWidth<=700;
}

/**
 * Give phones a real landscape CSS viewport while keeping the device upright.
 * An independent same-origin viewport lets the browser map touch coordinates
 * to the canvas and apply landscape media queries consistently.
 */
export function MobileLandscapeGate({children}:{children:ReactNode}){
 const [useViewport]=useState(needsLandscapeViewport);
 const [size,setSize]=useState(()=>({width:window.innerWidth,height:window.innerHeight}));
 useLayoutEffect(()=>{
  if(!useViewport)return;
  const update=()=>setSize({width:window.innerWidth,height:window.innerHeight});
  update();
  window.addEventListener('resize',update);
  window.addEventListener('orientationchange',update);
  window.visualViewport?.addEventListener('resize',update);
  return()=>{
   window.removeEventListener('resize',update);
   window.removeEventListener('orientationchange',update);
   window.visualViewport?.removeEventListener('resize',update);
  };
 },[useViewport]);
 if(!useViewport)return <>{children}</>;
 const portrait=size.height>size.width;
 const scale=Math.min(size.width/LANDSCAPE_WIDTH,size.height/LANDSCAPE_HEIGHT);
 return <div className={portrait?'mobile-viewport mobile-viewport--portrait':'mobile-viewport'}>
  <iframe
   id="hexland-landscape-viewport"
   title="HexLand landscape game"
   src={window.location.href}
   allow="fullscreen; autoplay"
   style={portrait?{
    width:LANDSCAPE_WIDTH,height:LANDSCAPE_HEIGHT,
    transform:`translate(-50%, -50%) scale(${scale})`
   }:undefined}
  />
 </div>;
}
