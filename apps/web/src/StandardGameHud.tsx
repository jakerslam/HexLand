import type {CSSProperties,ReactNode} from 'react';
import {RESOURCE_IDS,RESOURCE_INFO} from '@hexlands/content';
import type {ResourceId} from '@hexlands/world';
import {InterfaceIcon} from './InterfaceIcon';
import {ResourceIcon} from './ResourceIcon';

export function ResourceReadouts({resources,countingDown=[]}:{resources:Record<Exclude<ResourceId,'water'>,number>;countingDown?:readonly ResourceId[]}){
 return <>{RESOURCE_IDS.map((resource,index)=><div className="resource" style={{'--resource-row':index+1} as CSSProperties} data-resource-hud={resource} key={resource} title={RESOURCE_INFO[resource].label}>
  <ResourceIcon resource={resource} size={24}/><b className={countingDown.includes(resource)?'counting-down':''}>{resources[resource]}</b>
 </div>)}</>;
}


/** Expansion holdings use the same number-left, icon-right layout as base resources. */
export function SpecialResourceReadout({id,label,count,icon,row,onClick}:{id:string;label:string;count:number;icon:ReactNode;row:number;onClick?:()=>void}){
 const contents=<>{icon}<b>{count}</b></>;
 const props={className:'resource special-resource',style:{'--resource-row':row} as CSSProperties,'data-resource-hud':id,title:label,'aria-label':label+' · '+count};
 return onClick?<button type="button" {...props} onClick={onClick}>{contents}</button>:<div {...props}>{contents}</div>;
}

export function PlayerStandings({players,activeId,open,onToggle,viewedId}:{players:readonly {id:string;name:string;color:string;points:number;cardCount?:number}[];activeId:string;open:boolean;onToggle:()=>void;viewedId?:string}){
 return <>
  <button className="players-tab" onClick={onToggle} aria-expanded={open}>Players ▾</button>
  <aside className={`players-panel ${open?'open':''}`} aria-label="Player standings">
   {players.map((item,index)=><div className={`player-score ${item.id===activeId?'active':''} ${item.id===viewedId?'viewed':''}`} key={item.id}
    title={`${item.name}: ${item.points} victory points`} aria-label={`Player ${index+1}: ${item.points} victory points${item.cardCount===undefined?'':` and ${item.cardCount} resource cards`}`}>
    <i style={{color:item.color}} aria-hidden="true"/><span className="score-values"><b className="score-victory">★ {item.points}</b>
     {item.id!==activeId&&item.cardCount!==undefined&&<b className="score-cards"><InterfaceIcon kind="inventory" className="score-inventory-icon"/>{item.cardCount}</b>}
    </span>
   </div>)}
  </aside>
 </>;
}
