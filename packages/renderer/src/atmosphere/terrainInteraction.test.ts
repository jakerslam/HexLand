import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TerrainInteraction} from './terrainInteraction';

test('pointer motion bends in its direction and decays without stationary input',()=>{
 const interaction=new TerrainInteraction();
 interaction.move(3,4,.08,0,10);interaction.update(10);
 assert.deepEqual(interaction.vegetation.value.toArray(),[3,4,1,0]);
 assert.equal(interaction.water.value[0]!.z,1);
 interaction.update(10.5);
 assert.equal(interaction.vegetation.value.z,0);
 assert.ok(interaction.water.value[0]!.z>0);
 interaction.update(11.3);
 assert.ok(interaction.water.value.every(w=>w.z===0));
});

test('pointer trails are bounded and reduced motion disables them',()=>{
 const interaction=new TerrainInteraction();
 for(let i=0;i<20;i++)interaction.move(i,0,.1,0,i*.2);
 interaction.update(4,false);
 assert.equal(interaction.water.value.length,6);
 assert.ok(interaction.water.value.every(w=>w.z===0));
 assert.equal(interaction.vegetation.value.z,0);
 interaction.clear();interaction.update(5);
 assert.ok(interaction.water.value.every(w=>w.z===0));
});
