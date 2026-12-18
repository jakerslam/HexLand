import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,progressOptions,citiesDecisionActions,replayCommands,type GameState,type GameCommand} from '../src/index';

function apply(s:GameState,c:GameCommand){
 const result=dispatch(s,c);if(!result.ok)throw Error(result.reason);return result.state;
}
test('Espionage reveals card choices only after committing the card',()=>{
 const initial=createGame({seed:12,ruleset:'citiesKnights'});
 initial.phase='playing';initial.turnStep='actions';
 const ck=initial.citiesKnights!,deck=ck.decks.politics;
 const index=deck.findIndex(c=>c.type==='espionage'),card=deck.splice(index,1)[0]!;
 ck.hands.p1!.push(card);
 const a=ck.decks.trade.pop()!,b=ck.decks.science.pop()!;
 ck.hands.p2!.push(a,b);
 const options=progressOptions(initial,'p1',card);
 assert.equal(options.length,1);
 const command=options[0]!;
 assert.equal(command.type,'playProgress');
 if(command.type!=='playProgress')throw Error('Missing progress command');
 assert.deepEqual(command.choices,{targetPlayerId:'p2'});
 assert.deepEqual(citiesDecisionActions(initial,'p1'),[]);
 let state=apply(initial,command);
 assert.equal(state.citiesKnights!.hands.p1!.some(c=>c.id===card.id),false);
 assert.equal(state.citiesKnights!.decisions[0]?.kind,'espionage');
 assert.deepEqual(citiesDecisionActions(state,'p2'),[]);
 const choices=citiesDecisionActions(state,'p1');
 assert.equal(choices.length,3);
 const snapshot=structuredClone(state);
 assert.equal(dispatch(state,{type:'chooseEspionage',playerId:'p2',cardId:a.id}).ok,false);
 assert.equal(dispatch(state,{type:'chooseEspionage',playerId:'p1',cardId:'missing'}).ok,false);
 assert.deepEqual(state,snapshot);
 state=apply(state,{type:'chooseEspionage',playerId:'p1',cardId:b.id});
 assert.ok(state.citiesKnights!.hands.p1!.some(c=>c.id===b.id));
 assert.deepEqual(replayCommands(initial,state.commandLog).state,state);
});

test('Espionage may be declined after inspection without transferring a card',()=>{
 const initial=createGame({seed:12,ruleset:'citiesKnights'});
 initial.phase='playing';initial.turnStep='actions';
 const ck=initial.citiesKnights!,deck=ck.decks.politics;
 const card=deck.splice(deck.findIndex(c=>c.type==='espionage'),1)[0]!;
 ck.hands.p1!.push(card);ck.hands.p2!.push(ck.decks.trade.pop()!);
 let state=apply(initial,{type:'playProgress',playerId:'p1',cardId:card.id,choices:{targetPlayerId:'p2'}});
 const target=structuredClone(state.citiesKnights!.hands.p2);
 state=apply(state,{type:'chooseEspionage',playerId:'p1'});
 assert.deepEqual(state.citiesKnights!.hands.p2,target);
 assert.equal(state.citiesKnights!.decisions.length,0);
 assert.deepEqual(replayCommands(initial,state.commandLog).state,state);
});
