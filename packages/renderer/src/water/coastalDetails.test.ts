import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {coastalDetailSites,createCoastalDetails} from './coastalDetails';

test('shoreline detail follows the canonical coast and is deterministic',()=>{
 const world=createGame({seed:42851,ruleset:'seafarers'}).world;
 const sites=coastalDetailSites(world);
 assert.ok(sites.length>0);assert.deepEqual(sites,coastalDetailSites(world));
 assert.ok(sites.every(s=>[s.x,s.y,s.z,s.scale,s.angle].every(Number.isFinite)));
 const detail=createCoastalDetails(world);detail.update(2,()=>.03);
 detail.dispose();assert.equal(detail.group.parent,null);
});
