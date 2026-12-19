import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../packages/engine/src/index.ts';
import {sampleAudioPerspective} from '../apps/web/src/audioPerspective.ts';

test('camera sound sampling excludes concealed terrain and responds to location',()=>{
 const game=createGame({seed:42}),view={x:0,y:0,zoom:1};
 const silent={woodland:0,coast:0,settlement:0,river:0,waterfall:0,pans:{woodland:0,coast:0,settlement:0,river:0,waterfall:0}};
 assert.deepEqual(sampleAudioPerspective(game.world,game.structures,new Set(Object.keys(game.world.tiles)),view,Object.keys(game.world.tiles)),silent);
 const local=sampleAudioPerspective(game.world,game.structures,new Set(),view);
 const distant=sampleAudioPerspective(game.world,game.structures,new Set(),{x:100,y:100,zoom:2});
 assert.deepEqual(distant,silent);
 assert.ok(local.woodland+local.coast+local.settlement>0);
});

test('gold waterfall ambience follows visible gold fields and camera bearing',()=>{
 const game=createGame({seed:42}),tile=Object.values(game.world.tiles)[0];
 tile.goldField=true;
 const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2),view={x:x-1,y,zoom:1};
 const right=sampleAudioPerspective(game.world,{},new Set(),{...view,bearing:0});
 const left=sampleAudioPerspective(game.world,{},new Set(),{...view,bearing:Math.PI});
 assert.ok(right.waterfall>0&&right.pans.waterfall>0);
 assert.ok(Math.abs(right.pans.waterfall+left.pans.waterfall)<1e-8);
 assert.equal(sampleAudioPerspective(game.world,{},new Set([tile.id]),view).waterfall,0);
 assert.equal(sampleAudioPerspective(game.world,{},new Set(),{x:100,y:100,zoom:1}).waterfall,0);
});

test('river sound follows visible tiles and rotates with the camera',()=>{
 const game=createGame({seed:42}),tile=Object.values(game.world.tiles)[0];
 const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2),view={x:x-1,y,zoom:1};
 const sample=bearing=>sampleAudioPerspective(game.world,{},new Set(),{...view,bearing},[tile.id]);
 const right=sample(0),left=sample(Math.PI);
 assert.ok(right.river>0);assert.ok(right.pans.river>0);
 assert.ok(Math.abs(right.pans.river+left.pans.river)<1e-8);
 assert.equal(sampleAudioPerspective(game.world,{},new Set([tile.id]),view,[tile.id]).river,0);
});
