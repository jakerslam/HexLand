import type {ReactNode} from 'react';
import {RESOURCE_IDS,RESOURCE_INFO} from '@hexlands/content';
import type {ResourceId} from '@hexlands/world';
import {ResourceIcon} from './ResourceIcon';

type Resources=Partial<Record<ResourceId,number>>;

/** Shared build drawer card. Costs are presentation only, and commands remain engine validated. */
export function ConstructionTool({art,label,cost,inventory,free=false,selected=false,disabled=false,availableCount,detail,costDisplay,unavailable=false,description,
 onClick,onFocus,onBlur,onMouseEnter,onMouseLeave,ariaLabel}:{
 art:ReactNode;label:string;cost:Resources;inventory:Resources;free?:boolean;selected?:boolean;disabled?:boolean;
 availableCount?:number;detail?:ReactNode;costDisplay?:ReactNode;unavailable?:boolean;onClick:()=>void;onFocus?:()=>void;onBlur?:()=>void;onMouseEnter?:()=>void;onMouseLeave?:()=>void;ariaLabel?:string;description?:string;
}){
 const requirements=RESOURCE_IDS.filter(resource=>(cost[resource]??0)>0);
 const affordable=free||requirements.every(resource=>(inventory[resource]??0)>=(cost[resource]??0));
 const available=!unavailable&&affordable&&(availableCount===undefined||availableCount>0);
 const countLabel=availableCount? ` × ${availableCount}`:'';
 const costLabel=requirements.map(resource=>`${cost[resource]} ${RESOURCE_INFO[resource].label}`).join(', ');
 return <button className={`build-tool ${available?'affordable':'unaffordable'} ${free?'setup-costs':''} ${selected?'selected':''}`}
  aria-pressed={selected} disabled={disabled} aria-description={description} title={description} aria-label={ariaLabel??`Build ${label} · ${free?'free setup':`costs ${costLabel}`}`}
  onClick={onClick} onFocus={onFocus} onBlur={onBlur} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
  {art}<span className="build-tool-info">
   <span className="build-tool-costs" aria-hidden="true">{costDisplay??requirements.map((resource,index)=><span key={resource}
    style={{gridColumn:index%2===0?2:1,gridRow:index<2?2:1}}
    className={`build-tool-cost ${free?'waived':(inventory[resource]??0)>=(cost[resource]??0)?'ready':'missing'}`}>
    <b>{cost[resource]}</b><ResourceIcon resource={resource} size={18}/>
   </span>)}</span>
   <span className={`build-tool-label ${requirements.length>2?'build-tool-label-with-top-costs':''}`}>{label}{countLabel}</span>
   {detail&&<small className="build-tool-detail">{detail}</small>}
  </span>
 </button>;
}
