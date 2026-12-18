import {forwardRef,type ReactNode} from 'react';

export const GameBuildDrawer=forwardRef<HTMLElement,{
 open:boolean;standalone?:boolean;title:string;label:string;closeLabel:string;onClose:()=>void;className?:string;bodyClassName?:string;children:ReactNode;
}>(function GameBuildDrawer({open,standalone=false,title,label,closeLabel,onClose,className='',bodyClassName='',children},ref){
 return <aside ref={ref} className={standalone?className:`build-drawer ${open?'build-drawer-open':''} ${className}`} aria-label={label} aria-hidden={!open} {...(!open?{inert:''}:{})}>
  {standalone?<header><button onClick={onClose}>Back</button><h2>{title}</h2></header>:
   <header className="popup-topbar build-drawer-header"><b>{title}</b><button onClick={onClose} aria-label={closeLabel}>×</button></header>}
  <div className={standalone?bodyClassName:`build-drawer-items ${bodyClassName}`}>{children}</div>
 </aside>;
});
