import { createGame, currentPlayer, dispatch, legalActions, describeGameEvent, type GameState } from '@hexlands/engine';
import { playAiTurn } from '@hexlands/ai';
import { RESOURCE_IDS } from '@hexlands/content';

const humanId = 'p1';
const snapshot = (state: GameState, label: string) => ({ label, round: state.round, activePlayer: currentPlayer(state).name, resources: { ...state.players[0]!.resources }, victoryPoints: state.players[0]!.victoryPoints });
const trace: ReturnType<typeof snapshot>[] = [];
let state = createGame({ seed: 42851, players: [{ name: 'You', controller: 'human' }, { name: 'Rowan', controller: 'ai' }, { name: 'Ash', controller: 'ai' }, { name: 'Oak', controller: 'ai' }] });
trace.push(snapshot(state, 'before initial placement'));
let humanSettlements = 0, guard = 0;
while (state.phase === 'setup' && guard++ < 30) {
  const actor = currentPlayer(state);
  if (actor.controller === 'human') {
    const action = legalActions(state, actor.id).find(candidate => candidate.type === 'buildSettlement' || candidate.type === 'buildRoad');
    if (!action) throw new Error('Human has no legal setup placement.');
    const result = dispatch(state, action); if (!result.ok) throw new Error(result.reason); state = result.state;
    if (action.type === 'buildSettlement') { humanSettlements++; trace.push(snapshot(state, `after human initial settlement ${humanSettlements}`)); }
  } else state = playAiTurn(state, 12);
}
if (state.phase !== 'playing') throw new Error('Setup did not complete.');
trace.push(snapshot(state, 'after setup completes and starting grant'));
if (currentPlayer(state).id !== humanId) throw new Error('Seed 42851 did not start the normal round with human.');
trace.push(snapshot(state, 'beginning of first normal turn'));
state = playAiTurn(state, 12); trace.push(snapshot(state, 'end of first normal turn'));
const opponents: string[] = [];
while (currentPlayer(state).id !== humanId && state.phase === 'playing' && guard++ < 100) {
  const name = currentPlayer(state).name; state = playAiTurn(state, 12); opponents.push(name); trace.push(snapshot(state, `after ${name}'s turn`));
}
if (currentPlayer(state).id !== humanId) throw new Error('Second human turn was not reached.');
const rolls = state.events.filter(event => event.type === 'DiceRolled');
const productionEvents = state.events.filter(event => event.type === 'ResourcesProduced');
const humanLedger = state.events.filter(event => event.playerId === humanId || event.otherPlayerId === humanId).map(event => ({ round: event.round, type: event.type, description: describeGameEvent(state, event), resources: event.resources }));
const totals = Object.fromEntries(RESOURCE_IDS.map(resource => [resource, productionEvents.filter(event => event.playerId === humanId).reduce((sum, event) => sum + (event.resources?.[resource] ?? 0), 0)]));
trace.push(snapshot(state, 'beginning of second normal turn'));
console.log(JSON.stringify({ seed: 42851, rulesetVersion: state.rulesetVersion, opponents, trace, diceRolls: rolls.map(event => ({ playerId: event.playerId, dice: event.dice, roll: event.roll, round: event.round })), productionEvents: productionEvents.map(event => ({ playerId: event.playerId, resources: event.resources, round: event.round })), humanProductionTotals: totals, humanLedger }, null, 2));
