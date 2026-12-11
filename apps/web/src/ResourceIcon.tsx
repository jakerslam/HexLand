import type {CSSProperties} from 'react';
import {RESOURCE_INFO} from '@hexlands/content';
import type {ResourceId} from '@hexlands/world';

/** One original SVG resource mark used anywhere a resource is shown. */
export function ResourceIcon({resource,size=22,className}:{resource:ResourceId;size?:number;className?:string}){
 const color=RESOURCE_INFO[resource].color,style:CSSProperties={color,width:size,height:size,flex:'none'};
 const common={fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round' as const,strokeLinejoin:'round' as const};
 return <svg className={className??'resource-icon'} style={style} viewBox="0 0 24 24" role="img" aria-label={RESOURCE_INFO[resource].label}>
  {resource==='wood'&&<g {...common}><path d="M12 20V9"/><path d="M8.5 20h7"/><path fill="currentColor" stroke="none" d="M12 2 6.6 9h3.1L5.8 14h12.4l-3.9-5h3.1z"/><path d="M12 2v4"/></g>}
  {resource==='brick'&&<g {...common}><path d="M3 5.5 12 3l9 2.5v13L12 21l-9-2.5z"/><path d="M3 10h18M3 15h18M8 6v4m8-4v4m-4 0v5m-4 0v4m8-4v4"/></g>}
  {resource==='ore'&&<g {...common}><path fill="currentColor" stroke="none" d="m3 18 4-9 4 4 4-10 6 15z"/><path d="m7 9 3 9m5-15 1 15m-8 0h10" stroke="#fff3d8" strokeWidth="1.2"/></g>}
  {resource==='wheat'&&<g {...common}><path d="M12 22V4m0 4c-3.2 0-5-2.2-5-4 3.2 0 5 1.6 5 4Zm0 4c3.2 0 5-2.2 5-4-3.2 0-5 1.6-5 4Zm0 4c-3.2 0-5-2.2-5-4 3.2 0 5 1.6 5 4Zm0 4c3.2 0 5-2.2 5-4-3.2 0-5 1.6-5 4Z"/></g>}
  {resource==='wool'&&<g {...common}><path fill="currentColor" stroke="none" d="M7.2 8.2a3.3 3.3 0 0 1 6-1.7 3.5 3.5 0 0 1 5.6 3 3.3 3.3 0 0 1 .1 6.3 3.7 3.7 0 0 1-6.3 2.5 3.2 3.2 0 0 1-5.5-2.6 3.5 3.5 0 0 1 .1-7.5Z"/><path d="M9 14.5h8m-6 0v3m4-3v3M8 12h.1m4-2h.1m4 2h.1" stroke="#fff3d8" strokeWidth="1.3"/></g>}
  {resource==='water'&&<path fill="currentColor" stroke="none" d="M12 2.5S5.5 10 5.5 14.7a6.5 6.5 0 1 0 13 0C18.5 10 12 2.5 12 2.5Zm0 16.2a4 4 0 0 1-4-4c0-1 .5-2.2 1.2-3.5-.2 2.7 1 4.1 3.3 4.7 1.1.3 1.7 1.1 1.7 2a3.8 3.8 0 0 1-2.2.8Z"/>}
 </svg>;
}
