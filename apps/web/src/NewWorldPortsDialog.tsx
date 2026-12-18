import {useState} from 'react';
import {legalActions,type GameCommand,type GameState} from '@hexlands/engine';
import {RESOURCE_INFO} from '@hexlands/content';
import {StyledDropdown} from './StyledDropdown';

const colors:Record<string,string>={forest:'#64875b',farmland:'#d2aa58',pasture:'#9ebc73',clay:'#b77b56',mountain:'#8995a0',lake:'#73a9be'};

export function NewWorldPortsDialog({game,onCommand}:{game:GameState;onCommand:(command:GameCommand)=>void}){
 const [selection,setSelection]=useState('');
 const choices=legalActions(game).filter(c=>c.type==='placeNewWorldPort');
 const selected=choices.find(c=>c.connectionId===selection)??choices[0];
 const token=game.expansion?.portSetup?.remaining[0];
 if(!token||!selected)return null;
 const tiles=Object.values(game.world.tiles);
 const point=(q:number,r:number)=>({x:1.5*q,y:-Math.sqrt(3)*(r+q/2)});
 const centers=tiles.map(t=>point(t.q,t.r));
 const left=Math.min(...centers.map(p=>p.x))-1.1,top=Math.min(...centers.map(p=>p.y))-1.1;
 const width=Math.max(...centers.map(p=>p.x))-left+1.1,height=Math.max(...centers.map(p=>p.y))-top+1.1;
 const line=(id:string)=>{
  const edge=game.world.connections[id]!,a=game.world.nodes[edge.fromNodeId]!,b=game.world.nodes[edge.toNodeId]!;
  return {x1:a.x,y1:-a.y,x2:b.x,y2:-b.y};
 };
 const name=token.resourceId?RESOURCE_INFO[token.resourceId].label+' 2:1':'General 3:1';
 return <div className="overlay"><section className="building-upgrade-popup cloth-robber-popup" role="dialog" aria-modal="true" aria-label="Place a port">
  <header className="popup-topbar"><h2>Place a port</h2></header>
  <div className="dialog-scroll-body ck-popup-details">
   <p>{game.players[game.activePlayerIndex]?.name} · Place the {name} port on a highlighted coast. Ports cannot share a corner.</p>
   <svg className="wagon-vote-map cloth-robber-map" viewBox={`${left} ${top} ${width} ${height}`} aria-label="Coastal port locations">
    {tiles.map(t=>{const p=point(t.q,t.r);const points=Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return `${p.x+Math.cos(a)},${p.y+Math.sin(a)}`;}).join(' ');
     return <g key={t.id}><polygon points={points} fill={colors[t.terrainId]??'#b4aa88'} stroke="#526b70" strokeWidth=".035"/>
      {t.numberToken!==undefined&&<text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize=".48" fontWeight="bold" fill="#382f25">{t.numberToken}</text>}</g>;})}
    {game.ports.map(port=><line key={port.id} {...line(port.connectionId)} stroke="#eee0be" strokeWidth=".19" strokeLinecap="round"/>)}
    {choices.map((c,i)=><g key={c.connectionId} role="button" tabIndex={0} aria-label={'Coastal edge '+(i+1)}
     onClick={()=>setSelection(c.connectionId)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelection(c.connectionId);}}}>
     <line {...line(c.connectionId)} stroke="transparent" strokeWidth=".38"/>
     <line {...line(c.connectionId)} stroke={selected.connectionId===c.connectionId?'#e34d22':'#fff0a1'} strokeWidth={selected.connectionId===c.connectionId?".23":".13"} strokeLinecap="round" pointerEvents="none"/>
    </g>)}
   </svg>
   <StyledDropdown label="Coastal edge" value={selected.connectionId} onChange={setSelection}
    options={choices.map((c,i)=>({value:c.connectionId,label:'Coastal edge '+(i+1)}))}/>
  </div>
  <footer className="dialog-footer"><button className="primary" onClick={()=>onCommand(selected)}>Place {name} port</button></footer>
 </section></div>;
}
