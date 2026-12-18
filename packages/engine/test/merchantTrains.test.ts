import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,commandRejectionReason,wagonDestinations,wagonDecisionPlayer,resolveWagonVotes,wagonBuildingBonus,replayCommands,type GameState,type GameCommand} from '../src/index';

function run(s:GameState,c:GameCommand){
 const r=dispatch(s,c);assert.ok(r.ok,r.ok?'':r.reason);return r.state;
}
function setup(){
 let s=createGame({seed:42,ruleset:'tradersBarbarians',tradersScenario:'merchantTrains'});
 while(s.phase==='setup'){
  const playerId=s.players[s.activePlayerIndex]!.id;
  const c=s.pendingSetupSettlementNodeId
   ?Object.keys(s.world.connections).map(connectionId=>({type:'buildRoad' as const,playerId,connectionId})).find(c=>!commandRejectionReason(s,c))
   :Object.keys(s.world.nodes).map(nodeId=>({type:'buildSettlement' as const,playerId,nodeId})).find(c=>!commandRejectionReason(s,c));
  assert.ok(c);s=run(s,c);
 }
 return s;
}
test('trains start at three outward edges and never branch',()=>{
 const s=setup(),trains=s.merchantTrains!;
 assert.equal(s.robberTileId,'');assert.equal(s.world.tiles['0,0']?.terrainId,'desert');
 const initial=wagonDestinations(s.world,trains);assert.equal(initial.length,3);
 const first=initial[0]!;trains.wagons[first.edgeId]=first;
 const next=wagonDestinations(s.world,trains);
 assert.ok(next.some(w=>w.tail===first.head));
 assert.ok(next.every(w=>w.tail!==first.tail));
 const second=next.find(w=>w.tail===first.head)!;trains.wagons[second.edgeId]=second;
 assert.equal(wagonBuildingBonus(s.world,trains,first.head),1);
 assert.ok(wagonDestinations(s.world,trains).every(w=>w.tail!==first.head));
});
test('voting resolves location ties and abstentions deterministically',()=>{
 assert.deepEqual(resolveWagonVotes([{playerId:'a',wheat:2,wool:0,edgeId:'x'},{playerId:'b',wheat:1,wool:1,edgeId:'y'}],'a'),{chooserId:'a'});
 assert.deepEqual(resolveWagonVotes([{playerId:'a',wheat:1,wool:0,edgeId:'x'},{playerId:'b',wheat:2,wool:0,edgeId:'y'}],'a'),{edgeId:'y'});
 assert.deepEqual(resolveWagonVotes([],'a'),{chooserId:'a'});
});
test('end-of-turn vote pays bids, places one wagon and resumes turn; replay restores it',()=>{
 let s=setup();const initial=structuredClone(s),active=s.players[s.activePlayerIndex]!.id;
 s.turnStep='actions';initial.turnStep='actions';s.merchantTrains!.builtThisTurn=true;initial.merchantTrains!.builtThisTurn=true;
 for(const p of s.players){p.resources.wheat=2;initial.players.find(x=>x.id===p.id)!.resources.wheat=2;}
 const commands:GameCommand[]=[{type:'endTurn',playerId:active}];
 s=run(s,commands[0]!);assert.ok(s.merchantTrains!.ballot);
 const edgeId=wagonDestinations(s.world,s.merchantTrains!)[0]!.edgeId;
 const before=structuredClone(s);
 assert.equal(dispatch(s,{type:'voteWagon',playerId:active,wheat:3,wool:0,edgeId}).ok,false);assert.deepEqual(s,before);
 while(s.merchantTrains!.ballot){
  const voter=wagonDecisionPlayer(s)!;
  const c:GameCommand=s.merchantTrains!.ballot.chooserId?{type:'placeWagon',playerId:voter.id,edgeId}:{type:'voteWagon',playerId:voter.id,wheat:1,wool:0,edgeId};
  commands.push(c);s=run(s,c);
 }
 assert.equal(Object.keys(s.merchantTrains!.wagons).length,1);assert.notEqual(s.players[s.activePlayerIndex]!.id,active);
 assert.ok(s.players.every(p=>p.resources.wheat===1));
 assert.deepEqual(replayCommands(initial,commands).state,s);
});

test('bids precede negotiation and whole-bid assignment; a location majority wins',()=>{
 let s=setup();s.turnStep='actions';s.merchantTrains!.builtThisTurn=true;
 for(const p of s.players)p.resources.wheat=3;
 const initial=structuredClone(s),commands:GameCommand[]=[];
 const apply=(c:GameCommand)=>{commands.push(c);s=run(s,c);};
 apply({type:'endTurn',playerId:s.players[s.activePlayerIndex]!.id});
 const locations=wagonDestinations(s.world,s.merchantTrains!).map(d=>d.edgeId);
 for(let i=0;i<s.players.length;i++){
  const p=wagonDecisionPlayer(s)!;
  apply({type:'voteWagon',playerId:p.id,wheat:1,wool:0});
 }
 assert.equal(s.merchantTrains!.ballot!.allocating,true);
 assert.ok(s.merchantTrains!.ballot!.votes.every(v=>!v.edgeId));
 const before=structuredClone(s);
 assert.equal(dispatch(s,{type:'assignWagonVote',playerId:'invalid',edgeId:locations[0]!}).ok,false);
 assert.deepEqual(s,before);
 for(let i=0;i<s.players.length;i++){
  const p=wagonDecisionPlayer(s)!;
  apply({type:'assignWagonVote',playerId:p.id,edgeId:locations[i===0?1:0]!});
 }
 assert.ok(s.merchantTrains!.wagons[locations[0]!]);
 assert.ok(s.players.every(p=>p.resources.wheat===2));
 assert.deepEqual(replayCommands(initial,commands).state,s);
});

test('a majority bidder chooses the wagon location after all bids',()=>{
 let s=setup();s.turnStep='actions';s.merchantTrains!.builtThisTurn=true;
 for(const p of s.players)p.resources.wheat=4;
 s=run(s,{type:'endTurn',playerId:s.players[s.activePlayerIndex]!.id});
 const first=wagonDecisionPlayer(s)!.id;
 for(let i=0;i<s.players.length;i++){
  const p=wagonDecisionPlayer(s)!;
  s=run(s,{type:'voteWagon',playerId:p.id,wheat:i===0?4:1,wool:0});
 }
 assert.equal(s.merchantTrains!.ballot!.chooserId,first);
 const edgeId=wagonDestinations(s.world,s.merchantTrains!)[1]!.edgeId;
 s=run(s,{type:'placeWagon',playerId:first,edgeId});
 assert.ok(s.merchantTrains!.wagons[edgeId]);
});

test('Caravans is a distinct scenario with an initially absent robber and camel ballot',()=>{
 const s=createGame({seed:42,ruleset:'tradersBarbarians',tradersScenario:'caravans'});
 assert.equal(s.rulesetId,'hexland-caravans');
 assert.equal(s.merchantTrains?.variant,'caravans');
 assert.equal(s.robberTileId,'');
 assert.equal(s.world.tiles[s.merchantTrains!.wateringHoleId]?.terrainId,'desert');
 assert.equal(wagonDestinations(s.world,s.merchantTrains!).length,3);
 assert.equal(createGame({seed:42,ruleset:'tradersBarbarians',tradersScenario:'merchantTrains'}).merchantTrains?.variant,undefined);
});
