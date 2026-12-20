import test from 'node:test';
import assert from 'node:assert/strict';
import {createExplorationScenario} from '../../../packages/engine/src/index';
import {nativeMissionMarkers} from './nativeExpeditionVisuals';

test('mission markers appear only on revealed tiles and disappear for resolved lairs',()=>{
 const state=createExplorationScenario('explorersPirates',123,['p1','p2','p3']);
 const hidden=Object.keys(state.sites).find(id=>!state.board.known[id])!;
 assert.ok(hidden);
 assert.ok(!nativeMissionMarkers(state).some(m=>m.tileId===hidden));
 const site=state.sites[hidden]!;
 state.board.known[hidden]=state.board.concealed[hidden]!.tile;
 assert.ok(nativeMissionMarkers(state).some(m=>m.tileId===hidden&&m.kind===site.kind));
 state.sites[hidden]={kind:'lair',number:4,crews:[],resolved:true};
 assert.ok(!nativeMissionMarkers(state).some(m=>m.tileId===hidden));
});
