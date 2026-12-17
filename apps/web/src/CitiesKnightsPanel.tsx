import {useMemo,useState} from 'react';
import {COMMODITY_IDS,CITY_IMPROVEMENT_NAMES,cityImprovementArt,DEVELOPMENT_TRACKS,TRACK_COMMODITY,TRACK_INFO,PROGRESS_INFO,type CommodityId} from '@hexlands/content';
import {GOODS_IDS,isCommodity,legalActions,progressOptions,commandRejectionReason,type GameState,type GameCommand,type GoodId,type GoodsBundle} from '@hexlands/engine';
import {ResourceIcon} from './ResourceIcon';
import './cities-knights.css';

export function CommodityIcon({good,size=26}:{good:CommodityId;size?:number}){
 return <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={good} className="ck-icon">
 <g stroke="#59432b" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
 {good==='paper'?<><path d="M9 12 32 8 40 16 37 38 12 40 7 33Z" fill="#c19b60"/><path d="M12 8 32 6 39 13 35 34 12 36 8 29Z" fill="#f4d995"/><path d="m32 6-1 9 8-2M15 18l14-2m-15 7 16-2m-15 7 12-2" fill="none" stroke="#a67c43"/></>:
 good==='cloth'?<><path d="m7 24 19-9 16 7-2 13-20 8-14-8Z" fill="#7954a0"/><path d="m7 24 19-9 16 7-21 10Z" fill="#b994ce"/><path d="m21 32-1 11m-9-15 10 7 17-8m-27 5 9 5" fill="none" stroke="#583c7a"/><path d="m15 23 12-6 9 4" fill="none" stroke="#e0bde5"/></>:
 <><path d="M8 31v6c0 7 27 7 29 0v-6" fill="#a66e1d"/><ellipse cx="22.5" cy="30" rx="14.5" ry="6" fill="#e9b746"/><path d="M13 22v6c0 6 27 6 28 0v-6" fill="#bc8422"/><ellipse cx="27" cy="21" rx="14" ry="6" fill="#ffda73"/><path d="m22 21 5-3 6 3-6 3Z" fill="#d99b2c"/></>}
 </g></svg>;
}
export function EventDieIcon({face}:{face:'barbarian'|'trade'|'politics'|'science'}){
 return <svg className="ck-event-icon" width="27" height="27" viewBox="0 0 32 32" role="img" aria-label={title(face)+' event'}>
 <rect x="1" y="1" width="30" height="30" rx="6" fill={{barbarian:'#805144',trade:'#a27a32',politics:'#70578b',science:'#427663'}[face]} stroke="#e6cc96" strokeWidth="2"/>
 <g fill="#ffebba" stroke="#ffebba" strokeWidth="1.5" strokeLinejoin="round">
 {face==='barbarian'?<><path d="m5 22 22 0-4 5H10Z"/><path d="M16 5v15m-2-13-7 12h7Z"/></>:
 face==='trade'?<><path d="M6 12h20l-3-6H9Z"/><path d="M8 16h16v10H8Z"/><path d="M13 17v9m6-9v9" stroke="#a27a32"/></>:
 face==='politics'?<><path d="m5 12 11-7 11 7Z"/><path d="M8 15v9m8-9v9m8-9v9" fill="none" strokeWidth="3"/><path d="M5 26h22"/></>:
 <><path d="M12 6h8m-6 0v8L7 25h18l-7-11V6" fill="none" strokeWidth="2"/><path d="m11 20-3 5h16l-4-5Z"/></>}
 </g></svg>;
}
function CardArt({track}:{track:'trade'|'politics'|'science'}){
 return <svg className="ck-card-art" viewBox="0 0 80 44" aria-hidden="true">
 <path d="M5 39h70M13 35l8-15h38l8 15Z" fill="none" stroke="currentColor" strokeWidth="2"/>
 {track==='trade'?<><path d="m18 19 22-13 22 13Z" fill="currentColor"/><path d="M24 22v12m11-12v12m11-12v12m11-12v12" stroke="currentColor" strokeWidth="4"/></>:
 track==='politics'?<><path d="m19 34 4-21 9 4 8-13 8 13 9-4 4 21Z" fill="currentColor"/><path d="M24 29h32" stroke="#f5e4bf" strokeWidth="2"/></>:
 <><circle cx="40" cy="17" r="11" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M29 17h22M40 6c-8 7-8 15 0 22 8-7 8-15 0-22M34 29l-5 6m17-6 5 6" fill="none" stroke="currentColor" strokeWidth="2"/></>}
 </svg>;
}
function GoodIcon({good}:{good:GoodId}){return isCommodity(good)?<CommodityIcon good={good}/>:<ResourceIcon resource={good} size={26}/>;}
const title=(s:string)=>s.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase());
function label(c:GameCommand):string {
 if('nodeId' in c&&c.nodeId)return `${title(c.type)} · ${c.nodeId}`;
 if('knightId' in c)return `${title(c.type)} · ${c.knightId}`;
 if(c.type==='improveCity')return `${title(c.track)} · ${c.nodeId??''}`;
 if(c.type==='bankTradeGoods')return `${c.give} → ${c.receive}`;
 if(c.type==='playProgress')return JSON.stringify(c.choices).replace(/[{}"]/g,'');
 if(c.type==='chooseReward')return title(c.track);
 if(c.type==='discardProgress')return c.cardId.split(':')[2]??c.cardId;
 return title(c.type);
}
export function CitiesKnightsPanel({game,playerId,open,onClose,onCommand}:{game:GameState;playerId:string;open:boolean;onClose:()=>void;onCommand:(c:GameCommand)=>void}){
 const ck=game.citiesKnights!,decision=ck.decisions[0],pendingTrade=game.pendingGoodsTrade;
 const [tab,setTab]=useState<'development'|'knights'|'cards'|'trade'>('development');
 const [artLevels,setArtLevels]=useState<Record<string,number>>({});
 const [cardId,setCardId]=useState(''),[choice,setChoice]=useState(''),[extra,setExtra]=useState(''),[goods,setGoods]=useState<GoodsBundle>({});
 const [harborExtras,setHarborExtras]=useState<Record<string,GoodId>>({});
 const [give,setGive]=useState<GoodId>('wood'),[receive,setReceive]=useState<GoodId>('paper'),[target,setTarget]=useState('');
 const actions=useMemo(()=>legalActions(game,playerId),[game,playerId]);
 const player=game.players.find(p=>p.id===playerId)!;
 const selected=ck.hands[playerId]?.find(c=>c.id===cardId);
 const options=useMemo(()=>{
  if(!selected)return [];
  if(selected.type!=='guildDues')return progressOptions(game,playerId,selected);
  const candidates:GameCommand[]=[];
  for(const opponent of game.players.filter(p=>p.id!==playerId)){
   const available=GOODS_IDS.flatMap(g=>Array.from({length:Math.min(2,isCommodity(g)?ck.commodities[opponent.id]![g]:opponent.resources[g])},()=>g));
   const pairs=available.length<2?[available]:available.flatMap((a,i)=>available.slice(i+1).map(b=>[a,b]));
   const seen=new Set<string>();
   for(const pair of pairs){
    const goods:GoodsBundle={};for(const good of pair)goods[good]=(goods[good]??0)+1;
    const key=JSON.stringify(goods);if(seen.has(key))continue;seen.add(key);
    const command:GameCommand={type:'playProgress',playerId,cardId:selected.id,choices:{targetPlayerId:opponent.id,goods}};
    if(!commandRejectionReason(game,command))candidates.push(command);
   }
  }
  return candidates;
 },[game,playerId,selected,ck]);
 const chosen=choice!==''?options[Number(choice)]:undefined;
 const extended=chosen?.type==='playProgress'&&selected&&['roadBuilding','smithing','diplomacy'].includes(selected.type);
 const extraOptions=useMemo(()=>{
  if(!extended||chosen?.type!=='playProgress'||!selected)return [];
  const ids=selected.type==='smithing'?Object.keys(ck.knights):Object.keys(game.world.connections);
  return ids.filter(id=>{
   const choices=selected.type==='smithing'?{...chosen.choices,knightIds:[...chosen.choices.knightIds!,id]}:{...chosen.choices,connectionIds:[...chosen.choices.connectionIds!,id]};
   return !commandRejectionReason(game,{...chosen,choices});
  });
 },[extended,chosen,selected,ck.knights,game]);
 const harborCommand=chosen?.type==='playProgress'&&selected?.type==='commercialHarbor'
  ?{...chosen,choices:{...chosen.choices,harborOffers:{...chosen.choices.harborOffers,...harborExtras}}}:undefined;
 const harborInvalid=!!harborCommand&&!!commandRejectionReason(game,harborCommand);
 const isDecision=decision?.playerId===playerId&&player.controller==='human';
 const discard=game.turnStep==='discard'&&!!game.pendingDiscards[playerId]&&player.controller==='human';
 const aqueduct=game.turnStep==='chooseGold'&&!!game.pendingGold?.[playerId]&&player.controller==='human';
 const isTrade=!!pendingTrade&&game.players.find(p=>p.id===pendingTrade.to)?.controller==='human';
 if(!open&&!isDecision&&!isTrade&&!discard&&!aqueduct)return null;
 const count=(g:GoodId)=>isCommodity(g)?ck.commodities[playerId]![g]:player.resources[g];
 const run=(c:GameCommand)=>{onCommand(c);setChoice('');setGoods({});};
 const decisionActions=isDecision?actions.filter(c=>['retreatKnight','choosePillage','chooseReward','discardProgress','harborGoods','treasonRemove','treasonPlace','giveGoods'].includes(c.type)):[];
 const group=tab==='knights'?actions.filter(c=>['recruitKnight','activateKnight','promoteKnight','moveKnight','chaseRobber','buildWall'].includes(c.type)):[];
 return <div className="ck-overlay"><section className="ck-panel" role="dialog" aria-modal="true" aria-label="Cities and Knights">
 <header><div><small>HEXLAND · CIVILIZATION</small><h2>{isDecision||discard||aqueduct?'Required decision':isTrade?'Goods trade':'Cities & Knights'}</h2></div>{!isDecision&&!isTrade&&!discard&&!aqueduct&&<button onClick={onClose} aria-label="Close">×</button>}</header>
 {discard?<div className="ck-body"><p>Return {game.pendingDiscards[playerId]} goods to the supply.</p>{GOODS_IDS.map(g=><label className="ck-good" key={g}><GoodIcon good={g}/>{g}<input type="number" min={0} max={count(g)} value={goods[g]??0} onChange={e=>setGoods({...goods,[g]:Math.max(0,Math.min(count(g),Number(e.target.value)))})}/></label>)}<button disabled={Object.values(goods).reduce((n,v)=>n+(v??0),0)!==game.pendingDiscards[playerId]} onClick={()=>run({type:'discardGoods',playerId,goods})}>Discard</button></div>:
 aqueduct?<div className="ck-body"><p>Choose a resource from the supply.</p>{(['wood','brick','ore','wheat','wool'] as const).map(resource=><button key={resource} disabled={!game.bank[resource]} onClick={()=>run({type:'chooseGold',playerId,resource})}><ResourceIcon resource={resource}/>{resource}</button>)}</div>:
 isDecision?<div className="ck-body"><p>{title(decision!.kind)} · {player.name}</p>
 {decision!.kind==='giveGoods'?<><p>Choose {decision!.amount} cards.</p>{GOODS_IDS.map(g=><label className="ck-good" key={g}><GoodIcon good={g}/>{g}<input type="number" min={0} max={count(g)} value={goods[g]??0} onChange={e=>setGoods({...goods,[g]:Math.max(0,Math.min(count(g),Number(e.target.value)))})}/></label>)}
 <button disabled={Object.values(goods).reduce((n,v)=>n+(v??0),0)!==decision!.amount} onClick={()=>run({type:'giveGoods',playerId,goods})}>Confirm</button></>:
 <div className="ck-list">{decisionActions.map((c,i)=><button key={i} onClick={()=>run(c)}>{label(c)}</button>)}</div>}</div>:
 isTrade?<div className="ck-body"><p>{game.players.find(p=>p.id===pendingTrade!.from)?.name} offers</p><p>Give {Object.entries(pendingTrade!.give).map(([g,n])=>g+' ×'+n).join(', ')}</p><p>Receive {Object.entries(pendingTrade!.receive).map(([g,n])=>g+' ×'+n).join(', ')}</p><button onClick={()=>run({type:'respondGoodsTrade',playerId:pendingTrade!.to,response:'accept'})}>Accept</button> <button onClick={()=>run({type:'respondGoodsTrade',playerId:pendingTrade!.to,response:'reject'})}>Reject</button></div>:
 <><nav>{(['development','knights','cards','trade'] as const).map(t=><button className={tab===t?'active':''} key={t} onClick={()=>{setTab(t);setChoice('');}}>{title(t)}</button>)}</nav>
 <div className="ck-body"><div className="ck-inventory">{COMMODITY_IDS.map(g=><span key={g}><CommodityIcon good={g}/>{title(g)} <b>{count(g)}</b></span>)}</div>
 <p>Barbarian track {ck.barbarianPosition}/7 · {ck.firstInvasion?'Robber active':'Robber inactive'}</p>
 {tab==='development'&&<div className="ck-tracks">{DEVELOPMENT_TRACKS.map(track=>{
 const level=ck.improvements[playerId]![track],available=actions.filter(c=>c.type==='improveCity'&&c.track===track);
 const artLevel=artLevels[track]??Math.min(5,level+1);
 return <article key={track} className={'ck-track '+track}><h3>{TRACK_INFO[track].label}</h3><div className="ck-improvement-feature"><img src={cityImprovementArt(track,artLevel)} alt=""/><b>{CITY_IMPROVEMENT_NAMES[track][artLevel-1]}</b></div><div className="ck-levels">{Array.from({length:5},(_,i)=><button type="button" title={CITY_IMPROVEMENT_NAMES[track][i]} aria-label={CITY_IMPROVEMENT_NAMES[track][i]} aria-pressed={artLevel===i+1} className={i<level?'filled':''} key={i} onClick={()=>setArtLevels({...artLevels,[track]:i+1})}><img src={cityImprovementArt(track,i+1)} alt=""/>{i+1}</button>)}</div>
 <p>{TRACK_INFO[track].ability}</p><p><CommodityIcon good={TRACK_COMMODITY[track]}/> Next cost {level<5?level+1:'—'}</p>
 {available.length>1&&<select aria-label="Choose metropolis city" value={choice} onChange={e=>setChoice(e.target.value)}><option value="">Choose city automatically</option>{available.map((c,i)=><option key={i} value={String(i)}>{'nodeId' in c?c.nodeId:i}</option>)}</select>}
 <button disabled={!available.length} onClick={()=>run(available[Number(choice)||0]!)}>Improve</button></article>})}</div>}
 {tab==='knights'&&<><p>Recruit on a connected intersection. Activate before moving on a later turn.</p><div className="ck-list">{group.map((c,i)=><button key={i} onClick={()=>run(c)}>{label(c)}</button>)}</div></>}
 {tab==='cards'&&<><div className="ck-cards">{ck.hands[playerId]!.map(c=><button key={c.id} className={cardId===c.id?'active':''} onClick={()=>{setCardId(c.id);setChoice('');setExtra('');setHarborExtras({});}}><CardArt track={c.track}/><small>{title(c.track)}</small><b>{title(c.type)}</b></button>)}</div>
 {selected&&<><p>{PROGRESS_INFO[selected.type]}</p><p>Choose a valid effect target.</p><select value={choice} onChange={e=>{setChoice(e.target.value);setExtra('');setHarborExtras({});}}><option value="">Select an effect</option>{options.map((c,i)=><option key={i} value={String(i)}>{label(c)}</option>)}</select>
 {extended&&extraOptions.length>0&&<select aria-label="Optional second selection" value={extra} onChange={e=>setExtra(e.target.value)}><option value="">No second selection</option>{extraOptions.map(id=><option key={id} value={id}>{id}</option>)}</select>}
 {harborCommand&&<div>{game.players.filter(p=>p.id!==playerId&&chosen?.type==='playProgress'&&!chosen.choices.harborOffers?.[p.id]).map(p=><label key={p.id}>{p.name}<select value={harborExtras[p.id]??''} onChange={e=>{const next={...harborExtras};if(e.target.value)next[p.id]=e.target.value as GoodId;else delete next[p.id];setHarborExtras(next);}}><option value="">No offer</option>{GOODS_IDS.filter(g=>!isCommodity(g)).map(g=><option key={g}>{g}</option>)}</select></label>)}</div>}
 <button disabled={!chosen||harborInvalid} onClick={()=>{if(!chosen)return;let command=harborCommand??chosen;if(extra&&extended&&chosen.type==='playProgress'){command={...chosen,choices:selected.type==='smithing'?{...chosen.choices,knightIds:[...chosen.choices.knightIds!,extra]}:{...chosen.choices,connectionIds:[...chosen.choices.connectionIds!,extra]}};}run(command);setCardId('');setExtra('');}}>Play card</button>
 <button disabled={!actions.some(c=>c.type==='discardProgress'&&c.cardId===selected.id)} onClick={()=>{run({type:'discardProgress',playerId,cardId:selected.id});setCardId('');}}>Return excess card</button></>}</>}
 {tab==='trade'&&<><div className="ck-trade"><label>Give<select value={give} onChange={e=>setGive(e.target.value as GoodId)}>{GOODS_IDS.map(g=><option key={g}>{g}</option>)}</select></label><label>Receive<select value={receive} onChange={e=>setReceive(e.target.value as GoodId)}>{GOODS_IDS.map(g=><option key={g}>{g}</option>)}</select></label></div>
 <button disabled={!actions.some(c=>c.type==='bankTradeGoods'&&c.give===give&&c.receive===receive)} onClick={()=>run({type:'bankTradeGoods',playerId,give,receive})}>Trade with supply</button>
 <hr/><label>Player<select value={target} onChange={e=>setTarget(e.target.value)}><option value="">Choose player</option>{game.players.filter(p=>p.id!==playerId).map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label>
 {GOODS_IDS.map(g=><label className="ck-good" key={g}><GoodIcon good={g}/>{g}<input aria-label={'Give '+g} type="number" min={0} max={count(g)} value={goods[g]??0} onChange={e=>setGoods({...goods,[g]:Math.max(0,Math.min(count(g),Number(e.target.value)))})}/><input aria-label={'Receive '+g} type="number" min={0} max={19} value={(goods as Record<string,number>)['want_'+g]??0} onChange={e=>setGoods({...goods,['want_'+g]:Math.max(0,Math.min(19,Number(e.target.value)))})}/></label>)}
 <button disabled={!target} onClick={()=>{const giveBundle:GoodsBundle={},receiveBundle:GoodsBundle={};for(const g of GOODS_IDS){if(goods[g])giveBundle[g]=goods[g];const n=(goods as Record<string,number>)['want_'+g];if(n)receiveBundle[g]=n;}run({type:'offerGoodsTrade',playerId,toPlayerId:target,give:giveBundle,receive:receiveBundle});}}>Offer trade</button></>}
 </div></>}
 </section></div>;
}
