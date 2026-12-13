import { createGame, currentPlayer, dispatch } from '@hexlands/engine';
import { playAiTurn, type AiDiagnostic } from '@hexlands/ai';
import { RESOURCE_IDS, RULESET } from '@hexlands/content';

const games = Math.max(1, Number(process.argv[2] ?? 1000)), firstSeed = Number(process.argv[3] ?? 50000);
const rounds: number[] = [], winsBySeat = Array<number>(4).fill(0), scoresBySeat = Array<number>(4).fill(0), startingSeatGames = Array<number>(4).fill(0), winsByStartingPosition = Array<number>(4).fill(0);
const zeroResourceCounts: Record<string, number> = {}, productionByResource: Record<string, number> = {};
const stalledSeeds: number[] = [], structures = { roads: 0, settlements: 0, cities: 0 }, diagnostics: Record<AiDiagnostic, number> = { invalidAction: 0, actionLimit: 0, expansionRoad: 0, objectiveCompleted: 0 };
let stalled = 0, won = 0;
for (let gameIndex = 0; gameIndex < games; gameIndex++) {
  const players = Array.from({ length: 4 }, (_, seat) => ({ name: `AI ${seat + 1}`, controller: 'ai' as const, strategy: 'balanced' })), startingPlayerIndex = gameIndex % 4;
  startingSeatGames[startingPlayerIndex]++;
  let state = createGame({ seed: firstSeed + gameIndex, players, startingPlayerIndex }), turns = 0;
  const turnLimit = 5000;
  while (state.phase !== 'finished' && turns++ < turnLimit) state = playAiTurn(state, 12, event => diagnostics[event]++);
  const winner = state.players.find(player => player.id === state.winnerId);
  if (winner) { won++; const seat = state.players.indexOf(winner); winsBySeat[seat]++; winsByStartingPosition[(seat - startingPlayerIndex + 4) % 4]++; }
  else { stalled++; stalledSeeds.push(state.seed); }
  rounds.push(state.round);
  state.players.forEach((player, seat) => { scoresBySeat[seat] += player.victoryPoints; for (const resource of RESOURCE_IDS) if (player.resources[resource] === 0) zeroResourceCounts[resource] = (zeroResourceCounts[resource] ?? 0) + 1; });
  for (const event of state.events) {
    if (event.type === 'ResourcesProduced') for (const [resource, amount] of Object.entries(event.resources ?? {})) productionByResource[resource] = (productionByResource[resource] ?? 0) + (amount ?? 0);
    if (event.type === 'RoadConstructed') structures.roads++;
    if (event.type === 'SettlementConstructed') structures.settlements++;
    if (event.type === 'SettlementUpgraded') structures.cities++;
  }
  if ((gameIndex + 1) % 100 === 0) process.stderr.write(`Simulated ${gameIndex + 1}/${games} games\n`);
}
const sorted = [...rounds].sort((a, b) => a - b), roundTotal = rounds.reduce((sum, round) => sum + round, 0), denominator = Math.max(1, games);
const averaged = (values: Record<string, number>) => Object.fromEntries(Object.entries(values).map(([key, value]) => [key, Number((value / denominator).toFixed(2))]));
console.log(JSON.stringify({ games, seedRange: [firstSeed, firstSeed + games - 1], rulesetVersion: RULESET.version, startingSeatGames: Object.fromEntries(startingSeatGames.map((count, seat) => [`Seat ${seat + 1}`, count])), completed: games - stalled, stalled, stalledSeeds, wins: won, winRate: Number((100 * won / denominator).toFixed(2)), winsBySeat: Object.fromEntries(winsBySeat.map((count, seat) => [`Seat ${seat + 1}`, count])), winsByStartingPosition: Object.fromEntries(winsByStartingPosition.map((count, position) => [`Position ${position + 1}`, count])), rounds: { min: sorted[0], median: sorted[Math.floor(sorted.length / 2)], average: Number((roundTotal / denominator).toFixed(2)), max: sorted.at(-1) }, averagePointsBySeat: scoresBySeat.map(points => Number((points / denominator).toFixed(2))), zeroResourceInventories: zeroResourceCounts, productionByResource, structures: { total: structures, averagePerGame: averaged(structures) }, aiDiagnostics: diagnostics }, null, 2));
