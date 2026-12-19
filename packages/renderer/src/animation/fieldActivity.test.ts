import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {advanceFieldActivity,fieldActivityTarget,nearOtherTileCenter} from './fieldActivity';

test('blocked fields retain one resting worker and concealed fields reveal none',()=>{
 assert.equal(fieldActivityTarget(false,2,false,false),1);
 assert.equal(fieldActivityTarget(true,0,false,false),1);
 assert.equal(fieldActivityTarget(true,1,false,false),0);
 assert.equal(fieldActivityTarget(true,1,true,false),1);
 for(const blocked of [false,true])for(const commuting of [false,true])
  assert.equal(fieldActivityTarget(blocked,0,commuting,true),0);
});

test('field activity settles smoothly and supports immediate reduced-motion changes',()=>{
 const faded=advanceFieldActivity(1,0,.1,false);
 assert.ok(faded>0&&faded<1);
 assert.ok(advanceFieldActivity(faded,0,.1,false)<faded);
 assert.ok(advanceFieldActivity(faded,1,.1,false)>faded);
 assert.equal(advanceFieldActivity(1,0,0,true),0);
 assert.equal(advanceFieldActivity(0,1,0,true),1);
});

test('nearest-hex field checks match the full board scan, including map edges',()=>{
 const world=createGame({seed:42851}).world,tiles=Object.values(world.tiles);
 for(const home of tiles)for(let i=0;i<80;i++){
  const x=1.5*home.q+Math.cos(i*2.39996)*i/35;
  const y=Math.sqrt(3)*(home.r+home.q/2)+Math.sin(i*2.39996)*i/35;
  const expected=tiles.some(tile=>tile.id!==home.id&&Math.hypot(x-1.5*tile.q,y-Math.sqrt(3)*(tile.r+tile.q/2))<.48);
  assert.equal(nearOtherTileCenter(world,home.id,x,y),expected);
 }
});
