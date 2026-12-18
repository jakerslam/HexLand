import test from 'node:test';
import assert from 'node:assert/strict';
import {pickConnectionAt,pickNodeAt} from './picking';

test('connection picking follows curved paths and rejects ambiguous junctions',()=>{
 const edges=[
  {id:'a',from:{x:0,y:0},to:{x:100,y:0},path:[{x:0,y:0},{x:50,y:20},{x:100,y:0}]},
  {id:'b',from:{x:0,y:0},to:{x:0,y:100}}
 ];
 assert.equal(pickConnectionAt({x:50,y:22},edges,24),'a');
 assert.equal(pickConnectionAt({x:0,y:0},edges,34,2),null);
 assert.equal(pickConnectionAt({x:50,y:48},edges,24),null);
});
test('node picking stays unambiguous',()=>{
 assert.equal(pickNodeAt({x:5,y:0},[{id:'a',point:{x:0,y:0}},{id:'b',point:{x:10,y:0}}],24),null);
});
