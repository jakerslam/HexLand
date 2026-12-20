import test from 'node:test';
import assert from 'node:assert/strict';
import {createStandardMap,standardWorld} from './standardMaps';
import {projectRegionalPoint,regionalNormal} from './regionalProjection';
import {planetPresentation} from './planetPresentation';

test('regional projection preserves elevation and leaves the logical graph unchanged',()=>{
 const options={mode:'classic' as const,scenario:'standard',seed:123,radius:3,geography:'legacy',binding:'flat' as const};
 const flat=standardWorld(createStandardMap(options));
 const sphere=standardWorld(createStandardMap({...options,binding:'spherical'}));
 assert.deepEqual(sphere.nodes,flat.nodes);
 assert.deepEqual(projectRegionalPoint(flat,4,3,2),[4,3,2]);
 const r=sphere.sphericalRegion!.radiusMeters/50;
 const [x,y,z]=projectRegionalPoint(sphere,40,30,2);
 assert.ok(Math.abs(Math.hypot(x,y,z+r)-(r+2))<1e-8);
 assert.ok(z<2);
 assert.ok(Math.abs(Math.hypot(...regionalNormal(sphere,40,30))-1)<1e-12);
});
test('planet atlas is deterministic, finite and contains valid triangles',()=>{
 const map=createStandardMap({mode:'classic',scenario:'standard',seed:123,radius:3,geography:'legacy',binding:'spherical'});
 const world=standardWorld(map),a=planetPresentation(world),b=planetPresentation(world);
 assert.deepEqual(a,b);
 assert.equal(a.vertices.length,a.colors.length);
 assert.ok(a.vertices.every(v=>v.every(Number.isFinite)));
 assert.ok(a.triangles.every(t=>t.every(i=>i>=0&&i<a.vertices.length)));
 const tile=Object.keys(world.sphericalRegion!.tileToCell)[0]!;
 const masked=planetPresentation(world,new Set([tile]));
 assert.deepEqual(masked.vertices,a.vertices);
 assert.notDeepEqual(masked.colors,a.colors);
});
