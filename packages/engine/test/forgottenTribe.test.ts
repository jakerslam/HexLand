import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,forgottenPortOptions,bankTradeRatioForPlayer,seafarersVictoryTarget,type GameState} from '../src/index';
import {collectForgottenReward,FORGOTTEN_MAIN} from '../src/forgottenTribe';

test('Forgotten Tribe has seeded island, constrained numbers and collectible supplies',()=>{
 for(let seed=0;seed<30;seed++){
  const g=createGame({seed,ruleset:'seafarers',seafarersPreset:'forgottenTribe'}),f=g.forgotten!;
  assert.equal(seafarersVictoryTarget(g),13);assert.equal(FORGOTTEN_MAIN.length,18);
  assert.equal(f.vpEdges.length,8);assert.equal(Object.keys(f.cardEdges).length,4);assert.equal(f.portTokens.length,6);
  assert.equal(g.developmentDeck.length,21);assert.equal(g.world.tiles[g.expansion!.pirateTileId]?.terrainId,'lake');
  for(const id of ['2,0','2,1','1,2'])assert.ok(![5,6,8,9].includes(g.world.tiles[id]!.numberToken!));
  assert.deepEqual(createGame({seed,ruleset:'seafarers',seafarersPreset:'forgottenTribe'}).world,g.world);
 }
});
test('ship construction collects each token only once and ports can be placed beside owned cities',()=>{
 const g=createGame({seed:14,ruleset:'seafarers',seafarersPreset:'forgottenTribe'});
 g.phase='playing';g.turnStep='actions';
 const f=g.forgotten!,edgeId=f.vpEdges[0]!,edge=g.world.connections[edgeId]!,node=edge.fromNodeId;
 g.structures[node]={id:'test',nodeId:node,ownerId:'p1',level:1};
 g.players[0]!.resources.wood=1;g.players[0]!.resources.wool=1;
 const result=dispatch(g,{type:'buildShip',playerId:'p1',connectionId:edgeId});
 assert.ok(result.ok,result.ok?'':result.reason);
 if(!result.ok)return;
 assert.equal(result.state.forgotten!.points.p1,1);assert.equal(g.forgotten!.points.p1,undefined);
 assert.equal(collectForgottenReward(result.state,edgeId,'p1'),undefined);
 const cardEdge=Object.keys(f.cardEdges)[0]!;
 const before=result.state.players[0]!.developmentCards.length;
 assert.equal(collectForgottenReward(result.state,cardEdge,'p1'),'card');
 assert.equal(result.state.players[0]!.developmentCards.length,before+1);
 const port=f.portTokens[0]!;
 const portEdge=g.world.connections[port.connectionId]!;
 const s:GameState=structuredClone(result.state);
 s.structures[portEdge.fromNodeId]={id:'port-city',nodeId:portEdge.fromNodeId,ownerId:'p1',level:1};
 assert.equal(collectForgottenReward(s,port.connectionId,'p1'),'port');
 const options=forgottenPortOptions(s,'p1',port.id);assert.ok(options.length);
 const placed=dispatch(s,{type:'placeForgottenPort',playerId:'p1',portId:port.id,connectionId:options[0]!});
 assert.ok(placed.ok,placed.ok?'':placed.reason);
 if(placed.ok){assert.equal(placed.state.forgotten!.heldPorts.p1!.length,0);assert.ok(placed.state.ports.some(p=>p.id===port.id));}
});
