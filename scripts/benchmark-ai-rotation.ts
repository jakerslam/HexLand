import {createGame} from '@hexlands/engine';
import {playAiTurn} from '@hexlands/ai';
const seed=Number(process.argv[2]??42851),strategies=['beginner','standard','strong','standard'];
const results=[];
for(let rotation=0;rotation<4;rotation++){
 const seats=strategies.map((_,seat)=>strategies[(seat+rotation)%4]!);
 let game=createGame({seed,startingPlayerIndex:0,players:seats.map((strategy,index)=>({name:'Seat '+(index+1),controller:'ai',strategy}))});
 for(let step=0;step<1600&&game.phase!=='finished';step++)game=playAiTurn(game,12);
 results.push({rotation,seats,phase:game.phase,round:game.round,turns:game.turnCount,winner:game.winnerId,winnerStrategy:game.players.find(p=>p.id===game.winnerId)?.strategy,points:game.players.map(p=>p.victoryPoints)});
}
console.log(JSON.stringify({seed,results},null,2));
