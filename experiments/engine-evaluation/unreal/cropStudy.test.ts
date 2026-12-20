import test from 'node:test';
import assert from 'node:assert/strict';
import {createWheatStudyGeometry} from './cropStudy';

test('near-view wheat has finite colored triangles within the crop envelope',()=>{
 const g=createWheatStudyGeometry(),p=g.getAttribute('position'),c=g.getAttribute('color');
 assert.equal(p.count,c.count);
 assert.equal(p.count%3,0);
 assert.ok(p.count>300);
 for(let i=0;i<p.count;i++){
  assert.ok(Number.isFinite(p.getX(i))&&Number.isFinite(p.getY(i))&&Number.isFinite(p.getZ(i)));
  assert.ok(Math.abs(p.getX(i))<.13&&Math.abs(p.getY(i))<.04);
  assert.ok(p.getZ(i)>=0&&p.getZ(i)<.35);
  assert.ok(c.getX(i)>=0&&c.getX(i)<=1);
 }
 g.dispose();
});
