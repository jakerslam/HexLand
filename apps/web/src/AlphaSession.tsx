import {useEffect} from 'react';
import {INVITE_AUTH} from './buildInfo';

/** Refresh the short-lived asset grant outside the renderer lifecycle. */
export function AlphaSession(){
 useEffect(()=>{
  if(!INVITE_AUTH)return;
  let pending=false,disposed=false;
  const refresh=async()=>{
   if(pending||document.visibilityState==='hidden')return;
   pending=true;
   try{
    const response=await fetch('/auth/refresh',{method:'POST',credentials:'same-origin',cache:'no-store'});
    if(!disposed&&response.status===401)window.location.replace('/auth');
   }catch{/* Keep the local game available while offline. */}
   finally{pending=false;}
  };
  void refresh();
  const timer=window.setInterval(()=>void refresh(),60000);
  const onVisible=()=>{if(document.visibilityState==='visible')void refresh();};
  document.addEventListener('visibilitychange',onVisible);
  return()=>{disposed=true;window.clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);};
 },[]);
 return null;
}
