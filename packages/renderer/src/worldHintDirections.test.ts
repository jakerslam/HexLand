import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hintEdgeDirection} from './worldHintDirections';

test('only clipped hint rings receive edge arrows',()=>{
 assert.equal(hintEdgeDirection({x:400,y:250,radiusX:20,radiusY:12},800,500),null);
 const partial=hintEdgeDirection({x:794,y:250,radiusX:12,radiusY:8},800,500)!;
 assert.equal(partial.edge,'right');assert.equal(partial.x,768);assert.equal(partial.angle,0);
});
test('offscreen arrows point toward the target and remain inside the viewport',()=>{
 for(const [x,y,edge] of [[-100,250,'left'],[900,250,'right'],[400,-100,'top'],[400,600,'bottom']] as const){
  const arrow=hintEdgeDirection({x,y,radiusX:10,radiusY:10},800,500)!;
  assert.equal(arrow.edge,edge);assert.ok(arrow.x>=32&&arrow.x<=768&&arrow.y>=32&&arrow.y<=468);
  const radians=arrow.angle*Math.PI/180;
  assert.ok(Math.cos(radians)*(x-arrow.x)+Math.sin(radians)*(y-arrow.y)>0);
 }
 assert.equal(hintEdgeDirection({x:NaN,y:0,radiusX:1,radiusY:1},800,500),null);
});
