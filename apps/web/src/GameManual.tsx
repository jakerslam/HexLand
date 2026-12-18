import {useDialogAccessibility} from './useDialogAccessibility';
import {useState} from 'react';
import {ISLAND_CROSSING,RESOURCE_IDS,RESOURCE_INFO,RULESET,WONDERS_SCENARIO,resolveWonderBalance} from '@hexlands/content';
import {wonderDefinitions,seafarersVictoryTarget,type GameState} from '@hexlands/engine';
import {TradersManual} from './TradersManual';
import {CitiesKnightsManual} from './CitiesKnightsManual';
import {BuildingArt} from './BuildingArt';
import {ResourceIcon} from './ResourceIcon';
import {ResourceCost} from './ConstructionCards';
import {ManualDiagram} from './ManualDiagram';

type Section='start'|'turns'|'build'|'trade'|'cards'|'victory'|'sea'|'reference';
const sections:{id:Section;label:string}[]=[
 {id:'start',label:'Getting started'},{id:'turns',label:'Turns & robber'},
 {id:'build',label:'Construction'},{id:'trade',label:'Resources & trade'},
 {id:'cards',label:'Development cards'},{id:'victory',label:'Victory'},
 {id:'sea',label:'Ships & islands'},{id:'reference',label:'References'}
];

