import type {CSSProperties} from 'react';
import {RESOURCE_INFO} from '@hexlands/content';
import {RESOURCE_ICON_ARTWORK,RESOURCE_ICON_VIEWBOX} from '@hexlands/renderer/resource-artwork';
import type {ResourceId} from '@hexlands/world';

/** Static original SVG artwork shared with the board's dock markers. */
export function ResourceIcon({resource,size=22,className}:{resource:ResourceId|'gold';size?:number;className?:string}){
 const style:CSSProperties={width:size,height:size,flex:'none'};
 return <svg className={className??'resource-icon'} style={style} viewBox={RESOURCE_ICON_VIEWBOX} role="img" aria-label={resource==='gold'?'Gold bar':RESOURCE_INFO[resource].label} dangerouslySetInnerHTML={{__html:resource==='gold'?GOLD_ICON_ARTWORK:RESOURCE_ICON_ARTWORK[resource]}}/>;
}

/** Faceted gold ingot with the warm outlines and painted highlights of the resource set. */
export const GOLD_ICON_ARTWORK=`<g stroke="#61451e" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">
<path d="M7 37 16 21 43 13 56 25 58 40 28 52 6 44Z" fill="#c58a21"/>
<path d="M16 21 43 13 56 25 28 36 7 37Z" fill="#f5ce62"/>
<path d="m7 37 21-1v16L6 44Z" fill="#e2ab37"/>
<path d="m28 36 28-11 2 15-30 12Z" fill="#ae741d"/>
<path d="m18 23 24-7 9 8-23 9-16 1Z" fill="#ffe49a" stroke="none"/>
<path d="m12 39 12 1m9 1 18-7" fill="none" stroke="#f9d675" stroke-width="1.2"/>
<path d="m20 26 12-4m-8 7 16-5" fill="none" stroke="#d5a43d" stroke-width="1"/>
<path d="m43 17 7 6" fill="none" stroke="#fff0b5" stroke-width="1.5"/>
</g>`;
