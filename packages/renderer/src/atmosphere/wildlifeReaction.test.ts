import {test} from 'node:test';
import assert from 'node:assert/strict';
import {wildlifeReaction} from './wildlifeReaction';
import {TerrainInteraction} from './terrainInteraction';

test('wildlife retreats locally and within a bounded distance',()=>{
 const offset=wildlifeReaction(.1,0,2,{x:0,y:0,strength:1});
 assert.ok(offset.x>0&&offset.x<=.14);assert.equal(offset.y,0);
 const away=wildlifeReaction(2,0,2,{x:0,y:0,strength:1});
 assert.equal(Math.hypot(away.x,away.y),0);
 const coincident=wildlifeReaction(0,0,1,{x:0,y:0,strength:1});
 assert.ok(Number.isFinite(coincident.x)&&Number.isFinite(coincident.y));
 assert.equal(Math.hypot(...[wildlifeReaction(0,0,0).x,wildlifeReaction(0,0,0).y]),0);
});

test('pointer stimulus decays and clears independently of gameplay',()=>{
 const interaction=new TerrainInteraction();interaction.tap(2,3,10);
 assert.equal(interaction.wildlifeStimulus(10)?.strength,1);
 assert.ok((interaction.wildlifeStimulus(11)?.strength??0)<1);
 assert.equal(interaction.wildlifeStimulus(12),undefined);
 interaction.move(1,2,.1,0,15);assert.ok(interaction.wildlifeStimulus(15));
 interaction.clear();assert.equal(interaction.wildlifeStimulus(15),undefined);
});
