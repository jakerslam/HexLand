import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {landscapeDetailPlacements,createLandscapeDetails} from './landscapeDetails';
import {buildingFootprintsForTile,overlapsBuildingFootprint} from './buildingFootprint';

test('landscape colonies are stable and clear of structures',()=>{
 const game=createGame({seed:42851});
 const points=landscapeDetailPlacements(game.world,game.structures,game.roads);
 assert.ok(points.length>0);
 assert.deepEqual(points,landscapeDetailPlacements(game.world,game.structures,game.roads));
 assert.equal(new Set(points.map(p=>p.id)).size,points.length);
 for(const point of points){
  const tile=game.world.tiles[point.tileId]!;
  assert.ok(!overlapsBuildingFootprint(buildingFootprintsForTile(game.world,tile,game.structures),point.x,point.y,.10));
 }
});

test('landscape details respect fog and release their instance resources',()=>{
 const game=createGame({seed:42851}),hidden=new Set(Object.keys(game.world.tiles));
 const details=createLandscapeDetails(game.world,hidden,game.structures,game.roads);
 assert.equal(details.group.children.length,0);
 details.setHidden(new Set(),game.structures,game.roads);
 assert.ok(details.group.children.length>0);
 const total=()=>details.group.children.reduce((n,c)=>n+('count' in c?Number(c.count):0),0);
 const high=total();details.setQuality('low');assert.ok(total()<high);
 details.setQuality('high');assert.equal(total(),high);
 details.dispose();
});
