import {useDialogAccessibility} from './useDialogAccessibility';
import type {GameState} from '@hexlands/engine';
import {CommodityIcon} from './CitiesKnightsIcons';
import {COMMODITY_IDS,DEVELOPMENT_TRACKS,PROGRESS_DECKS,PROGRESS_INFO,TRACK_INFO,TRACK_COMMODITY,CITY_IMPROVEMENT_NAMES,cityImprovementArt,type ProgressCardId} from '@hexlands/content';
import {ManualDiagram} from './ManualDiagram';
import {improvementCost} from '@hexlands/engine';

export function CitiesKnightsManual({game,onClose}:{game:GameState;onClose:()=>void}){
 const dialogRef=useDialogAccessibility(true,onClose);
 return <div className="ck-overlay"><section className="ck-panel" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Cities and Knights manual">
 <header><div><small>HEXLAND · GAME MANUAL</small><h2>Cities & Knights</h2></div><button onClick={onClose} aria-label="Close manual">×</button></header>
 <div className="ck-body ck-manual">
 <h3>Opening the island</h3><p>Place a settlement and road, then a city and road in reverse order. Your city grants one starting resource per adjacent productive hex.</p>
 <ManualDiagram kind="placement"/>
 <h3>Production and trade</h3><p>Cities collect wood and paper from forests, wool and cloth from pastures, and ore and coin from mountains. Fields and hills give two ordinary resources.</p>
 <div className="ck-inventory">{COMMODITY_IDS.map(g=><span key={g}><CommodityIcon good={g}/>{g}</span>)}</div>
 <p>Trade goods with other players by consent or exchange identical goods with the supply. Generic ports offer 3:1 and specific ports apply to their resource.</p>
 <h3>City development</h3><p>Spend cloth on Trade, coin on Politics and paper on Science. Each level costs its new level in matching commodities. At level three, Trade grants 2:1 commodity exchanges, Politics unlocks mighty knights, and Science grants a resource when production gives you nothing. Science does not trigger on a seven.</p>
 <ManualDiagram kind="development"/>
 <p>For example, advancing Trade from level two to level three costs three cloth. The new ability applies to your whole player board.</p>
 <p>The first player to level four claims a metropolis on a free city. A rival reaching level five can take a temporary metropolis. Level five makes its owner permanent. Each metropolis adds two points and cannot be pillaged.</p>
 <h3>Development buildings</h3>
 <p>Each track belongs to the player. The next level costs the number of matching commodities shown below.</p>
 {DEVELOPMENT_TRACKS.map(track=><details className="manual-card-reference" key={track}>
  <summary>{TRACK_INFO[track].label} buildings</summary>
  <ol className="manual-building-levels">{CITY_IMPROVEMENT_NAMES[track].map((name,index)=>{
   const cost=improvementCost(track,index)!;
   return <li key={name}><img src={cityImprovementArt(track,index+1)} alt="" loading="lazy"/>
    <span><b>Level {index+1} · {name}</b><small><CommodityIcon good={TRACK_COMMODITY[track]} size={20}/> {cost.amount} {cost.commodity}</small></span></li>;
  })}</ol>
 </details>)}
 <h3>Event dice and progress cards</h3><p>Roll two numbered dice and the event die. Resolve the event first. A matching development track can earn a progress card when the red die is within its eligible range. Play cards during your action phase, except Alchemy before rolling. Keep at most four progress cards, with victory cards scored immediately.</p>
 <h3>Progress card reference</h3>
 <p>Open a track to see the effects of its cards. Targets and choices are shown when a card is playable.</p>
 {DEVELOPMENT_TRACKS.map(track=><details className="manual-card-reference" key={track}>
  <summary>{TRACK_INFO[track].label} cards</summary>
  <dl className="manual-definitions">{(Object.keys(PROGRESS_DECKS[track]) as ProgressCardId[]).map(card=><div key={card}>
   <dt>{card.replace(/([A-Z])/g,' $1').replace(/^./,letter=>letter.toUpperCase())}</dt>
   <dd>{PROGRESS_INFO[card]}</dd>
  </div>)}</dl>
 </details>)}
 <h3>Knights and the robber</h3><p>Recruit on an empty intersection of your road network for one ore and one wool. Activate for one wheat. An activated knight can move on a later turn along your roads, displace a weaker opposing knight or chase the adjacent robber. Acting makes it inactive. Promotion costs one ore and one wool and is limited to once per knight per turn.</p>
 <h3>Invasions and walls</h3><p>Barbarian events advance the threat. On arrival, compare all cities with the combined strength of active knights. Successful defense rewards the strongest contributor, or tied leaders draw progress cards. On failure, the weakest eligible contributors lose a city. Knights become inactive after each invasion. The robber begins operating after the first invasion.</p>
 <p>A wall costs two brick and adds two cards to your discard threshold. A pillaged city loses its wall.</p>
 <h3>Merchant and victory</h3><p>A Merchant card places the merchant beside your building. Its owner gains one point and may exchange the hex’s resource at 2:1. Reach 13 points on your turn to win.</p>
 <h3>References</h3><p><a href="https://www.catan.com/understand-catan/game-rules" target="_blank" rel="noreferrer">Official rules</a> · <a href="https://www.catan.com/faq/cities-knights" target="_blank" rel="noreferrer">Official clarifications</a></p>
 </div></section></div>;
}
