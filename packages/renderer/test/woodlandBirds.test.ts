import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4} from 'three';
import {generateWorld} from '@hexlands/world';
import {createWoodlandBirds} from '../src/atmosphere/woodlandBirds';

test('woodland birds are deterministic, conceal fogged tiles and respect daylight',()=>{
 const world=generateWorld(42,2,{terrainCounts:{forest:19},productivityWeights:{5:1}});
 const first=createWoodlandBirds(world,new Set()),second=createWoodlandBirds(world,new Set());
 assert.ok(first.mesh.count>0);
 first.update(5,1,true);second.update(5,1,true);
 const a=new Matrix4(),b=new Matrix4();
 first.mesh.getMatrixAt(0,a);second.mesh.getMatrixAt(0,b);assert.deepEqual(a.elements,b.elements);
 const pointer={x:a.elements[12]!+.01,y:a.elements[13]!,strength:1};
 first.update(5.2,1,true,1,pointer);second.update(5.2,1,true);
 first.mesh.getMatrixAt(0,a);second.mesh.getMatrixAt(0,b);
 assert.notDeepEqual(a.elements,b.elements);
 first.setHidden(new Set(Object.keys(world.tiles)));first.update(6,1,true);
 first.mesh.getMatrixAt(0,a);assert.equal(a.determinant(),0);
 first.update(7,0,true);assert.equal(first.mesh.visible,false);
 const total=first.mesh.count;
 first.update(7,1,true,0);assert.equal(first.mesh.visible,false);
 first.update(7,1,true,.5);assert.ok(first.mesh.count<total);assert.equal(first.mesh.count%2,0);
 first.update(8,1,false);assert.equal(first.mesh.visible,true);
 first.dispose();second.dispose();
});
