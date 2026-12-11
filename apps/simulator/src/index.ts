import{createGame,currentPlayer,dispatch}from'@hexlands/engine';import{playAiTurn}from'@hexlands/ai';import{RULESET}from'@hexlands/content';
const games=Math.max(1,Number(process.argv[2]??1000)),firstSeed=Number(process.argv[3]??42851),roundCounts:number[]=[],winsBySeat=Array<number>(4).fill(0),scoresBySeat=Array<number>(4).fill(0),startingSeatGames=Array<number>(4).fill(0),bottlenecks:Record<string,number>={},roundLimitGames:number[]=[];let draws=0,stalled=0;
for(let i=0;i<games;i++){
 const players=Array.from({length:4},(_,n)=>({name:`AI ${n+1}`,controller:'ai' as const,strategy:'balanced'})),startingSeat=i%players.length;startingSeatGames[startingSeat]++;let state=createGame({seed:firstSeed+i,radius:2,players,startingPlayerIndex:startingSeat}),guard=0;
 // Allow up to fifteen action batches per seat per round, plus setup turns.
 const guardLimit=RULESET.victory.maximumRounds*4*15+16;
 while(state.phase!=='finished'&&guard++<guardLimit){const player=currentPlayer(state);if(player.controller==='ai')state=playAiTurn(state,12);else{const r=dispatch(state,{type:'endTurn',playerId:player.id});if(r.ok)state=r.state;}}
 const winner=state.players.find(p=>p.id===state.winnerId);if(winner)winsBySeat[state.players.indexOf(winner)]++;else if(state.phase!=='finished'){stalled++;roundLimitGames.push(state.seed);}else draws++;
 roundCounts.push(state.round);state.players.forEach((p,seat)=>{scoresBySeat[seat]+=p.victoryPoints;for(const resource of ['wood','brick','ore','wheat','wool','water'] as const)if(p.resources[resource]===0)bottlenecks[resource]=(bottlenecks[resource]??0)+1;});
 if((i+1)%100===0)process.stderr.write(`Simulated ${i+1}/${games} games\n`);
}
const sorted=[...roundCounts].sort((a,b)=>a-b),sum=roundCounts.reduce((a,b)=>a+b,0);
console.log(JSON.stringify({games,seedRange:[firstSeed,firstSeed+games-1],startingSeatGames:Object.fromEntries(startingSeatGames.map((n,i)=>[`Seat ${i+1}`,n])),completed:games-stalled,stalled,draws,winsBySeat:Object.fromEntries(winsBySeat.map((n,i)=>[`Seat ${i+1}`,n])),winRateBySeat:Object.fromEntries(winsBySeat.map((n,i)=>[`Seat ${i+1}`,Number((100*n/games).toFixed(1))])),rounds:{min:sorted[0],median:sorted[Math.floor(sorted.length/2)],average:Number((sum/games).toFixed(1)),max:sorted.at(-1)},averagePointsBySeat:scoresBySeat.map(n=>Number((n/games).toFixed(2))),zeroResourceCounts:bottlenecks,stalledSeeds:roundLimitGames.slice(0,25)},null,2));
