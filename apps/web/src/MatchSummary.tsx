import type {GameState} from '@hexlands/engine';
import {RESOURCE_IDS} from '@hexlands/content';
export function MatchSummary({game}:{game:GameState}){
 const winner=game.players.find(p=>p.id===game.winnerId);
 if(!winner)return null;
 const structures=Object.values(game.structures).filter(s=>s.ownerId===winner.id);
 const villages=structures.filter(s=>s.level===1).length,cities=structures.filter(s=>s.level===2).length;
 const production=game.events.filter(e=>e.type==='ResourcesProduced'&&e.playerId===winner.id).reduce((n,e)=>n+RESOURCE_IDS.reduce((a,r)=>a+(e.resources?.[r]??0),0),0);
 return <section className="match-summary" aria-label="Winner statistics"><h3>Match summary</h3><dl>
  <div><dt>Rounds</dt><dd>{game.round}</dd></div><div><dt>Turns</dt><dd>{game.turnCount}</dd></div>
  <div><dt>Villages / cities</dt><dd>{villages} / {cities}</dd></div><div><dt>Resources produced</dt><dd>{production}</dd></div>
  <div><dt>Longest road</dt><dd>{game.longestRoadOwnerId===winner.id?'Held':'—'}</dd></div>
  <div><dt>Largest army</dt><dd>{game.largestArmyOwnerId===winner.id?'Held':'—'}</dd></div>
 </dl></section>;
}
