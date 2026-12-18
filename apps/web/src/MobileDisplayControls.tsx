import {useEffect,useRef,useState} from 'react';

function mobileWindow():Window{
 try{return window.top?.location.origin===window.location.origin?window.top:window;}catch{return window;}
}

export function MobileDisplayControls(){
 const [mobile]=useState(()=>navigator.maxTouchPoints>0&&Math.min(screen.width,screen.height)<=1024);
 const [fullscreen,setFullscreen]=useState(()=>!!mobileWindow().document.fullscreenElement);
 const [notice,setNotice]=useState('');
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  if(!mobile)return;
  const doc=mobileWindow().document;
  const update=()=>setFullscreen(!!doc.fullscreenElement);
  doc.addEventListener('fullscreenchange',update);
  return()=>doc.removeEventListener('fullscreenchange',update);
 },[mobile]);
 if(!mobile)return null;
 const host=mobileWindow(),doc=host.document;
 const canFullscreen=doc.fullscreenEnabled&&typeof doc.documentElement.requestFullscreen==='function';
 const toggle=async()=>{
  setNotice('');
  try{
   if(doc.fullscreenElement){
    (host.screen.orientation as ScreenOrientation&{unlock?:()=>void}).unlock?.();
    await doc.exitFullscreen();
   }else{
    await doc.documentElement.requestFullscreen();
    const orientation=host.screen.orientation as ScreenOrientation&{lock?:(value:string)=>Promise<void>};
    try{await orientation?.lock?.('landscape');}catch{/* The game remains usable in the current orientation. */}
   }
  }catch{setNotice('Fullscreen is unavailable in this browser.');}
 };
 return <span className="mobile-display-controls">
  {canFullscreen&&<button className="menu-feedback-link" type="button" onClick={()=>void toggle()}>{fullscreen?'Exit fullscreen':'Fullscreen'}</button>}
  <button className="menu-feedback-link" type="button" onClick={()=>dialog.current?.showModal()}>Install app</button>
  {notice&&<small role="status">{notice}</small>}
  <dialog ref={dialog} className="mobile-install-dialog">
   <h2>Install HexLand</h2>
   <p>On iPhone or iPad, open the browser’s Share menu and choose Add to Home Screen. On Android, open the browser menu and choose Install app or Add to Home screen.</p>
   <p>Launch HexLand from your home screen for a more immersive landscape view.</p>
   <button type="button" onClick={()=>dialog.current?.close()}>Close</button>
  </dialog>
 </span>;
}
