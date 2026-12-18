import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TerrainInteraction} from './terrainInteraction';

test('hover bends vegetation without creating water wakes',()=>{
 const interaction=new TerrainInteraction();
 interaction.move(3,4,.08,0,10);interaction.update(10);
 assert.deepEqual(interaction.vegetation.value.toArray(),[3,4,1,0]);
 assert.ok(interaction.water.value.every(w=>w.z===0));
 interaction.update(10.5);assert.equal(interaction.vegetation.value.z,0);
});

test('drag trails and tap ripples have independent lifetimes',()=>{
 const interaction=new TerrainInteraction();
 interaction.move(3,4,.08,0,10,true);
 interaction.move(3.2,4,.2,0,10.1,true);
 interaction.tap(5,6,10.2);interaction.update(10.2);
 assert.ok(interaction.water.value[1]!.z>0);
 assert.deepEqual(interaction.ripples.value[0]!.toArray(),[5,6,1,0]);
 interaction.update(11.4);
 assert.ok(interaction.water.value.every(w=>w.z===0));
 assert.ok(interaction.ripples.value[0]!.z>0);
 interaction.update(12);assert.ok(interaction.ripples.value.every(w=>w.z===0));
});

test('trails are bounded and reduced motion disables water effects',()=>{
 const interaction=new TerrainInteraction();
 for(let i=0;i<20;i++)interaction.move(i,0,.1,0,i*.2,true);
 interaction.tap(1,1,4);interaction.update(4,false);
 assert.equal(interaction.water.value.length,12);
 assert.ok(interaction.water.value.every(w=>w.z===0));
 assert.ok(interaction.ripples.value.every(w=>w.z===0));
 interaction.clear();interaction.update(5);
 assert.ok(interaction.water.value.every(w=>w.z===0));
});
