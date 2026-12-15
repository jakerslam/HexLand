import type {CSSProperties} from 'react';
import {RESOURCE_INFO} from '@hexlands/content';
import type {ResourceId} from '@hexlands/world';

/** One original SVG resource mark used anywhere a resource is shown. */
export function ResourceIcon({resource,size=22,className}:{resource:ResourceId;size?:number;className?:string}){
 const color=RESOURCE_INFO[resource].color,style:CSSProperties={color,width:size,height:size,flex:'none'};
 const common={fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round' as const,strokeLinejoin:'round' as const};
 return <svg className={className??'resource-icon'} style={style} viewBox="0 0 24 24" role="img" aria-label={RESOURCE_INFO[resource].label}>
  {resource==='wood'&&<g {...common}><path d="M12 20V9"/><path d="M8.5 20h7"/><path fill="currentColor" stroke="none" d="M12 2 6.6 9h3.1L5.8 14h12.4l-3.9-5h3.1z"/><path d="M12 2v4"/></g>}
  {resource==='brick'&&<g {...common}><path fill="currentColor" stroke="none" d="m3 8 9-5 9 5-9 5-9-5Zm0 0 9 5v9l-9-5zm9 5 9-5v9l-9 5z"/><path d="m3 8 9 5 9-5M12 13v9M3 8v9l9 5 9-5V8" stroke="#fff0d8" strokeWidth="1.25"/><path d="m7.5 10.5 9-5m-9 13v-4.2m9 4.2v-4.2" stroke="#5a392c" strokeOpacity=".7" strokeWidth="1.1"/></g>}
  {resource==='ore'&&<g {...common}><path fill="currentColor" stroke="none" d="m3 18 4-9 4 4 4-10 6 15z"/><path d="m7 9 3 9m5-15 1 15m-8 0h10" stroke="#fff3d8" strokeWidth="1.2"/></g>}
  {resource==='wheat'&&<g {...common}><path d="M12 22V4m0 4c-3.2 0-5-2.2-5-4 3.2 0 5 1.6 5 4Zm0 4c3.2 0 5-2.2 5-4-3.2 0-5 1.6-5 4Zm0 4c-3.2 0-5-2.2-5-4 3.2 0 5 1.6 5 4Zm0 4c3.2 0 5-2.2 5-4-3.2 0-5 1.6-5 4Z"/></g>}
  {resource==='wool'&&<g {...common}><path fill="#fffaf0" d="M3.2 9a3.6 3.6 0 0 1 5.8-2.8 3.8 3.8 0 0 1 6.3-.5 3.4 3.4 0 0 1 4.2 4.6 3.5 3.5 0 0 1-.7 6.4 3.8 3.8 0 0 1-6.1 1.9 3.4 3.4 0 0 1-5.9-1.1 3.5 3.5 0 0 1-3.6-5.4A3.5 3.5 0 0 1 3.2 9Z"/><path fill="#242629" stroke="none" d="M16.2 9.4c2-1.1 4.6-.3 5.3 1.5l-1.1 1.3.6 2.4-1.3 1.1-2.5-.5-1.9-1.4zM16.2 10l-1.6-1.8.1-1.3 2.1 1.2z"/><circle cx="19.4" cy="11.6" r=".55" fill="#fff" stroke="none"/><path d="M7.2 17.2v3m4-2.4v2.4m4.2-2.8v2.8" stroke="#4e4035" strokeWidth="1.55"/></g>}
  {resource==='water'&&<path fill="currentColor" stroke="none" d="M12 2.5S5.5 10 5.5 14.7a6.5 6.5 0 1 0 13 0C18.5 10 12 2.5 12 2.5Zm0 16.2a4 4 0 0 1-4-4c0-1 .5-2.2 1.2-3.5-.2 2.7 1 4.1 3.3 4.7 1.1.3 1.7 1.1 1.7 2a3.8 3.8 0 0 1-2.2.8Z"/>}
 </svg>;
}
