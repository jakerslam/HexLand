import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,type GameState,type GameCommand} from '../src/index';

function apply(state:GameState,command:GameCommand){
 const result=dispatch(state,command);
 assert.ok(result.ok,result.ok?'':result.reason);
 return result.state;
}

test('progress overflow waits for the active player but pauses play for other players',()=>{
 let rolled:GameState|undefined;
 for(let seed=0;seed<100&&!rolled;seed++){
  const state=createGame({seed,ruleset:'citiesKnights'});
  state.phase='playing';state.turnStep='awaitRoll';
  const ck=state.citiesKnights!;
  ck.forcedDice=[1,1];
  for(const id of ['p1','p2']){
   for(const track of ['trade','politics','science'] as const)ck.improvements[id]![track]=1;
   for(let i=0;i<4;i++){
    const card=ck.decks.trade.find(c=>c.type!=='printing'&&c.type!=='constitution');
    assert.ok(card);
    ck.decks.trade.splice(ck.decks.trade.indexOf(card),1);
    ck.hands[id]!.push(card);
   }
  }
  const result=dispatch(state,{type:'rollDice',playerId:'p1'});
  assert.ok(result.ok);
  if(result.state.citiesKnights!.decisions[0]?.kind==='progressDiscard')rolled=result.state;
 }
 assert.ok(rolled);
 let state=rolled;
 const ck=state.citiesKnights!;
 assert.equal(ck.hands.p1!.length,5);
 assert.equal(ck.hands.p2!.length,5);
 assert.equal(ck.decisions[0]?.playerId,'p2');
 assert.equal(dispatch(state,{type:'endTurn',playerId:'p1'}).ok,false);
 const card=ck.hands.p2![0]!;
 state=apply(state,{type:'discardProgress',playerId:'p2',cardId:card.id});
 assert.equal(state.citiesKnights!.hands.p2!.length,4);
 assert.equal(state.citiesKnights!.hands.p1!.length,5);
 assert.equal(state.citiesKnights!.decisions.length,0);
 assert.equal(dispatch(state,{type:'endTurn',playerId:'p1'}).ok,false);
 state=apply(state,{type:'discardProgress',playerId:'p1',cardId:state.citiesKnights!.hands.p1![0]!.id});
 assert.equal(state.citiesKnights!.hands.p1!.length,4);
 assert.equal(dispatch(state,{type:'endTurn',playerId:'p1'}).ok,true);
});

test('a victory progress card drawn as a defender reward is revealed immediately and never enters the hand',()=>{
 const initial=createGame({seed:41,ruleset:'citiesKnights'});
 initial.phase='playing';initial.turnStep='actions';
 const ck=initial.citiesKnights!;
 const deck=ck.decks.science,index=deck.findIndex(card=>card.type==='printing');
 assert.ok(index>=0);
 const [victory]=deck.splice(index,1);deck.unshift(victory!);
 ck.decisions.push({kind:'reward',playerId:'p2',tracks:['trade','politics','science']});
 const state=apply(initial,{type:'chooseReward',playerId:'p2',track:'science'});
 assert.equal(state.citiesKnights!.victoryCards.p2,1);
 assert.equal(state.citiesKnights!.hands.p2!.length,0);
 assert.equal(state.citiesKnights!.decks.science.some(card=>card.id===victory!.id),false);
 assert.equal(state.players[1]!.victoryPoints,1);
 assert.equal(state.citiesKnights!.decisions.length,0);
});
