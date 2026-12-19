import test from 'node:test';
import assert from 'node:assert/strict';
import {geographyPreset} from '@hexlands/world';
import {createGame,legalActions,dispatch,createExplorationScenario,replayExpedition,explorationView} from './index';

test('geography leaves standard game rules and initial legal actions unchanged',()=>{
 const options=[{}, {ruleset:'seafarers' as const}, {ruleset:'citiesKnights' as const},
  {ruleset:'tradersBarbarians' as const,tradersScenario:'rivers' as const},
  {ruleset:'tradersBarbarians' as const,tradersScenario:'caravans' as const}];
 for(const opt of options){
  const original=createGame({seed:81,...opt}),layered=createGame({seed:81,...opt,geographyConfig:geographyPreset('mountainous')});
  assert.deepEqual(layered.world.tiles,original.world.tiles);
  assert.deepEqual(layered.world.nodes,original.world.nodes);
  assert.deepEqual(layered.world.connections,original.world.connections);
  assert.deepEqual(legalActions(layered),legalActions(original));
  const first=legalActions(original)[0];
  if(first){const a=dispatch(original,first),b=dispatch(layered,first);assert.equal(a.ok,b.ok);}
  assert.deepEqual(JSON.parse(JSON.stringify(layered)).world.geographicalLayers.config,geographyPreset('mountainous'));
 }
});
test('expedition geography survives replay and does not disclose concealed terrain',()=>{
 const config=geographyPreset('coastal'),state=createExplorationScenario('landHo',41,['p1','p2'],undefined,config);
 const view=explorationView(state,'p1');
 assert.equal('concealed' in view.board,false);
 assert.deepEqual(replayExpedition({scenario:'landHo',seed:41,players:state.players,commands:[],geographyConfig:config}),state);
});
