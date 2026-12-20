import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld} from '../../../packages/world/src/index';
import {coastalWaterSurface} from './nativeCoastalWater';

test('coastal study is deterministic, bounded and leaves the world unchanged',()=>{
 const world=generateWorld(123,2,{terrainCounts:{forest:4,farmland:4,pasture:4,clay:3,mountain:3,desert:1},productivityWeights:{5:1}});
 const before=JSON.stringify(world),bounds={x:0,y:0,extentX:4,extentY:5};
 const surface=coastalWaterSurface(world,bounds,64);
 assert.deepEqual(surface,coastalWaterSurface(world,bounds,64));
 assert.equal(surface.vertices.length,65**2);
 assert.equal(surface.colors.length,surface.vertices.length);
 assert.equal(surface.triangles.length,64**2*2);
 assert.ok(surface.colors.every(c=>c.every(v=>v>=0&&v<=1&&Number.isFinite(v))));
 assert.ok(new Set(surface.colors.map(c=>c.join(','))).size>10);
 assert.deepEqual(surface.colors[0],surface.colors.at(-1));
 assert.equal(JSON.stringify(world),before);
 assert.throws(()=>coastalWaterSurface(world,bounds,0));
});
