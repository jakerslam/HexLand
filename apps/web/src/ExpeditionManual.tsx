import {useDialogAccessibility} from './useDialogAccessibility';
import {EXPLORATION_SCENARIOS,EXPEDITION_COSTS,type ExpeditionResource,type ExplorationScenario} from '@hexlands/engine';
import {RESOURCE_INFO} from '@hexlands/content';
import {ResourceIcon} from './ResourceIcon';
import {ManualDiagram} from './ManualDiagram';

const missions:Record<ExplorationScenario,string>={
 landHo:'Land Ho!',pirateLairs:'Pirate Lairs',fish:'Fish for Catan',spices:'Spices for Catan',explorersPirates:'Explorers & Pirates'
};
const labels={road:'Road',settlement:'Settlement or settler',harbor:'Harbor settlement',ship:'Ship',crew:'Crew'};
export function ExpeditionManual({scenario,onClose}:{scenario:ExplorationScenario;onClose:()=>void}){
 const dialogRef=useDialogAccessibility(true,onClose);
 const config=EXPLORATION_SCENARIOS[scenario];
 const has=(mission:'pirateLairs'|'fish'|'spices')=>(config.missions as readonly string[]).includes(mission);
 const costs=(Object.keys(EXPEDITION_COSTS) as (keyof typeof EXPEDITION_COSTS)[]).filter(k=>k!=='crew'||has('pirateLairs')||has('spices'));
 return <div className="overlay building-reference-overlay" onClick={onClose}>
  <section className="building-reference game-manual" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Expedition manual" onClick={e=>e.stopPropagation()}>
   <header className="popup-topbar"><span>{missions[scenario]} manual</span><button onClick={onClose} aria-label="Close manual">×</button></header>
   <div className="dialog-scroll-body manual-body">
    <h2>{missions[scenario]}</h2><p>Reach {config.victory} victory points on your turn. Settlements score one point and harbor settlements score two. Cities, development cards, Longest Road and Largest Army are absent from this ruleset.</p>
    <h3>Your turn</h3><ol>
     <li>Roll for production. On a seven, players with more than seven resource cards discard half, rounded down. Gold stays in hand.{has('pirateLairs')&&' Move your pirate after discards.'}</li>
     <li>Trade and build in any order. A player receiving no resources from a production roll other than seven receives one gold, if available.</li>
     <li>Begin movement when finished trading. Move ships one at a time, load or unload at your harbors, and perform mission actions. End the turn after sailing.</li>
    </ol>
    <h3>Construction costs</h3>
    <div className="reference-cards">{costs.map(kind=><article className="reference-card" key={kind}>
     <h3>{labels[kind]}</h3><div className="manual-resources">{Object.entries(EXPEDITION_COSTS[kind]).map(([r,n])=>
      <span key={r}><ResourceIcon resource={r as ExpeditionResource}/>{n} {RESOURCE_INFO[r as ExpeditionResource].label}</span>)}</div>
    </article>)}</div>
    <p>Upgrade a coastal settlement to a harbor to create cargo space. Build ships beside your harbor. A settler goes into an empty harbor basin or the hold of a ship beside your harbor. To establish a settlement, point a settler ship at a legal land intersection and return the ship and settler to your supply.</p>
    <h3>Ships and discovery</h3>
    <ManualDiagram kind="expedition"/>
    <p>For example, a settler fills a ship’s hold. Unload it at a harbor before loading another unit, or deploy it at a legal settlement site.</p>
    <p>Each ship has four movement points. Moving to an adjacent sea route costs one point. Spend one wool once per ship per turn for two extra points. Up to two ships may share a route. A discovery ends that ship’s movement and awards a matching resource for ordinary terrain or two gold for another hex.</p>
    <p>A settler or fish haul fills a hold. Two crews or spice sacks fit in one hold. Loading and unloading cost no movement points. Swap cargo with an occupied harbor when needed. Ships cannot transfer cargo directly to other ships.</p>
    <h3>Gold and trade</h3><p>Exchange three identical resources for one other resource or one gold. During your trade and build phase, buy up to two resources for two gold each. You may include gold in agreed trades with other players.</p>
    {has('pirateLairs')&&<><h3>Pirates and lairs</h3><p>Move the pirate when a seven is rolled. Sailing by an opponent’s pirate can require tribute. An unmoved ship beside the pirate may attempt to chase it away. Send crews to revealed lairs. A third crew resolves the lair at turn end, rewarding participants and a hero with mission progress.</p></>}
    {has('fish')&&<><h3>Fishing</h3><p>Once per turn, between ship movements, roll a die to place a haul on a matching discovered shoal. A pirate or existing haul prevents placement. Catch a haul with an empty ship beside the shoal and deliver it to a Council dock.</p></>}
    {has('spices')&&<><h3>Spice trade</h3><p>Send one crew to a spice village to befriend it and load a spice sack. Deliver the sack to a Council dock. Friendship grants the village’s permanent benefit, such as extra movement or Fast Gold.</p></>}
    {config.missions.length>0&&<p>Mission progress earns points. The first player to reach the furthest position holds that mission’s bonus point.</p>}
    <p><a href="https://www.catan.com/sites/default/files/2021-06/catan_e_p_2020_merged_200707.pdf" target="_blank" rel="noreferrer">Official expedition rulebook</a> · <a href="https://www.catan.com/faq/explorer-pirates" target="_blank" rel="noreferrer">Official clarifications</a></p>
   </div>
  </section>
 </div>;
}
