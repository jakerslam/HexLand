import {useDialogAccessibility} from './useDialogAccessibility';
import type {GameState} from '@hexlands/engine';
import {ManualDiagram} from './ManualDiagram';

export function TradersManual({game,onClose}:{game:GameState;onClose:()=>void}){
 const dialogRef=useDialogAccessibility(true,onClose);
 const scenario=game.rivers?'Rivers of Catan':game.merchantTrains?.variant==='caravans'?'The Caravans':game.merchantTrains?'Merchant Trains':game.fishing?'The Fishermen of Catan':game.barbarianAttack?'Barbarian Attack':'Traders & Barbarians';
 return <div className="overlay building-reference-overlay" onClick={onClose}>
  <section className="building-reference game-manual" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Traders and Barbarians manual" onClick={e=>e.stopPropagation()}>
   <header className="popup-topbar"><span>{scenario} manual</span><button onClick={onClose} aria-label="Close manual">×</button></header>
   <div className="dialog-scroll-body manual-body">
    <h2>{scenario}</h2>
    <p>Build settlements and cities, collect resources, and trade during your action phase. The scenario adds the following rules to the base game.</p>
    {game.rivers&&<><h3>Rivers and bridges</h3><p>Build along the river to earn gold. Connect both banks with bridges at marked crossing sites. Bridges count toward the longest route.</p><p>The wealthiest player gains a point and the poorest players lose two. Exchange gold for resources during your turn.</p></>}
    {game.merchantTrains?.variant==='caravans'&&<><h3>Camels and the oasis</h3><p>After building a settlement or upgrading to a city, vote at the end of your turn to place one camel. Bid wheat or wool, then negotiate a single location for each bid.</p><p>Camels extend three unbranched routes from the oasis. Buildings between two camels gain one point. Roads alongside camels count twice toward Longest Road. Reach 10 points to win.</p></>}
    {game.merchantTrains&&game.merchantTrains.variant!=='caravans'&&<><h3>Merchant trains</h3><p>Wagons extend outward from the watering hole. When players build, a vote determines the next wagon position. Bid wheat or wool to support a location.</p><p>Buildings between two wagons score an extra point. An owned road along a wagon counts twice toward the longest route. Reach 12 points to win.</p></>}
    {game.fishing&&<><h3>Fishing</h3><p>When a lake or coastal fishing ground produces, adjacent buildings collect fish tokens. Spend fish for the actions shown in the fishing panel.</p><p>Keep at most seven fish tokens. The Old Boot raises its holder’s victory requirement to 11 points. You can pass it to an eligible player.</p></>}
    {game.barbarianAttack&&<><h3>Defending the island</h3><p>Barbarians land along the coast. Recruit knights and move them to drive barbarians back. Captured barbarians contribute to your score.</p><p>Gold can buy resources. Scenario development cards provide additional ways to defend the island. Reach 12 points to win.</p></>}
    {game.tradersTrade&&<><h3>Wagons and deliveries</h3><p>Move your wagon along roads to collect commodities and deliver them to the matching destination. Roads belonging to other players and barbarian obstacles affect travel costs.</p><p>Upgrade your wagon to improve its movement and delivery rewards. Gold can pay travel costs or purchase resources. Reach 13 points to win.</p></>}
    {(game.tradersTrade||game.merchantTrains)&&<ManualDiagram kind="logistics"/>}
    <h3>Base rules</h3><p>Roll to produce resources, then trade and build. Keep settlements one intersection apart. A city produces twice as much as a settlement. Check the action panel for legal scenario moves.</p>
    <p><a href="https://www.catan.com/traders-barbarians" target="_blank" rel="noreferrer">Official Traders & Barbarians rules</a></p>
   </div>
  </section>
 </div>;
}
