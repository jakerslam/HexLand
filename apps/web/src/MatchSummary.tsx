import {expeditionVictoryBreakdown,type ExpeditionState,type GameState,type Mission} from '@hexlands/engine';
import {RESOURCE_IDS,DEVELOPMENT_TRACKS,TRACK_INFO} from '@hexlands/content';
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
  {!game.citiesKnights&&!game.naval&&<div><dt>Largest army</dt><dd>{game.largestArmyOwnerId===winner.id?'Held':'—'}</dd></div>}
  {game.expansion&&<div><dt>Ships</dt><dd>{Object.values(game.expansion.ships).filter(ship=>ship.ownerId===winner.id).length}</dd></div>}
  {game.rivers&&<div><dt>Bridges</dt><dd>{Object.values(game.roads).filter(road=>road.ownerId===winner.id&&road.bridge).length}</dd></div>}
  {game.tradersTrade&&<div><dt>Deliveries</dt><dd>{game.tradersTrade.wagons[winner.id]?.delivered??0}</dd></div>}
  {game.barbarianAttack&&<div><dt>Barbarians captured</dt><dd>{game.barbarianAttack.prisoners[winner.id]??0}</dd></div>}
  {game.citiesKnights&&<>
   <div><dt>Knights</dt><dd>{Object.values(game.citiesKnights.knights).filter(knight=>knight.ownerId===winner.id).length}</dd></div>
   <div><dt>City walls</dt><dd>{game.citiesKnights.walls.filter(node=>game.structures[node]?.ownerId===winner.id).length}</dd></div>
   <div><dt>Metropolises</dt><dd>{Object.values(game.citiesKnights.metropolises).filter(m=>m.ownerId===winner.id).length}</dd></div>
   {DEVELOPMENT_TRACKS.map(track=><div key={track}><dt>{TRACK_INFO[track].label}</dt><dd>Level {game.citiesKnights!.improvements[winner.id]![track]}</dd></div>)}
  </>}
 </dl></section>;
}

const missionLabels:Record<Mission,string>={pirateLairs:'Pirate lairs',fish:'Fishing',spices:'Spice trade'};
export function ExpeditionMatchSummary({game}:{game:ExpeditionState}){
 if(!game.winnerId)return null;
 const score=expeditionVictoryBreakdown(game,game.winnerId);
 return <section className="match-summary" aria-label="Winner statistics"><h3>Match summary</h3><dl>
  <div><dt>Turns</dt><dd>{game.turnNumber}</dd></div>
  <div><dt>Settlements</dt><dd>{score.settlements} VP</dd></div>
  <div><dt>Harbors</dt><dd>{score.harbors} VP</dd></div>
  {(Object.entries(score.missions) as [Mission,number][]).map(([mission,points])=><div key={mission}><dt>{missionLabels[mission]}</dt><dd>{points} VP</dd></div>)}
 </dl></section>;
}
