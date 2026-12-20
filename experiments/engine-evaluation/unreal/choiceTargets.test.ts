import test from 'node:test';
import assert from 'node:assert/strict';
import {createStandardMap,standardWorld} from './standardMaps';
import {choiceTarget} from './choiceTargets';
import {projectRegionalPoint} from './regionalProjection';

test('native action targets follow the public graph on flat and spherical boards',()=>{
 for(const binding of ['flat','spherical'] as const){
  const map=createStandardMap({mode:'explorersPirates',scenario:'landHo',seed:123,radius:3,geography:'legacy',binding});
  const world=standardWorld(map),node=Object.values(world.nodes)[0]!,edge=Object.values(world.connections)[0]!;
  const n=choiceTarget(world,{type:'deploySettler',nodeId:node.id,shipId:'s'});
  assert.ok(n);
  assert.deepEqual([n.x,n.y,n.z],projectRegionalPoint(world,node.x,node.y,
   // Recover the unprojected height through the flat target for this fixture.
   choiceTarget({...world,sphericalRegion:undefined},{nodeId:node.id})!.z));
  assert.ok(choiceTarget(world,{type:'move',routeId:edge.id}));
  assert.equal(choiceTarget(world,{type:'tradeResource',give:'wood'}),undefined);
  assert.equal(choiceTarget(world,{type:'move',routeId:'missing'}),undefined);
 }
});
