import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,type GameState} from '../src';

test('tied defenders cannot select an empty progress stack or wait for exhausted rewards',()=>{
 const initial=createGame({seed:81,ruleset:'citiesKnights'});
 initial.phase='playing';initial.turnStep='awaitRoll';
 const ck=initial.citiesKnights!;
 const nodes=Object.values(initial.world.nodes).filter(n=>n.type==='vertex'&&n.buildable);
 for(let i=0;i<3;i++){
  const node=nodes[i]!;initial.structures[node.id]={id:'s:'+node.id,nodeId:node.id,ownerId:initial.players[i]!.id,level:2};
 }
 for(let i=0;i<2;i++){
  const id='k'+i;ck.knights[id]={id,ownerId:initial.players[i]!.id,nodeId:nodes[i+3]!.id,strength:3,active:true,createdTurn:0};
 }
 ck.decks.trade=[];ck.decks.politics=[];ck.decks.science=ck.decks.science.slice(0,1);
 ck.barbarianPosition=6;
 let state:GameState|undefined;
 for(let seed=0;seed<100&&!state;seed++){
  const candidate=structuredClone(initial);candidate.randomState=seed;
  const result=dispatch(candidate,{type:'rollDice',playerId:initial.players[0]!.id});
  if(result.ok&&result.state.citiesKnights!.firstInvasion)state=result.state;
 }
 assert.ok(state);
 const first=state.citiesKnights!.decisions[0];
 assert.ok(first?.kind==='reward');assert.deepEqual(first.tracks,['science']);
 assert.equal(dispatch(state,{type:'chooseReward',playerId:first.playerId,track:'trade'}).ok,false);
 const result=dispatch(state,{type:'chooseReward',playerId:first.playerId,track:'science'});
 assert.ok(result.ok);
 assert.equal(result.state.citiesKnights!.decisions.filter(d=>d.kind==='reward').length,0);
 assert.equal(result.state.citiesKnights!.decks.science.length,0);
});
