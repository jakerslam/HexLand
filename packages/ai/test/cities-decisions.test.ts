import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch} from '@hexlands/engine';
import {HeuristicController,resolveAiCitiesDecisions} from '../src/index';

function fixture(){
 const state=createGame({seed:50412,ruleset:'citiesKnights',players:['A','B','C'].map(name=>({name,controller:'ai'}))});
 state.phase='playing';state.turnStep='actions';state.activePlayerIndex=0;return state;
}
test('AI places its strongest available Treason knight instead of declining',()=>{
 const state=fixture(),id=state.players[0]!.id,ck=state.citiesKnights!;
 const nodeId=Object.values(state.world.nodes).find(n=>n.buildable)!.id;
 ck.decisions.push({kind:'treasonPlace',playerId:id,strength:3,active:true,nodes:[nodeId]});
 const command=new HeuristicController().chooseAction(state);
 assert.deepEqual(command,{type:'treasonPlace',playerId:id,nodeId,strength:3});
 const resolved=resolveAiCitiesDecisions(state);
 assert.equal(resolved.citiesKnights!.decisions.length,0);
 assert.equal(Object.values(resolved.citiesKnights!.knights)[0]?.strength,3);
});
test('AI selects a useful reward track and preserves scarce goods when possible',()=>{
 const state=fixture(),id=state.players[0]!.id,ck=state.citiesKnights!;
 ck.improvements[id]!.science=3;
 ck.decisions.push({kind:'reward',playerId:id,tracks:['trade','politics','science']});
 const ai=new HeuristicController(),reward=ai.chooseAction(state);
 assert.deepEqual(reward,{type:'chooseReward',playerId:id,track:'science'});
 const result=dispatch(state,reward);assert.ok(result.ok);
 if(!result.ok)return;
 const next=result.state,player=next.players[0]!;
 player.resources.wood=10;player.resources.wheat=1;
 next.citiesKnights!.decisions.push({kind:'giveGoods',playerId:id,recipientId:next.players[1]!.id,amount:2,toBank:true});
 const give=ai.chooseAction(next);
 assert.equal(give.type,'giveGoods');
 if(give.type==='giveGoods'){assert.equal(give.goods.wood,2);assert.equal(give.goods.wheat,undefined);}
});
