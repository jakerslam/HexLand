import {useMemo,useState} from 'react';
import {attackCardChoices,attackMoveOptions,commandRejectionReason,type GameCommand,type GameState} from '@hexlands/engine';
import {RESOURCE_IDS,RESOURCE_INFO} from '@hexlands/content';
import {BuildingUpgradePopup} from './BuildingUpgradePopup';

export function BarbarianAttackPanel({game,onCommand,onClose}:{game:GameState;onCommand:(c:GameCommand)=>void;onClose:()=>void}){
 const a=game.barbarianAttack!,p=game.players[game.activePlayerIndex]!,playerId=p.id;
 const [selected,setSelected]=useState(0),[resource,setResource]=useState<typeof RESOURCE_IDS[number]>('wood'),[buy,setBuy]=useState(true);
 const cardChoices=useMemo(()=>game.turnStep==='attackCard'?attackCardChoices(game.world,a,playerId):[],[game.world,a,playerId,game.turnStep]);
 const moves=useMemo(()=>game.turnStep==='attackMove'?attackMoveOptions(game.world,a,playerId,p.resources.wheat):[],[game.world,a,playerId,p.resources.wheat,game.turnStep]);
 const stealing=game.turnStep==='attackSteal',moving=game.turnStep==='attackMove',card=game.turnStep==='attackCard';
 const finish:GameCommand={type:'finishAttack',playerId},gold:GameCommand={type:'attackGold',playerId,resource,buy};
 const reason=commandRejectionReason(game,gold);
 const tileName=(id:string)=>'Coast '+(game.world.tiles[id]?.numberToken??id);
 return <BuildingUpgradePopup title={card?'Resolve development card':moving?'Move your knights':stealing?'Choose an opponent':'Gold exchange'} onClose={card||moving||stealing?()=>{}:onClose}
  footer={moving?<button className="primary" disabled={!!commandRejectionReason(game,finish)} onClick={()=>onCommand(finish)}>Resolve encounters</button>:!card&&!stealing?<button className="primary" disabled={!!reason} onClick={()=>onCommand(gold)}>Exchange</button>:undefined}>
  <div className="ck-popup-details">
   {card&&<><p><b>{a.pendingCard}</b> · Choose its effect.</p><select value={selected} onChange={e=>setSelected(Number(e.target.value))}>{cardChoices.map((c,i)=><option key={i} value={i}>{c.tileId?tileName(c.tileId):c.edgeId?'Edge '+c.edgeId:c.sourceIds?.map(tileName).join(' + ')+' → '+c.targetIds?.map(tileName).join(' + ')}</option>)}</select>
    <button className="primary" onClick={()=>onCommand({type:'playAttackCard',playerId,...cardChoices[selected]})}>Apply card</button></>}
   {moving&&<><p>Move each knight once. A wheat extends its reach from three edges to five. Knights on the castle must move.</p>
    <select value={selected} onChange={e=>setSelected(Number(e.target.value))}><option value={-1}>Choose a move</option>{moves.map((m,i)=><option key={i} value={i}>{m.knightId.split(':').at(-1)} · {m.edgeId}{m.fast?' · 1 wheat':''}</option>)}</select>
    <button disabled={!moves[selected]} onClick={()=>{const m=moves[selected];if(m){onCommand({type:'moveAttackKnight',playerId,...m});setSelected(0);}}}>Move knight</button></>}
   {stealing&&game.players.filter(o=>o.id!==playerId&&RESOURCE_IDS.some(r=>o.resources[r]>0)).map(o=><button key={o.id} onClick={()=>onCommand({type:'attackSteal',playerId,targetPlayerId:o.id})}>{o.name}</button>)}
   {!card&&!moving&&!stealing&&<><p>Gold: {a.gold[playerId]} · Purchases this turn: {a.goldPurchases[playerId]}/2</p>
    <label>Exchange <select value={buy?'buy':'sell'} onChange={e=>setBuy(e.target.value==='buy')}><option value="buy">2 gold for a resource</option><option value="sell">Resources for 1 gold</option></select></label>
    <label>Resource <select value={resource} onChange={e=>setResource(e.target.value as typeof resource)}>{RESOURCE_IDS.map(r=><option key={r} value={r}>{RESOURCE_INFO[r].label}</option>)}</select></label>
    {reason&&<p role="status">{reason}</p>}</>}
  </div>
 </BuildingUpgradePopup>;
}
