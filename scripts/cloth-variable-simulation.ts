import {createGame} from '@hexlands/engine';
import {playAiTurn} from '@hexlands/ai';

const attempts=Math.max(1,Number(process.argv[2]??100));
const seed=Number(process.argv[3]??62000);
let completed=0,invalid=0,rounds=0;
const failures:number[]=[];
for(let i=0;i<attempts;i++){
 const count=3+i%2;
 let state=createGame({seed:seed+i,ruleset:'seafarers',seafarersPreset:'cloth',clothSetup:'variable',
  players:Array.from({length:count},(_,j)=>({name:'AI '+j,controller:'ai'}))});
 let steps=0,stalled=0;
 while(state.phase!=='finished'&&steps++<2500&&stalled<3){
  const next=playAiTurn(state,12,event=>{if(event==='invalidAction')invalid++;});
  stalled=next.commandLog.length===state.commandLog.length?stalled+1:0;
  state=next;
 }
 rounds+=state.round;
 if(state.phase==='finished')completed++;else failures.push(seed+i);
}
console.log(JSON.stringify({scenario:'cloth-variable',seed,attempts,completed,invalid,averageRounds:rounds/attempts,failures},null,2));
