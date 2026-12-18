import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,type GameCommand} from '../src/index';

test('Alchemist selects the single roll and cannot be played twice before it',()=>{
 let state=createGame({seed:32,ruleset:'citiesKnights'});
 state.phase='playing';state.turnStep='awaitRoll';
 const ck=state.citiesKnights!,deck=ck.decks.science;
 const cards=deck.filter(c=>c.type==='alchemy');
 ck.decks.science=deck.filter(c=>c.type!=='alchemy');ck.hands.p1!.push(...cards);
 const apply=(command:GameCommand)=>{const r=dispatch(state,command);assert.equal(r.ok,true);if(r.ok)state=r.state;};
 apply({type:'playProgress',playerId:'p1',cardId:cards[0]!.id,choices:{dice:[3,5]}});
 const before=structuredClone(state);
 assert.equal(dispatch(state,{type:'playProgress',playerId:'p1',cardId:cards[1]!.id,choices:{dice:[1,1]}}).ok,false);
 assert.deepEqual(state,before);
 apply({type:'rollDice',playerId:'p1'});
 assert.deepEqual(state.lastRoll,[3,5]);
 assert.equal(state.citiesKnights!.forcedDice,undefined);
});
