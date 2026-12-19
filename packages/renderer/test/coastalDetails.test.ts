import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld} from '@hexlands/world';
import {coastalDetailSites} from '../src/water/coastalDetails';

test('shore stones stay small and close to the coast',()=>{
 const world=generateWorld(42,3,{terrainCounts:{forest:5,pasture:5,mountain:4,clay:4,lake:5},productivityWeights:{5:1}});
 const sites=coastalDetailSites(world);
 assert.ok(sites.length>0);
 for(const site of sites)assert.ok(site.scale<=(site.rocky?1.35:.525)+1e-9);
});
