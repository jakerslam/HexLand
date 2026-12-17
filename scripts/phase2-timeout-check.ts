import {readFileSync} from 'node:fs';
import {createGame} from '@hexlands/engine';
import {playAiTurn} from '@hexlands/ai';
import type {SeafarersPreset} from '@hexlands/content';
const [preset,input]=process.argv.slice(2);
if(!preset||!input)throw new Error('Provide a preset and benchmark JSON file.');
const data=JSON.parse(readFileSync(input,'utf8')) as {results:{seed:number;startingSeat:number;result:string}[]};
const results=[];
for(const r of data.results.filter(r=>r.result!=='completed')){
 let state=createGame({seed:r.seed,ruleset:'seafarers',seafarersPreset:preset as SeafarersPreset,startingPlayerIndex:r.startingSeat,
  players:Array.from({length:4},(_,i)=>({name:'AI '+(i+1),controller:'ai' as const,strategy:'balanced'}))});
 let turns=0;
 while(state.phase!=='finished'&&turns<2000){const next=playAiTurn(state,12);if(next===state)break;state=next;turns++;}
 results.push({seed:r.seed,turns,round:state.round,result:state.phase==='finished'?'completed':'timeout',points:state.players.map(p=>p.victoryPoints)});
}
console.log(JSON.stringify({preset,results},null,2));
