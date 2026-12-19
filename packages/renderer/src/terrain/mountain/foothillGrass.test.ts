import test from 'node:test';
import assert from 'node:assert/strict';
import {foothillGrass,foothillTurfColor} from './foothillGrass';

test('grass covers low gentle foothills and fades on exposed peaks and cliffs',()=>{
 assert.equal(foothillGrass(.2,.2),1);
 assert.equal(foothillGrass(1.2,.2),0);
 assert.equal(foothillGrass(.2,1.5),0);
 assert.ok(foothillGrass(.75,.8)>0&&foothillGrass(.75,.8)<1);
});

test('mountain ground uses a dark green pine-floor pigment',()=>{
 const color=foothillTurfColor();
 assert.ok(color.g>color.r&&color.g>color.b);
 assert.ok(color.g<.16);
});
