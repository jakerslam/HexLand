import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,legalActions,replayCommands,type GameCommand,type GameState} from './index';
function withoutBinding(state:GameState):GameState {
 const copy=structuredClone(state);delete copy.world.sphericalRegion;return copy;
}
test('Cities & Knights retains canonical rules, commands, saves and replay on a spherical region',()=>{
 const flat=createGame({seed:123,ruleset:'citiesKnights'});
 const initial=createGame({seed:123,ruleset:'citiesKnights',sphericalWorld:{seed:456,resolution:3,radiusMeters:2500000}});
 assert.ok(initial.citiesKnights);
 assert.equal(Object.keys(initial.world.sphericalRegion!.tileToCell).length,19);
 assert.deepEqual(withoutBinding(initial),flat);
 let a=initial,b=flat;const commands:GameCommand[]=[];
 for(let i=0;i<16;i++){
  assert.deepEqual(legalActions(a),legalActions(b));
  const command=legalActions(a)[0];if(!command)break;
  const ra=dispatch(a,command),rb=dispatch(b,command);
  assert.ok(ra.ok&&rb.ok);commands.push(command);a=ra.state;b=rb.state;
  assert.deepEqual(withoutBinding(a),b);
 }
 const restored=JSON.parse(JSON.stringify(initial)) as GameState;
 assert.deepEqual(JSON.parse(JSON.stringify(replayCommands(restored,commands).state)),JSON.parse(JSON.stringify(a)));
});
import {supportsSphericalStandardMode} from './index';
test('compatible maritime and transport scenarios retain their authoritative setup',()=>{
 for(const options of [
  ...(['newShores','fourIslands','throughDesert','fogIslands','officialWonders','cloth','pirate','integrated','maritime','exploration','wonders','forgottenTribe','newWorld','custom'] as const).map(seafarersPreset=>({ruleset:'seafarers' as const,seafarersPreset})),
  ...(['rivers','merchantTrains','caravans','fishing','barbarianAttack','tradersTrade'] as const).map(tradersScenario=>({ruleset:'tradersBarbarians' as const,tradersScenario}))
 ]){
  const flat=createGame({seed:123,...options});
  const bound=createGame({seed:123,...options,sphericalWorld:{seed:456,resolution:4,radiusMeters:1000000}});
  assert.ok(bound.world.sphericalRegion);
  assert.deepEqual(withoutBinding(bound),flat);
  assert.deepEqual(legalActions(bound),legalActions(flat));
 }
 assert.equal(supportsSphericalStandardMode('seafarers','newWorld'),true);
 assert.equal(supportsSphericalStandardMode('explorersPirates'),true);
 assert.throws(()=>createGame({ruleset:'seafarers',seafarersPreset:'newWorld',sphericalWorld:{seed:1,resolution:3,radiusMeters:1,centerCellId:'s:3:0'}}));
});