export function GameManual({game,onClose}:{game:GameState;onClose:()=>void}){
 const dialogRef=useDialogAccessibility(!(game.rivers||game.merchantTrains||game.fishing||game.barbarianAttack||game.tradersTrade||game.citiesKnights),onClose);
 const [section,setSection]=useState<Section>('start');
 if(game.rivers||game.merchantTrains||game.fishing||game.barbarianAttack||game.tradersTrade)return <TradersManual game={game} onClose={onClose}/>;
 if(game.citiesKnights)return <CitiesKnightsManual game={game} onClose={onClose}/>;
 const sea=!!game.expansion;
 const balance=resolveWonderBalance(game.wonderBalance);
 const target=sea?seafarersVictoryTarget(game):RULESET.victory.requiredPoints;
 const available=sections.filter(item=>sea||item.id!=='sea');
 return <div className="overlay building-reference-overlay" onClick={onClose}>
  <section className="building-reference game-manual" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Game manual" onClick={event=>event.stopPropagation()}>
   <header className="popup-topbar"><span>{sea?'Seafarers':'Classic'} manual</span><button onClick={onClose} aria-label="Close manual">×</button></header>
   <nav className="manual-sections" aria-label="Manual sections">{available.map(item=><button key={item.id} aria-current={section===item.id?'page':undefined} onClick={()=>setSection(item.id)}>{item.label}</button>)}</nav>
   <div className="dialog-scroll-body manual-body" key={section}>
    {section==='start'&&<>
     <h2>{sea?'Seafarers':'Classic Catan'}</h2>
     <p>Build a connected network of settlements and roads, collect resources, and reach {target} victory points on your turn.</p>
     <h3>Opening placement</h3>
     <ManualDiagram kind="placement"/>
     <ol><li>Place a free settlement and a connected {sea?'road or ship':'road'}.</li><li>Players place in turn order, then reverse order for the second placement.</li><li>Your second settlement collects one resource from each adjacent productive tile, subject to bank supply.</li></ol>
     <p>Leave at least one empty intersection between settlements. This distance rule applies to everyone, including during setup.</p>
     {game.expansion?.preset==='newWorld'&&<p>Your first two settlements establish your own home islands. Your first settlement on each other island earns one additional victory point. Reach 12 points to win. Ports are placed automatically during setup.</p>}
     {game.expansion?.preset==='fogIslands'&&<p>You may start on either visible island. Place a road or ship beside a fogged space to reveal it. Land discoveries grant one matching resource when available.</p>}
     {game.expansion?.cloth?.official===true&&<p>Place three starting settlements and collect resources from the third. Connect ships to the eight cloth villages for cloth. Five depleted villages end the game after the current turn. You cannot settle the small islands.</p>}
     {game.forgotten&&<p>Ship onto marked edges to collect victory tokens, development cards or ports. Place collected ports beside your coastal settlements using Scenario objectives. Settlements and the robber require numbered hexes.</p>}
     {game.expansion?.preset==='throughDesert'&&<p>Start on the main island. Your first settlement in each outlined unexplored region earns two extra victory points.</p>}
    </>}
    {section==='turns'&&<>
     <h2>Turns & robber</h2><h3>Roll and collect</h3>
     <p>Roll two dice at the start of your turn. Every matching tile produces for all adjacent settlements and cities, unless blocked by the robber. Cities collect twice as much.</p>
     <h3>Rolling a seven</h3><p>Players holding more than {RULESET.economy.robberDiscardThreshold} resource cards discard half, rounded down. Move the robber to a different land tile and steal one random resource from an eligible adjacent opponent. The player who rolled also discards if over the limit.</p>
     {sea&&!game.naval&&<p>In Seafarers you may move the pirate instead and steal from an eligible adjacent ship owner.</p>}
     <h3>Action phase</h3><p>After rolling, build, trade with the bank, or play an eligible development card. Finish with Next to pass the turn.</p>
    </>}
    {section==='build'&&<>
     <h2>Construction</h2><div className="reference-cards">
     {(['road','settlement','city','developmentCard'] as const).map(kind=><article className="reference-card" key={kind}>
      <div className="reference-title">{kind==='developmentCard'?<span aria-hidden="true">▤</span>:<BuildingArt kind={kind} size={40}/>}<div><h3>{RULESET.buildings[kind].name}</h3></div></div>
      <ResourceCost cost={RULESET.construction[kind]} player={game.players[0]!} showOwned={false}/>
      <p>{RULESET.buildings[kind].function}</p>
     </article>)}</div>
     <p>Roads must connect to your network. An opposing settlement blocks continuation through its intersection. Settlements require your connected route and must obey the distance rule. Upgrade only your own settlement.</p>
     <p>Piece limits per player are {RULESET.pieces.roads} roads, {RULESET.pieces.settlements} settlements and {RULESET.pieces.cities} cities. Upgrading returns the settlement piece to your supply.</p>
    </>}
    {section==='trade'&&<>
     <h2>Resources & trade</h2><div className="manual-resources">{RESOURCE_IDS.map(resource=><span key={resource}><ResourceIcon resource={resource} size={22}/>{RESOURCE_INFO[resource].label}</span>)}</div>
     <p>Trade {RULESET.economy.bankTradeRatio} identical resources for one of another type at the bank. A settlement or city on a port improves your rate.</p>
     <p>For example, at the standard 4:1 bank rate, four wood can buy one brick.</p>
     <ul><li>Generic port · {RULESET.ports.genericRatio} of one resource for one.</li><li>Specialized port · {RULESET.ports.specificRatio} of the pictured resource for one.</li></ul>
     <p>The bank has a finite supply. If several players are owed a resource type and the bank cannot supply it, nobody receives that type. A sole recipient takes the remaining cards.</p>
     <p>During your action phase, use Trade to propose an exchange with another player. The recipient may accept, reject or counter the offer.</p>
    </>}
    {section==='cards'&&<>
     <h2>Development cards</h2><p>Buy a card with the resources shown in Construction. Action cards can usually be played from your next turn, at most one per turn. A knight may be played before rolling.</p>
     <dl className="manual-definitions"><dt>Knight</dt><dd>Move the robber or pirate and steal from an eligible opponent.</dd><dt>Road Building</dt><dd>Place up to two free connected routes.</dd><dt>Year of Plenty</dt><dd>Take two available resources from the bank.</dd><dt>Monopoly</dt><dd>Collect the chosen resource from every opponent.</dd><dt>Victory Point</dt><dd>Keep the point hidden until it wins the game.</dd></dl>
    </>}
    {section==='victory'&&<>
     <h2>Victory</h2><p>Reach {target} points on your turn to win. A settlement scores one point and a city scores two total.</p>
     {!game.naval&&<ul><li>Longest Road awards {RULESET.victory.longestRoadPoints} points for a qualifying route of at least {RULESET.victory.longestRoadLength} roads.</li><li>Largest Army awards {RULESET.victory.largestArmyPoints} points after at least {RULESET.victory.largestArmySize} knights have been played.</li><li>Victory Point cards each add one hidden point.</li></ul>}
     {game.naval&&<p>In the pirate islands variant, reclaim your fortress and reach 10 points to win. Victory Point cards count openly.</p>}
     {sea&&!game.naval&&<p>When overseas rewards are enabled, each player earns {['newWorld','officialWonders'].includes(game.expansion?.preset??'')?1:ISLAND_CROSSING.overseasFirstSettlementPoints} bonus points for their first settlement on each qualifying overseas island.</p>}
    </>}
    {section==='sea'&&sea&&<>
     <ManualDiagram kind="shipping"/>
     <h2>Ships & islands</h2><p>Seafarers adds shipping routes between islands. A ship occupies a sea or coast edge.</p><ResourceCost cost={ISLAND_CROSSING.shipCost} player={game.players[0]!} showOwned={false}/>
     <p>Start a route at your building or extend your own shipping route. Roads and ships join only at your own building. Settlements can connect to your ships and must still obey spacing.</p>
     <p>Move one open ship per turn. Ships built that turn and routes closed between owned buildings cannot be moved. The pirate blocks adjacent shipping edges.</p>
     {game.naval&&<><h3>Pirate islands variant</h3><p>Convert the closest eligible ship using a knight card, or a victory card in a four-player game. Connect to your fortress to resolve an encounter. Warships on the route must exceed the roll to reduce its defenses. A failed encounter removes ships from the end of the route. Resolving an encounter ends the turn. The fleet moves on each roll and affects adjacent settlements.</p></>}
     <p>Explore hidden islands by extending a route to reveal terrain and collect a discovery reward. Gold fields let you choose an available resource when they produce.</p>
     {game.expansion?.modules?.overseasRewards!==false&&<p>Overseas settlements earn {['newWorld','officialWonders'].includes(game.expansion?.preset??'')?1:ISLAND_CROSSING.overseasFirstSettlementPoints} bonus points on each qualifying island. Islands credited to each player are listed below.</p>}
     <ul>{game.players.map(p=><li key={p.id}>{p.name} · {game.expansion?.awardedIslands[p.id]?.length??0} overseas awards{game.expansion?.cloth&&` · ${game.expansion.cloth.holdings[p.id]??0} cloth`}</li>)}</ul>
     {game.expansion?.cloth&&<p>Connect ships to a revealed neutral village to establish cloth trade. Matching rolls produce cloth while supplies last. Every two cloth score one point.</p>}
     {game.expansion?.wonders&&<><h3>Wonders</h3><p>Claim one eligible wonder and build up to {WONDERS_SCENARIO.levels} levels. Completing it wins{balance.completedVictoryPoints?` with at least ${balance.completedVictoryPoints} points`:''}.{balance.allowLeadVictory&&` At ${balance.leadVictoryPoints} points, the sole leading wonder owner can also win.`}</p>
     <ul>{wonderDefinitions(game).map(w=>{const entry=game.expansion?.wonders?.[w.id];return <li key={w.id}>{w.name} · {entry?`${game.players.find(p=>p.id===entry.ownerId)?.name}, level ${entry.level}`:'Unclaimed'}</li>;})}</ul></>}
    </>}
    {section==='reference'&&<>
     <h2>References</h2><p>HexLand uses its own digital rules implementation. These external references describe the tabletop rules.</p>
     <ul><li><a href="https://www.catan.com/understand-catan/game-rules" target="_blank" rel="noreferrer">Official CATAN rulebooks</a></li><li><a href="https://www.catan.com/faq/catan" target="_blank" rel="noreferrer">Official base-game FAQ</a></li>
     {sea&&<li><a href="https://www.catan.com/faq/seafarers" target="_blank" rel="noreferrer">Official Seafarers FAQ</a></li>}</ul>
     <p>HexLand uses bank and port trading in Classic. Seafarers adds islands, exploration, gold fields and shipping routes.</p>
    </>}
   </div>
  </section>
 </div>;
}
