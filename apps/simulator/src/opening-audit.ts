import {createGame,currentPlayer,dispatch,legalActions,describeGameEvent,type GameState} from '@hexlands/engine';
import {playAiTurn} from '@hexlands/ai';
import {RESOURCE_IDS} from '@hexlands/content';

const snapshot=(state:GameState,label:string)=>({label,round:state.round,activePlayer:currentPlayer(state).name,resources:{...state.players[0].resources},victoryPoints:state.players[0].victoryPoints});
const trace:ReturnType<typeof snapshot>[]=[];let state=createGame({seed:42851,players:[{name:'You',controller:'human'},{name:'Rowan',controller:'ai'},{name:'Ash',controller:'ai'},{name:'Oak',controller:'ai'}]});
trace.push(snapshot(state,'before initial placement'));
let humanSettlements=0,guard=0;
while(state.phase==='setup'&&guard++<30){const actor=currentPlayer(state);if(actor.controller==='human'){
 const settlement=legalActions(state,actor.id).find(action=>action.type==='buildSettlement');if(settlement){const result=dispatch(state,settlement);if(!result.ok)throw new Error(result.reason);state=result.state;humanSettlements++;trace.push(snapshot(state,`after human initial settlement ${humanSettlements}`));continue;}
 const road=legalActions(state,actor.id).find(action=>action.type==='buildRoad');if(!road)throw new Error('Human has no legal setup road');const result=dispatch(state,road);if(!result.ok)throw new Error(result.reason);state=result.state;
 }else state=playAiTurn(state,12);
}
if(state.phase!=='playing')throw new Error('Setup did not complete.');
trace.push(snapshot(state,'after setup completes and starting grant'));
if(currentPlayer(state).controller!=='human')throw new Error('Seed 42851 did not start the normal round with human.');
trace.push(snapshot(state,'beginning of first normal turn'));
const firstEnd=dispatch(state,{type:'endTurn',playerId:currentPlayer(state).id});if(!firstEnd.ok)throw new Error(firstEnd.reason);state=firstEnd.state;trace.push(snapshot(state,'end of first normal turn'));
const opponents:string[]=[];
while(state.round===1&&state.phase==='playing'&&currentPlayer(state).controller==='ai'&&guard++<80){const name=currentPlayer(state).name;state=playAiTurn(state,12);opponents.push(name);trace.push(snapshot(state,`after ${name}'s turn`));if(state.round===2)trace.push(snapshot(state,'after round 1 production'));}
if(currentPlayer(state).controller!=='human')throw new Error('Second human turn was not reached.');
const productionEvents=state.events.filter(event=>event.type==='ResourcesProduced');
const humanLedger=state.events.filter(event=>event.playerId===state.players[0].id||event.otherPlayerId===state.players[0].id).map(event=>({round:event.round,type:event.type,description:describeGameEvent(state,event),resources:event.resources,otherResources:event.otherResources}));
const totals=Object.fromEntries(RESOURCE_IDS.map(resource=>[resource,productionEvents.filter(event=>event.playerId===state.players[0].id).reduce((sum,event)=>sum+(event.resources?.[resource]??0),0)]));
trace.push(snapshot(state,'beginning of second normal turn'));
console.log(JSON.stringify({seed:42851,rulesetVersion:state.rulesetVersion,opponents,trace,productionEvents:productionEvents.map(event=>({playerId:event.playerId,targetId:event.targetId,resources:event.resources,round:event.round})),humanProductionTotals:totals,humanLedger,credits:{settlements:Object.keys(state.productionCredits).length,entries:state.productionCredits}},null,2));
