import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,legalActions,replayCommands,type GameCommand} from './index';
test('Classic spherical binding preserves legal actions, saves and replay',()=>{
 const flat=createGame({seed:123}),initial=createGame({seed:123,sphericalWorld:{seed:456,resolution:3,radiusMeters:1000000}});
 assert.equal(Object.keys(initial.world.sphericalRegion!.tileToCell).length,19);
 assert.deepEqual(initial.world.tiles,flat.world.tiles);
 assert.deepEqual(legalActions(initial),legalActions(flat));
 let state=initial;const commands:GameCommand[]=[];
 for(let i=0;i<12;i++){
  const command=legalActions(state)[0];assert.ok(command);
  const result=dispatch(state,command);assert.ok(result.ok);commands.push(command);state=result.state;
 }
 assert.deepEqual(JSON.parse(JSON.stringify(replayCommands(JSON.parse(JSON.stringify(initial)),commands).state)),JSON.parse(JSON.stringify(state)));
 assert.deepEqual(JSON.parse(JSON.stringify(state)).world.sphericalRegion,initial.world.sphericalRegion);
 assert.throws(()=>createGame({ruleset:'seafarers',sphericalWorld:{seed:1,resolution:3,radiusMeters:-1}}));
 assert.throws(()=>createGame({sphericalWorld:{seed:1,resolution:1,radiusMeters:1}}));
});
