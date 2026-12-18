import type {ReactNode} from 'react';

export function GameHudHeader({round,turnLabel,inventory,children}:{round:number;turnLabel:string;inventory:ReactNode;children:ReactNode}){
 return <header className="topbar">
  <div className="turn"><b>ROUND {String(round).padStart(2,'0')}</b><span>{turnLabel}</span></div>
  <div className="resources">{inventory}{children}</div>
 </header>;
}
