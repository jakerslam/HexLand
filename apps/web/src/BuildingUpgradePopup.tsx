import type {ReactNode} from 'react';
import {useDialogAccessibility} from './useDialogAccessibility';

export function BuildingUpgradePopup({title,onClose,children,footer}:{title:string;onClose:()=>void;children:ReactNode;footer?:ReactNode}){
 const dialogRef=useDialogAccessibility(true,onClose);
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
