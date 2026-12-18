import {useEffect,useRef} from 'react';

/** Keep keyboard focus in the topmost modal and restore it when the modal closes. */
export function useDialogAccessibility(enabled:boolean,onClose:()=>void){
 const dialogRef=useRef<HTMLElement>(null),closeRef=useRef(onClose);
 closeRef.current=onClose;
 useEffect(()=>{
  const dialog=dialogRef.current;if(!enabled||!dialog)return;
  const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
  const focusable=()=>Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
   .filter(element=>element.getClientRects().length>0);
  (focusable()[0]??dialog).focus();
  const handleKey=(event:KeyboardEvent)=>{
   const dialogs=document.querySelectorAll('[role="dialog"][aria-modal="true"]');
   if(dialogs[dialogs.length-1]!==dialog)return;
   if(event.key==='Escape'){event.preventDefault();closeRef.current();return;}
   if(event.key!=='Tab')return;
   const items=focusable(),first=items[0],last=items[items.length-1];
   if(!first||!last){event.preventDefault();dialog.focus();return;}
   if(event.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){event.preventDefault();first.focus();}
  };
  document.addEventListener('keydown',handleKey);
  return()=>{document.removeEventListener('keydown',handleKey);if(previous?.isConnected)previous.focus();};
 },[enabled]);
 return dialogRef;
}
