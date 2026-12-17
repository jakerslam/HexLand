import {createGame} from '@hexlands/engine';
import {playAiTurn} from '@hexlands/ai';
const games=Math.max(1,Number(process.argv[2]??20)),seed=Number(process.argv[3]??50000);
const metrics:Record<string,number>={};
const increment=(key:string,n=1)=>metrics[key]=(metrics[key]??0)+n;
const results:{seed:number;players:number;round:number;winner?:string;stalled:boolean}[]=[];
for(let i=0;i<games;i++){
 const count=3+i%2;
 let state=createGame({seed:seed+i,ruleset:'citiesKnights',startingPlayerIndex:i%count,players:Array.from({length:count},(_,j)=>({name:'AI '+j,controller:'ai' as const,strategy:['beginner','balanced','strong'][(i+j)%3]}))});
 let steps=0,unchanged=0;
 while(state.phase!=='finished'&&steps++<2500&&unchanged<3){
  const next=playAiTurn(state,12);
  unchanged=next.commandLog.length===state.commandLog.length?unchanged+1:0;state=next;
 }
 for(const event of state.events){
  if(event.type==='CommodityProduced')increment('produced.'+event.commodity,event.amount??1);
  if(event.type==='CityImproved')increment('improved.'+event.track);
  if(event.type==='KnightChanged')increment('knight.'+event.action);
  if(event.type==='ProgressPlayed')increment('progress.'+event.progressType);
  if(event.type==='BarbarianAttack')increment(event.defended?'defense.success':'defense.failure');
  if(event.type==='CityWallBuilt')increment('walls');
  if(event.type==='MetropolisPlaced')increment('metropolis.'+event.track);
 }
 if(state.winnerId)increment('wins.seat'+state.players.findIndex(p=>p.id===state.winnerId));
 results.push({seed:seed+i,players:count,round:state.round,winner:state.winnerId,stalled:state.phase!=='finished'});
 console.error('Completed seed',seed+i,'round',state.round,'stalled',state.phase!=='finished');
}
console.log(JSON.stringify({games,completed:results.filter(r=>!r.stalled).length,metrics,results},null,2));
