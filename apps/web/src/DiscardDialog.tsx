import {useMemo,useState} from 'react';
import type {GameCommand,Player,TradeBundle} from '@hexlands/engine';
import {RESOURCE_IDS,RESOURCE_INFO} from '@hexlands/content';
import type {ResourceId} from '@hexlands/world';
import {ResourceIcon} from './ResourceIcon';

export function DiscardDialog({player,required,onCommand}:{player:Player;required:number;onCommand:(command:GameCommand)=>void}){
 const[counts,setCounts]=useState<TradeBundle>({});
 const selected=useMemo(()=>Object.values(counts).reduce((sum,value)=>sum+(value??0),0),[counts]);
 const change=(resource:ResourceId,delta:number)=>setCounts(current=>{const next=Math.max(0,Math.min(player.resources[resource],(current[resource]??0)+delta,required));return{...current,[resource]:next||undefined};});
 return <div className="overlay discard-overlay"><section className="discard-dialog" role="dialog" aria-modal="true" aria-labelledby="discard-title"><header className="popup-topbar"><span id="discard-title">Discard resources</span></header><div className="dialog-scroll-body"><p>You have more than seven cards. Discard half of your hand before the robber moves.</p><div className="discard-list">{RESOURCE_IDS.map(resource=><div key={resource}><span><ResourceIcon resource={resource} size={21}/><b>{RESOURCE_INFO[resource].label}</b></span><span className="discard-controls"><button aria-label={`Discard one fewer ${RESOURCE_INFO[resource].label}`} disabled={!counts[resource]} onClick={()=>change(resource,-1)}>−</button><b>{counts[resource]??0}<small> / {player.resources[resource]}</small></b><button aria-label={`Discard one more ${RESOURCE_INFO[resource].label}`} disabled={selected>=required||(counts[resource]??0)>=player.resources[resource]} onClick={()=>change(resource,1)}>+</button></span></div>)}</div></div><footer className="dialog-footer"><span>{selected} of {required} selected</span><button className="primary" disabled={selected!==required} onClick={()=>onCommand({type:'discardResources',playerId:player.id,resources:counts})}>Discard cards</button></footer></section></div>;
}
