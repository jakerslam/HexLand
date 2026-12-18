import {useState} from 'react';
import {tradeWagonMoves,tradeBarbarianEdges,WAGON_UPGRADE_COSTS,WAGON_MOVEMENT,commandRejectionReason,type GameCommand,type GameState} from '@hexlands/engine';
import {RESOURCE_IDS,RESOURCE_INFO} from '@hexlands/content';
import {BuildingUpgradePopup,UpgradeComparison} from './BuildingUpgradePopup';
import {BuildingModelPreview} from './BuildingModelPreview';
import {ResourceIcon} from './ResourceIcon';

export function TradersTradePanel({game,onCommand,onClose}:{game:GameState;onCommand:(c:GameCommand)=>void;onClose:()=>void}){
 const t=game.tradersTrade!,p=game.players[game.activePlayerIndex]!,w=t.wagons[p.id]!,playerId=p.id;
 const [view,setView]=useState<'wagon'|'gold'>('wagon'),[edge,setEdge]=useState(''),[barbarian,setBarbarian]=useState(Object.keys(t.barbarians)[0]!),[resource,setResource]=useState<typeof RESOURCE_IDS[number]>('wood'),[buy,setBuy]=useState(true);
 const moving=game.turnStep==='tradeMove',placing=game.turnStep==='tradeBarbarian',required=moving||placing;
 const moves=moving?tradeWagonMoves(game.world,t,game.roads,playerId,p.resources.wheat):[];
 const edges=placing?tradeBarbarianEdges(game.world,t):[];
 const selected=moves.find(m=>m.edgeId===edge)??moves[0];
 const upgrade:GameCommand={type:'upgradeTradeWagon',playerId},gold:GameCommand={type:'tradeGold',playerId,resource,buy};
 const nearby=moving&&w.level>0?Object.entries(t.barbarians).filter(([id,e])=>!w.attempted.includes(id)&&[game.world.connections[e]!.fromNodeId,game.world.connections[e]!.toNodeId].includes(w.nodeId)):[];
 const driveEdges=nearby.length?tradeBarbarianEdges(game.world,t):[];
 const close=()=>{if(!required)onClose();};
 return <BuildingUpgradePopup title={moving?'Move your wagon':placing?'Move a barbarian':'Wagon and trade'} onClose={close}
  footer={moving?<button className="primary" onClick={()=>onCommand({type:'finishTradeWagon',playerId})}>Finish movement</button>:undefined}>
  <div className="ck-popup-details">
   {placing&&<><p>Move a barbarian to an empty edge. A road owner there may lose a resource.</p>
    <label>Barbarian <select value={barbarian} onChange={e=>setBarbarian(e.target.value)}>{Object.keys(t.barbarians).map((id,i)=><option key={id} value={id}>Barbarian {i+1}</option>)}</select></label>
    <label>Destination <select value={edge||edges[0]||''} onChange={e=>setEdge(e.target.value)}>{edges.map(id=><option key={id} value={id}>{id}</option>)}</select></label>
    <button disabled={!edges.includes(edge||edges[0]!)} onClick={()=>{onCommand({type:'moveTradeBarbarian',playerId,barbarianId:barbarian,edgeId:edge||edges[0]!});setEdge('');}}>Move barbarian</button></>}
   {moving&&<><p><b>{w.remaining} movement points</b> · {w.cargo??'Empty wagon'}</p>
    <label>Next edge <select value={selected?.edgeId??''} onChange={e=>setEdge(e.target.value)}>{moves.map(m=><option key={m.edgeId} value={m.edgeId}>{m.edgeId} · {m.mp} MP{m.gold?' · 1 gold':''}{m.extend?' · 1 wheat':''}</option>)}</select></label>
    <button disabled={!selected} onClick={()=>{if(selected){onCommand({type:'moveTradeWagon',playerId,edgeId:selected.edgeId,extend:selected.extend});setEdge('');}}}>Move one edge</button>
    {w.arrived&&<p>Plaza reached. Cargo has been exchanged where eligible.</p>}
    {!!nearby.length&&<><label>Drive off <select value={nearby.some(([id])=>id===barbarian)?barbarian:nearby[0]![0]} onChange={e=>setBarbarian(e.target.value)}>{nearby.map(([id])=><option key={id} value={id}>{id}</option>)}</select></label>
     <label>Move to <select value={driveEdges.includes(edge)?edge:driveEdges[0]??''} onChange={e=>setEdge(e.target.value)}>{driveEdges.map(id=><option key={id} value={id}>{id}</option>)}</select></label>
     <button disabled={!driveEdges.length} onClick={()=>onCommand({type:'driveTradeBarbarian',playerId,barbarianId:nearby.some(([id])=>id===barbarian)?barbarian:nearby[0]![0],edgeId:driveEdges.includes(edge)?edge:driveEdges[0]!})}>Try to drive off</button></>}
    {p.developmentCards.filter(c=>c.type==='swiftJourney'&&!c.played).map(c=><button key={c.id} disabled={!!commandRejectionReason(game,{type:'tradeSwiftJourney',playerId,cardId:c.id})} onClick={()=>onCommand({type:'tradeSwiftJourney',playerId,cardId:c.id})}>Play Swift Journey</button>)}
   </>}
   {!required&&<><div className="dialog-footer"><button onClick={()=>setView('wagon')}>Wagon</button><button onClick={()=>setView('gold')}>Gold</button></div>
    {view==='wagon'?<><UpgradeComparison current={<><BuildingModelPreview kind="city" color={p.color} modelUrl="/assets/cities-knights/models/cargo-wagon.glb" size={110} height={78}/><b>Wagon</b><small>Level {w.level+1}</small></>}
     next={WAGON_UPGRADE_COSTS[w.level]?<><BuildingModelPreview kind="city" color={p.color} modelUrl="/assets/cities-knights/models/cargo-wagon.glb" size={110} height={78}/><b>Wagon upgrade</b><small>Level {w.level+2}</small></>:undefined}/>
     <p>Level {w.level+1} · {WAGON_MOVEMENT[w.level]} movement · {w.delivered} deliveries · {w.cargo??'Empty'}</p>
     {WAGON_UPGRADE_COSTS[w.level]&&<p>Upgrade cost {RESOURCE_IDS.filter(r=>(WAGON_UPGRADE_COSTS[w.level] as Partial<Record<typeof r,number>>)[r]).map(r=><span key={r}> {(WAGON_UPGRADE_COSTS[w.level] as Partial<Record<typeof r,number>>)[r]} <ResourceIcon resource={r} size={18}/></span>)}</p>}
     <button disabled={!!commandRejectionReason(game,upgrade)} onClick={()=>onCommand(upgrade)}>Upgrade wagon</button></>:
     <><p>{t.gold[playerId]} gold · {t.goldPurchases[playerId]}/2 purchases</p>
      <select value={buy?'buy':'sell'} onChange={e=>setBuy(e.target.value==='buy')}><option value="buy">Buy resource for 2 gold</option><option value="sell">Sell resource for gold</option></select>
      <select value={resource} onChange={e=>setResource(e.target.value as typeof resource)}>{RESOURCE_IDS.map(r=><option key={r} value={r}>{RESOURCE_INFO[r].label}</option>)}</select>
      <button disabled={!!commandRejectionReason(game,gold)} onClick={()=>onCommand(gold)}>Exchange</button></>}</>}
  </div>
 </BuildingUpgradePopup>;
}
