import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld} from '@hexlands/world';
import {createFireflies} from './fireflies';

test('fireflies remain hidden in daylight and on undiscovered tiles',()=>{
 const world=generateWorld(42,2,{terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{5:1}});
 const concealed=new Set(Object.keys(world.tiles)),flies=createFireflies(world,concealed);
 const visibility=flies.points.geometry.getAttribute('visibleTile');
 assert.ok(visibility.count>0);
 for(let i=0;i<visibility.count;i++)assert.equal(visibility.getX(i),0);
 flies.setHidden(new Set());
 for(let i=0;i<visibility.count;i++)assert.equal(visibility.getX(i),1);
 flies.update(10,0,0,true);assert.equal(flies.points.visible,false);
 flies.update(10,1,0,false);assert.equal(flies.points.visible,true);
 flies.dispose();
});
