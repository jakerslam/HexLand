import type {CSSProperties} from 'react';
import {RESOURCE_INFO} from '@hexlands/content';
import {RESOURCE_ICON_ARTWORK,RESOURCE_ICON_VIEWBOX} from '@hexlands/renderer/resource-artwork';
import type {ResourceId} from '@hexlands/world';

/** Static original SVG artwork shared with the board's dock markers. */
export function ResourceIcon({resource,size=22,className}:{resource:ResourceId|'gold'|'fish';size?:number;className?:string}){
 const style:CSSProperties={width:size,height:size,flex:'none'};
 if(resource==='gold'||resource==='fish'){
  const artwork=resource==='gold'?{file:'gold-bar.svg',label:'Gold bar'}:{file:'fish.svg',label:'Fish'};
  return <img className={className??'resource-icon'} style={style} src={`${import.meta.env.BASE_URL}assets/icons/${artwork.file}`} alt={artwork.label} draggable={false}/>;
 }
 return <svg className={className??'resource-icon'} style={style} viewBox={RESOURCE_ICON_VIEWBOX} role="img" aria-label={RESOURCE_INFO[resource].label} dangerouslySetInnerHTML={{__html:RESOURCE_ICON_ARTWORK[resource]}}/>;
}
