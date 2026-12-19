import {useState} from 'react';
import {FISH_COSTS,fishSpendSelection,commandRejectionReason,type FishAction,type GameState,type GameCommand} from '@hexlands/engine';
import {RESOURCE_IDS,RESOURCE_INFO} from '@hexlands/content';
import {ResourceIcon} from './ResourceIcon';
import {BuildingUpgradePopup} from './BuildingUpgradePopup';

const names:Record<FishAction,string>={removeRobber:'Remove robber',steal:'Steal a resource',takeResource:'Take a resource',road:'Build a road',development:'Draw a development card'};
export function FishToken({value}:{value:number}){
 return <svg viewBox="0 0 48 38" width="43" height="34" role="img" aria-label={`${value} fish`}>
  <rect x="1" y="1" width="46" height="36" rx="6" fill="#dfc791" stroke="#98774c"/>
  {Array.from({length:value},(_,i)=><g key={i} transform={`translate(${24-(value-1)*8+i*16} 19) scale(${value===3?.72:.9})`} fill="#4799aa" stroke="#326d7c" strokeWidth="1">
   <path d="M-8 0Q-2-8 5 0Q-2 8-8 0L-13 5V-5Z"/><circle cx="2" cy="-1" r="1" fill="#294b56"/>
  </g>)}
 </svg>;
}
export function FishingPanel({game,playerId,groundId,onClose,onCommand}:{game:GameState;playerId:string;groundId?:string|null;onClose:()=>void;onCommand:(c:GameCommand)=>void}){
 const fishing=game.fishing!,hand=fishing.hands[playerId]!,[action,setAction]=useState<FishAction>('takeResource');
 const [indices,setIndices]=useState<number[]>(()=>fishSpendSelection(hand,4)??[]),[resource,setResource]=useState<typeof RESOURCE_IDS[number]>('wood');
 const [target,setTarget]=useState(''),[road,setRoad]=useState('');
 const ground=fishing.grounds.find(g=>g.id===groundId);
 const eligible=ground?game.players.filter(p=>ground.nodeIds.some(id=>game.structures[id]?.ownerId===p.id)):[];
 const opponents=game.players.filter(p=>p.id!==playerId),targets=opponents.filter(p=>RESOURCE_IDS.some(r=>p.resources[r]>0));
 const roads=action==='road'?Object.keys(game.world.connections).filter(connectionId=>!commandRejectionReason({...game,freeRoadsRemaining:1},{type:'buildRoad',playerId,connectionId})):[];
 const command:GameCommand={type:'spendFish',playerId,indices,action,resource,targetPlayerId:target||targets[0]?.id,connectionId:road||roads[0]};
 const reason=commandRejectionReason(game,command),bootTargets=opponents.filter(p=>p.victoryPoints>=game.players.find(p=>p.id===playerId)!.victoryPoints);
 return <BuildingUpgradePopup title="Fishing" onClose={onClose} footer={<button className="primary" disabled={!!reason} onClick={()=>{onCommand(command);onClose();}}>Spend fish</button>}>
  <div className="ck-popup-details">{ground&&<section><p><b>Fishing ground · {ground.number}</b></p><p>When {ground.number} is rolled, adjacent settlements and cities collect fish.</p><p>Eligible players · {eligible.map(p=>p.name).join(', ')||'None yet'}</p></section>}<p><b>Your fish tokens</b> · Select tokens to spend</p>
   <div className="fish-token-list">{hand.map((n,i)=><button key={i} className={indices.includes(i)?'selected':''} aria-pressed={indices.includes(i)} onClick={()=>setIndices(old=>old.includes(i)?old.filter(x=>x!==i):[...old,i])}><FishToken value={n}/></button>)}</div>
   <label>Action <select value={action} onChange={e=>{const a=e.target.value as FishAction;setAction(a);setIndices(fishSpendSelection(hand,FISH_COSTS[a])??[]);}}>{Object.entries(names).map(([id,name])=><option key={id} value={id}>{name} · {FISH_COSTS[id as FishAction]} fish</option>)}</select></label>
   {action==='takeResource'&&<label>Resource <select value={resource} onChange={e=>setResource(e.target.value as typeof resource)}>{RESOURCE_IDS.map(r=><option key={r} value={r} disabled={!game.bank[r]}>{RESOURCE_INFO[r].label}</option>)}</select></label>}
   {action==='steal'&&<label>Player <select value={target||targets[0]?.id||''} onChange={e=>setTarget(e.target.value)}>{targets.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
   {action==='road'&&<label>Road location <select value={road||roads[0]||''} onChange={e=>setRoad(e.target.value)}>{roads.map((id,i)=><option key={id} value={id}>Location {i+1}</option>)}</select></label>}
   {reason&&<p role="status">{reason}</p>}
   {fishing.bootOwnerId===playerId&&<><p>The old boot requires one additional victory point to win.</p>{bootTargets.map(p=><button key={p.id} onClick={()=>{onCommand({type:'passBoot',playerId,toPlayerId:p.id});onClose();}}>Pass boot to {p.name}</button>)}</>}
  </div>
 </BuildingUpgradePopup>;
}
