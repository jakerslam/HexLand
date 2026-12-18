import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,replayCommands,legalActions,type GameState} from '@hexlands/engine';
import {makeStandardReplay,parseStandardReplay} from '../apps/web/src/standardReplay';

test('standard replay survives serialization and continues from a resumed baseline',()=>{
 const initial=createGame({seed:811});
 let state:GameState=initial;
 for(let i=0;i<12;i++){
  const command=legalActions(state)[0];
  if(!command)break;
  const result=dispatch(state,command);
  assert.equal(result.ok,true);
  if(result.ok)state=result.state;
 }
 assert.ok(state.commandLog.length>0);
 const replay=parseStandardReplay(JSON.stringify(makeStandardReplay(initial,state)));
 assert.deepEqual(JSON.parse(JSON.stringify(replayCommands(replay.initial,replay.commands).state)),JSON.parse(JSON.stringify(state)));
 const resumed=makeStandardReplay(state,state,true);
 assert.equal(resumed.partial,true);
 assert.equal(resumed.commands.length,0);
 assert.deepEqual(parseStandardReplay(JSON.stringify(resumed)).initial.commandLog,state.commandLog);
});

test('replay import rejects unsupported and invalid command streams',()=>{
 assert.throws(()=>parseStandardReplay('{}'));
 assert.throws(()=>parseStandardReplay('not json'));
 const initial=createGame({seed:812});
 const replay=makeStandardReplay(initial,initial);
 assert.throws(()=>parseStandardReplay(JSON.stringify({...replay,version:99})));
 assert.throws(()=>parseStandardReplay(JSON.stringify({...replay,commands:[{type:'invalid'}]})));
});
