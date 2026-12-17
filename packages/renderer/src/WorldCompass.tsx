import {useState} from 'react';
import {bearingName,normalizeBearing} from '@hexlands/world';

export function WorldCompass({bearing,onReset}:{bearing:number;onReset:()=>void}){
 const [expanded,setExpanded]=useState(false);
 return <div className="world-compass" style={{position:'absolute',left:16,bottom:74,zIndex:3,display:'grid',justifyItems:'center',gap:4,pointerEvents:'auto'}}>
  <button type="button" title="Reset camera to north" aria-label={`Compass, camera bearing ${Math.round(bearing)} degrees. Reset north`} onClick={onReset} style={{width:64,height:64,minHeight:0,padding:0,borderRadius:'50%',background:'#302b24e8',border:'2px solid #b79a67',boxShadow:'0 2px 6px #211b1760'}}>
   <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
    <g transform={`rotate(${-normalizeBearing(bearing)} 32 32)`} style={{transition:'transform .15s linear'}}>
     <path d="M32 12 36 32 32 52 28 32Z" fill="#d3bc89"/><path d="M32 12 36 32 32 30 28 32Z" fill="#edab54"/>
     <path d="M12 32 32 28 52 32 32 36Z" fill="#a5916a"/>
     <g fill="#fff1d4" fontSize="9" fontWeight="bold" textAnchor="middle"><text x="32" y="10" fill="#ffc778">N</text><text x="32" y="60">S</text><text x="7" y="35">W</text><text x="57" y="35">E</text></g>
    </g>
   </svg>
  </button>
  <button type="button" onClick={()=>setExpanded(!expanded)} aria-expanded={expanded} style={{minHeight:20,padding:'1px 6px',fontSize:10,background:'#302b24d9',border:'1px solid #897453'}}>{bearingName(bearing)} {expanded?Math.round(bearing)+'°':'⌃'}</button>
 </div>;
}
