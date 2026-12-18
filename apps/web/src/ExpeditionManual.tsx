import {EXPLORATION_SCENARIOS,type ExplorationScenario} from '@hexlands/engine';

const missions:Record<ExplorationScenario,string>={
 landHo:'Land Ho!',pirateLairs:'Pirate Lairs',fish:'Fish for Catan',spices:'Spices for Catan',explorersPirates:'Explorers & Pirates'
};
export function ExpeditionManual({scenario,onClose}:{scenario:ExplorationScenario;onClose:()=>void}){
 const config=EXPLORATION_SCENARIOS[scenario];
 const has=(mission:'pirateLairs'|'fish'|'spices')=>(config.missions as readonly string[]).includes(mission);
 return <div className="overlay building-reference-overlay" onClick={onClose}>
  <section className="building-reference game-manual" role="dialog" aria-modal="true" aria-label="Expedition manual" onClick={e=>e.stopPropagation()}>
   <header className="popup-topbar"><span>{missions[scenario]} manual</span><button onClick={onClose} aria-label="Close manual">×</button></header>
   <div className="dialog-scroll-body manual-body">
    <h2>Expeditions</h2><p>Reach {config.victory} victory points on your turn. Settlements score one point and harbor settlements score two.</p>
    <h3>Your turn</h3><ol><li>Roll for production and resolve a seven if needed.</li><li>Trade and build roads, settlements, harbors, ships or units.</li><li>Move your ships, transfer cargo and carry out mission actions. Finish one ship before moving another.</li></ol>
    <h3>Discovering territory</h3><p>Select an action and a highlighted location. Sailing beside unknown territory reveals a tile and ends that ship’s movement. Discovery awards a resource or gold. Settlers aboard ships can establish settlements on eligible coastal intersections.</p>
    <h3>Ships and cargo</h3><p>Each ship has two cargo spaces. A settler or fish haul fills both; a crew or spice uses one. Load and unload at your harbors. A ship can spend wool for extra movement.</p>
    <h3>Gold</h3><p>Trade three matching resources for a resource or one gold. You may buy up to two resources per turn for two gold each. Moving past an opposing pirate can cost gold.</p>
    {has('pirateLairs')&&<><h3>Pirate lairs</h3><p>Carry crews to a revealed lair and deploy them from a neighboring ship. The third crew resolves the lair at the end of the turn. Participants earn mission progress and a hero earns an additional advance.</p></>}
    {has('fish')&&<><h3>Fishing</h3><p>Roll for fish between ship movements. Catch an available haul with a ship beside the shoal, then deliver it to the Council of Catan.</p></>}
    {has('spices')&&<><h3>Spice trade</h3><p>Deploy a crew to a spice settlement to gain friendship and a spice cargo. Deliver spices to the Council. Friendship provides the settlement’s special benefit.</p></>}
    <p>Mission progress scores points. The leading participant also receives the mission’s bonus point.</p>
   </div>
  </section>
 </div>;
}
