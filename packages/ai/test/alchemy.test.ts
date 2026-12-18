import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch} from '@hexlands/engine';
import {HeuristicController} from '../src/index';

test('Cities & Knights AI plays Alchemy before rolling and then rolls once',()=>{
 let state=createGame({seed:50001,ruleset:'citiesKnights',players:['A','B','C'].map(name=>({name,controller:'ai'}))});
 state.phase='playing';state.turnStep='awaitRoll';state.activePlayerIndex=0;
 const player=state.players[0]!,ck=state.citiesKnights!,index=ck.decks.science.findIndex(c=>c.type==='alchemy');
 ck.hands[player.id]!.push(ck.decks.science.splice(index,1)[0]!);
 const ai=new HeuristicController(),action=ai.chooseAction(state);
 assert.equal(action.type,'playProgress');
 const result=dispatch(state,action);assert.ok(result.ok);
 if(!result.ok)return;
 state=result.state;
 assert.ok(state.citiesKnights!.forcedDice);
 assert.deepEqual(ai.chooseAction(state),{type:'rollDice',playerId:player.id});
});
