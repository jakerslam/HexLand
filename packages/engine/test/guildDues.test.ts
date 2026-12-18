import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,progressOptions,citiesDecisionActions,replayCommands,type GameCommand,type GameState} from '../src/index';

function apply(s:GameState,c:GameCommand){
 const r=dispatch(s,c);if(!r.ok)throw Error(r.reason);return r.state;
}
test('Guild Dues commits before revealing goods and takes exactly two available cards',()=>{
 const initial=createGame({seed:23,ruleset:'citiesKnights'});
 initial.phase='playing';initial.turnStep='actions';
 const ck=initial.citiesKnights!,deck=ck.decks.trade;
 const card=deck.splice(deck.findIndex(c=>c.type==='guildDues'),1)[0]!;
 ck.hands.p1!.push(card);
 initial.players[0]!.victoryPoints=2;initial.players[1]!.victoryPoints=3;
 initial.players[1]!.resources.wood=2;ck.commodities.p2!.cloth=1;
 const options=progressOptions(initial,'p1',card);
 assert.equal(options.length,1);
 const play=options[0]!;assert.equal(play.type,'playProgress');
 if(play.type!=='playProgress')throw Error('Missing play');
 assert.deepEqual(play.choices,{targetPlayerId:'p2'});
 const state=apply(initial,play);
 assert.equal(state.citiesKnights!.decisions[0]?.kind,'guildDues');
 assert.deepEqual(citiesDecisionActions(state,'p2'),[]);
 assert.equal(dispatch(state,{type:'chooseGuildDues',playerId:'p1',goods:{cloth:2}}).ok,false);
 assert.equal(dispatch(state,{type:'chooseGuildDues',playerId:'p1',goods:{wood:1}}).ok,false);
 const next=apply(state,{type:'chooseGuildDues',playerId:'p1',goods:{wood:1,cloth:1}});
 assert.equal(next.players[0]!.resources.wood,1);
 assert.equal(next.citiesKnights!.commodities.p1!.cloth,1);
 assert.deepEqual(replayCommands(initial,next.commandLog).state,next);
});
