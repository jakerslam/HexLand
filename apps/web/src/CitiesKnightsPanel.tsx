import {useMemo,useState} from 'react';
import {COMMODITY_IDS,RESOURCE_IDS,CITY_IMPROVEMENT_NAMES,cityImprovementArt,DEVELOPMENT_TRACKS,TRACK_COMMODITY,TRACK_INFO,PROGRESS_INFO,type CommodityId,type DevelopmentTrack} from '@hexlands/content';
import {GOODS_IDS,isCommodity,legalActions,progressOptions,commandRejectionReason,type GameState,type GameCommand,type GoodId,type GoodsBundle} from '@hexlands/engine';
import {ResourceIcon} from './ResourceIcon';
import {CommodityIcon,EventDieIcon} from './CitiesKnightsIcons';
import './cities-knights.css';
import {DevelopmentPopup} from './CityDevelopmentCards';
import {useDialogAccessibility} from './useDialogAccessibility';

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
 if(c.type==='harborGoods')return title(c.commodity);
 if(c.type==='bankTradeGoods')return `${c.give} → ${c.receive}`;
 if(c.type==='playProgress'){
  const choice=c.choices;
  if(choice.targetPlayerId)return 'Player '+choice.targetPlayerId.replace(/^p/,'');
  if(choice.dice)return 'Roll '+choice.dice.join(' + ');
  if(choice.good)return title(choice.good);
  if(choice.nodeId)return 'Intersection '+choice.nodeId;
  if(choice.tileIds?.length)return 'Hex '+choice.tileIds.join(' and ');
  if(choice.connectionIds?.length)return 'Road '+choice.connectionIds.join(' and ');
  if(choice.knightIds?.length)return 'Knight '+choice.knightIds.join(' and ');
  if(choice.track)return title(choice.track);
  return 'Apply card effect';
 }
 if(c.type==='chooseReward')return title(c.track);
 if(c.type==='discardProgress')return c.cardId.split(':')[2]??c.cardId;
 return title(c.type);
}
export function CitiesKnightsPanel({game,playerId,open,onClose,onCommand,initialTrack}:{game:GameState;playerId:string;open:boolean;onClose:()=>void;onCommand:(c:GameCommand)=>void;initialTrack?:DevelopmentTrack|null}){
 const ck=game.citiesKnights!,decision=ck.decisions[0],pendingTrade=game.pendingGoodsTrade;
 const [tab,setTab]=useState<'development'|'knights'|'cards'|'trade'>('development');
 const [upgradeTrack,setUpgradeTrack]=useState<DevelopmentTrack|null>(initialTrack??null);
 const [artLevels,setArtLevels]=useState<Record<string,number>>({});
 const [cardId,setCardId]=useState(''),[choice,setChoice]=useState(''),[extra,setExtra]=useState(''),[goods,setGoods]=useState<GoodsBundle>({});
 const [harborTarget,setHarborTarget]=useState(''),[harborResource,setHarborResource]=useState<(typeof RESOURCE_IDS)[number]>('wood');
 const [give,setGive]=useState<GoodId>('wood'),[receive,setReceive]=useState<GoodId>('paper'),[target,setTarget]=useState('');
 const actions=useMemo(()=>legalActions(game,playerId),[game,playerId]);
 const player=game.players.find(p=>p.id===playerId)!;
 const selected=ck.hands[playerId]?.find(c=>c.id===cardId);
 const options=useMemo(()=>selected?progressOptions(game,playerId,selected):[],[game,playerId,selected]);
 const automaticEffect=options.length===1&&options[0]?.type==='playProgress'&&Object.keys(options[0].choices).length===0;
 const chosen=automaticEffect?options[0]:choice!==''?options[Number(choice)]:undefined;
 const extended=chosen?.type==='playProgress'&&selected&&['roadBuilding','smithing','diplomacy'].includes(selected.type);
 const extraOptions=useMemo(()=>{
  if(!extended||chosen?.type!=='playProgress'||!selected)return [];
  const ids=selected.type==='smithing'?Object.keys(ck.knights):Object.keys(game.world.connections);
  return ids.filter(id=>{
   const choices=selected.type==='smithing'?{...chosen.choices,knightIds:[...chosen.choices.knightIds!,id]}:{...chosen.choices,connectionIds:[...chosen.choices.connectionIds!,id]};
   return !commandRejectionReason(game,{...chosen,choices});
  });
 },[extended,chosen,selected,ck.knights,game]);
 const isDecision=decision?.playerId===playerId&&player.controller==='human';
 const discard=game.turnStep==='discard'&&!!game.pendingDiscards[playerId]&&player.controller==='human';
 const aqueduct=game.turnStep==='chooseGold'&&!!game.pendingGold?.[playerId]&&player.controller==='human';
 const isTrade=!!pendingTrade&&game.players.find(p=>p.id===pendingTrade.to)?.controller==='human';
 const visible=open||isDecision||isTrade||discard||aqueduct;
 const dialogRef=useDialogAccessibility(visible&&!upgradeTrack,()=>{if(open&&!isDecision&&!isTrade&&!discard&&!aqueduct)onClose();});
 if(!visible)return null;
 if(upgradeTrack&&!isDecision&&!isTrade&&!discard&&!aqueduct)return <DevelopmentPopup
  key={upgradeTrack} game={game} playerId={playerId} track={upgradeTrack}
  onCommand={onCommand} onClose={()=>setUpgradeTrack(null)}/>;
 const count=(g:GoodId)=>isCommodity(g)?ck.commodities[playerId]![g]:player.resources[g];
 const run=(c:GameCommand)=>{onCommand(c);setChoice('');setGoods({});};
 const decisionActions=isDecision?actions.filter(c=>['chooseEspionage','retreatKnight','choosePillage','chooseReward','discardProgress','harborGoods','treasonRemove','treasonPlace','giveGoods'].includes(c.type)):[];
 const group=tab==='knights'?actions.filter(c=>['recruitKnight','activateKnight','promoteKnight','moveKnight','chaseRobber','buildWall'].includes(c.type)):[];
 return <div className="ck-overlay"><section ref={dialogRef} tabIndex={-1} className="ck-panel" role="dialog" aria-modal="true" aria-label="Cities and Knights">
 <header className="popup-topbar"><h2>{isDecision||discard||aqueduct?'Required decision':isTrade?'Goods trade':'Cities & Knights'}</h2>{!isDecision&&!isTrade&&!discard&&!aqueduct&&<button onClick={onClose} aria-label="Close Cities and Knights">×</button>}</header>
 <div className="ck-panel-content">
 {discard?<div className="ck-body"><p>Return {game.pendingDiscards[playerId]} goods to the supply.</p>{GOODS_IDS.map(g=><label className="ck-good" key={g}><GoodIcon good={g}/>{g}<input type="number" min={0} max={count(g)} value={goods[g]??0} onChange={e=>setGoods({...goods,[g]:Math.max(0,Math.min(count(g),Number(e.target.value)))})}/></label>)}<button disabled={Object.values(goods).reduce((n,v)=>n+(v??0),0)!==game.pendingDiscards[playerId]} onClick={()=>run({type:'discardGoods',playerId,goods})}>Discard</button></div>:
 aqueduct?<div className="ck-body"><p>Choose a resource from the supply.</p>{(['wood','brick','ore','wheat','wool'] as const).map(resource=><button key={resource} disabled={!game.bank[resource]} onClick={()=>run({type:'chooseGold',playerId,resource})}><ResourceIcon resource={resource}/>{resource}</button>)}</div>:
 isDecision?<div className="ck-body"><p>{decision!.kind==='espionage'?'Inspect the progress cards and choose one to take, or take none.':title(decision!.kind)} · {player.name}</p>
 {decision!.kind==='harbor'&&<p>Choose a commodity to exchange for {decision!.offered}.</p>}
 {decision!.kind==='guildDues'?<>
  <p>Choose {decision!.amount} goods to take.</p>
  {GOODS_IDS.map(g=>{const target=decision!.kind==='guildDues'?decision!.targetPlayerId:playerId;
   const max=Math.min(decision!.kind==='guildDues'?decision!.amount:0,isCommodity(g)?ck.commodities[target]![g]:game.players.find(p=>p.id===target)!.resources[g]);
   return <label className="ck-good" key={g}><GoodIcon good={g}/>{g}<input type="number" min={0} max={max} value={goods[g]??0} onChange={e=>setGoods({...goods,[g]:Math.max(0,Math.min(max,Number(e.target.value)))})}/></label>;
  })}
  <button disabled={!!commandRejectionReason(game,{type:'chooseGuildDues',playerId,goods})} onClick={()=>run({type:'chooseGuildDues',playerId,goods})}>Take goods</button>
 </>:decision!.kind==='giveGoods'?<><p>Choose {decision!.amount} cards.</p>{GOODS_IDS.map(g=><label className="ck-good" key={g}><GoodIcon good={g}/>{g}<input type="number" min={0} max={count(g)} value={goods[g]??0} onChange={e=>setGoods({...goods,[g]:Math.max(0,Math.min(count(g),Number(e.target.value)))})}/></label>)}
 <button disabled={Object.values(goods).reduce((n,v)=>n+(v??0),0)!==decision!.amount} onClick={()=>run({type:'giveGoods',playerId,goods})}>Confirm</button></>:
 <div className="ck-list">{decisionActions.map((c,i)=><button key={i} onClick={()=>run(c)}>{c.type==='chooseEspionage'
  ?c.cardId===undefined?'Take no card':title(ck.hands[decision!.kind==='espionage'?decision!.targetPlayerId:playerId]!.find(card=>card.id===c.cardId)?.type??'Progress card')
  :label(c)}</button>)}</div>}</div>:
 isTrade?<div className="ck-body"><p>{game.players.find(p=>p.id===pendingTrade!.from)?.name} offers</p><p>Give {Object.entries(pendingTrade!.give).map(([g,n])=>g+' ×'+n).join(', ')}</p><p>Receive {Object.entries(pendingTrade!.receive).map(([g,n])=>g+' ×'+n).join(', ')}</p><button onClick={()=>run({type:'respondGoodsTrade',playerId:pendingTrade!.to,response:'accept'})}>Accept</button> <button onClick={()=>run({type:'respondGoodsTrade',playerId:pendingTrade!.to,response:'reject'})}>Reject</button></div>:
 <><nav>{(['development','knights','cards','trade'] as const).map(t=><button className={tab===t?'active':''} key={t} onClick={()=>{setTab(t);setChoice('');setUpgradeTrack(null);}}>{title(t)}</button>)}</nav>
 <div className="ck-body"><div className="ck-inventory">{COMMODITY_IDS.map(g=><span key={g}><CommodityIcon good={g}/>{title(g)} <b>{count(g)}</b></span>)}</div>
 <p>Barbarian track {ck.barbarianPosition}/7 · {ck.firstInvasion?'Robber active':'Robber inactive'}</p>
 {tab==='development'&&!upgradeTrack&&<div className="ck-tracks">{DEVELOPMENT_TRACKS.map(track=>{
 const level=ck.improvements[playerId]![track];
 const artLevel=artLevels[track]??Math.min(5,level+1);
 return <article key={track} className={'ck-track '+track}><h3>{TRACK_INFO[track].label}</h3><div className="ck-improvement-feature"><img src={cityImprovementArt(track,artLevel)} alt=""/><b>{CITY_IMPROVEMENT_NAMES[track][artLevel-1]}</b></div><div className="ck-levels">{Array.from({length:5},(_,i)=><button type="button" title={CITY_IMPROVEMENT_NAMES[track][i]} aria-label={CITY_IMPROVEMENT_NAMES[track][i]} aria-pressed={artLevel===i+1} className={i<level?'filled':''} key={i} onClick={()=>setArtLevels({...artLevels,[track]:i+1})}><img src={cityImprovementArt(track,i+1)} alt=""/>{i+1}</button>)}</div>
 <p>{TRACK_INFO[track].ability}</p><p><CommodityIcon good={TRACK_COMMODITY[track]}/> Next cost {level<5?level+1:'—'}</p>
 <button onClick={()=>setUpgradeTrack(track)}>View upgrade</button></article>})}</div>}
 {tab==='knights'&&<><p>Recruit on a connected intersection. Activate before moving on a later turn.</p><div className="ck-list">{group.map((c,i)=><button key={i} onClick={()=>run(c)}>{label(c)}</button>)}</div></>}
 {tab==='cards'&&<><div className="ck-cards">{ck.hands[playerId]!.map(c=><button key={c.id} className={cardId===c.id?'active':''} onClick={()=>{setCardId(c.id);setChoice('');setExtra('');}}><CardArt track={c.track}/><small>{title(c.track)}</small><b>{title(c.type)}</b></button>)}</div>
 {selected&&<><p>{PROGRESS_INFO[selected.type]}</p>{!automaticEffect&&<><p>{selected.type==='espionage'||selected.type==='guildDues'?'Choose a player. Their cards appear after you play this card.':'Choose a valid effect target.'}</p><select value={choice} onChange={e=>{setChoice(e.target.value);setExtra('');}}><option value="">Select an effect</option>{options.map((c,i)=><option key={i} value={String(i)}>{selected.type==='commercialHarbor'?'Activate for this turn':c.type==='playProgress'&&c.choices.targetPlayerId?game.players.find(p=>p.id===c.choices.targetPlayerId)?.name??label(c):label(c)}</option>)}</select></>}
 {extended&&extraOptions.length>0&&<select aria-label="Optional second selection" value={extra} onChange={e=>setExtra(e.target.value)}><option value="">No second selection</option>{extraOptions.map(id=><option key={id} value={id}>{id}</option>)}</select>}

 <button disabled={!chosen} onClick={()=>{if(!chosen)return;let command=chosen;if(extra&&extended&&chosen.type==='playProgress'){command={...chosen,choices:selected.type==='smithing'?{...chosen.choices,knightIds:[...chosen.choices.knightIds!,extra]}:{...chosen.choices,connectionIds:[...chosen.choices.connectionIds!,extra]}};}run(command);if(selected.type==='commercialHarbor')setTab('trade');setCardId('');setExtra('');}}>Play card</button>
 <button disabled={!actions.some(c=>c.type==='discardProgress'&&c.cardId===selected.id)} onClick={()=>{run({type:'discardProgress',playerId,cardId:selected.id});setCardId('');}}>Return excess card</button></>}</>}
 {tab==='trade'&&<>{ck.commercialHarbor?.playerId===playerId&&ck.commercialHarbor.turn===game.turnCount&&<section>
 <h3>Commercial Harbor</h3><p>Offer one resource to each opponent, once per opponent this turn.</p>
 <label>Player <select aria-label="Commercial Harbor player" value={harborTarget} onChange={e=>setHarborTarget(e.target.value)}><option value="">Choose player</option>
 {game.players.filter(p=>p.id!==playerId&&!ck.commercialHarbor!.offeredTo.includes(p.id)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <label>Resource <select aria-label="Commercial Harbor resource" value={harborResource} onChange={e=>setHarborResource(e.target.value as (typeof RESOURCE_IDS)[number])}>
 {RESOURCE_IDS.map(r=><option key={r} value={r}>{r}</option>)}</select></label>
 <button disabled={!actions.some(c=>c.type==='harborOffer'&&c.targetPlayerId===harborTarget&&c.resource===harborResource)}
 onClick={()=>{run({type:'harborOffer',playerId,targetPlayerId:harborTarget,resource:harborResource});setHarborTarget('');}}>Offer resource</button>
 </section>}<div className="ck-trade"><label>Give<select value={give} onChange={e=>setGive(e.target.value as GoodId)}>{GOODS_IDS.map(g=><option key={g}>{g}</option>)}</select></label><label>Receive<select value={receive} onChange={e=>setReceive(e.target.value as GoodId)}>{GOODS_IDS.map(g=><option key={g}>{g}</option>)}</select></label></div>
 <button disabled={!actions.some(c=>c.type==='bankTradeGoods'&&c.give===give&&c.receive===receive)} onClick={()=>run({type:'bankTradeGoods',playerId,give,receive})}>Trade with supply</button>
 <hr/><label>Player<select value={target} onChange={e=>setTarget(e.target.value)}><option value="">Choose player</option>{game.players.filter(p=>p.id!==playerId).map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label>
 {GOODS_IDS.map(g=><label className="ck-good" key={g}><GoodIcon good={g}/>{g}<input aria-label={'Give '+g} type="number" min={0} max={count(g)} value={goods[g]??0} onChange={e=>setGoods({...goods,[g]:Math.max(0,Math.min(count(g),Number(e.target.value)))})}/><input aria-label={'Receive '+g} type="number" min={0} max={19} value={(goods as Record<string,number>)['want_'+g]??0} onChange={e=>setGoods({...goods,['want_'+g]:Math.max(0,Math.min(19,Number(e.target.value)))})}/></label>)}
 <button disabled={!target} onClick={()=>{const giveBundle:GoodsBundle={},receiveBundle:GoodsBundle={};for(const g of GOODS_IDS){if(goods[g])giveBundle[g]=goods[g];const n=(goods as Record<string,number>)['want_'+g];if(n)receiveBundle[g]=n;}run({type:'offerGoodsTrade',playerId,toPlayerId:target,give:giveBundle,receive:receiveBundle});}}>Offer trade</button></>}
 </div></>}
 </div></section></div>;
}
