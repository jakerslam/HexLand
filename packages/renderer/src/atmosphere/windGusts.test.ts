import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWindGusts} from './windGusts';

test('wind gust ribbons follow heading, fade and honor reduced motion',()=>{
 const gusts=createWindGusts({minX:-4,maxX:4,minY:-3,maxY:3});
 assert.equal(gusts.group.children.length,13);
 gusts.update(12,0,1,false);
 const first=gusts.group.children[0]!;
 const east=first.position.clone();
 assert.equal(gusts.group.visible,true);
 const mesh=first as import('three').Mesh;
 assert.ok(!Array.isArray(mesh.material));
 const material=mesh.material as import('three').MeshBasicMaterial;
 assert.ok(material.opacity>=0&&material.opacity<=.48);
 gusts.update(12,Math.PI/2,1,false);
 assert.notDeepEqual(first.position.toArray(),east.toArray());
 gusts.update(12,Math.PI/2,1,true);
 assert.equal(gusts.group.visible,false);
 gusts.dispose();
});
