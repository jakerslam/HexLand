import {createGame} from '@hexlands/engine';
import {playAiTurn} from '@hexlands/ai';

const attempts=Number(process.argv[2]??20),seed=Number(process.argv[3]??63000);
let completed=0,invalid=0;const failures:number[]=[];
for(let i=0;i<attempts;i++){
 let state=createGame({seed:seed+i,ruleset:'seafarers',seafarersPreset:'newWorld',newWorldPortSetup:'players',
  players:Array.from({length:3+i%2},(_,j)=>({name:'AI '+j,controller:'ai'}))});
 let stalled=0,steps=0;
 while(state.phase!=='finished'&&steps++<2500&&stalled<3){
  const next=playAiTurn(state,12,event=>{if(event==='invalidAction')invalid++;});
  stalled=next.commandLog.length===state.commandLog.length?stalled+1:0;state=next;
 }
 if(state.phase==='finished'&&state.ports.length===10)completed++;else failures.push(seed+i);
}
console.log(JSON.stringify({scenario:'new-world-player-ports',seed,attempts,completed,invalid,failures},null,2));
