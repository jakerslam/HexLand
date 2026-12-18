import {useEffect,useRef,type ReactNode} from 'react';

export function BuildingUpgradePopup({title,onClose,children,footer}:{title:string;onClose:()=>void;children:ReactNode;footer?:ReactNode}){
 const dialogRef=useRef<HTMLElement>(null);
 const closeRef=useRef(onClose);
 closeRef.current=onClose;
 useEffect(()=>{
  const dialog=dialogRef.current;if(!dialog)return;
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
  return ()=>{document.removeEventListener('keydown',handleKey);if(previous?.isConnected)previous.focus();};
 },[]);
 return <div className="overlay building-upgrade-overlay"  onClick={onClose}>
  <section ref={dialogRef} tabIndex={-1} className="building-upgrade-popup" role="dialog" aria-modal="true" aria-label={title} onClick={event=>event.stopPropagation()}>
   <header className="popup-topbar"><h2>{title}</h2><button onClick={onClose} aria-label="Close upgrade popup">×</button></header>
   <div className="dialog-scroll-body">{children}</div>
   {footer&&<footer className="dialog-footer">{footer}</footer>}
  </section>
 </div>;
}

export function UpgradeComparison({current,next}:{current:ReactNode;next?:ReactNode}){
 return <div className="upgrade-model-flow upgrade-comparison">
  <div className="upgrade-model">{current}</div>
  {next&&<><span className="upgrade-arrow" aria-hidden="true">→</span><div className="upgrade-model upgrade-model-next">{next}</div></>}
 </div>;
}
