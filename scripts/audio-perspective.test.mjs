import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../packages/engine/src/index.ts';
import {sampleAudioPerspective} from '../apps/web/src/audioPerspective.ts';

test('camera sound sampling excludes concealed terrain and responds to location',()=>{
 const game=createGame({seed:42}),view={x:0,y:0,zoom:1};
 assert.deepEqual(sampleAudioPerspective(game.world,game.structures,new Set(Object.keys(game.world.tiles)),view),{woodland:0,coast:0,settlement:0});
 const local=sampleAudioPerspective(game.world,game.structures,new Set(),view);
 const distant=sampleAudioPerspective(game.world,game.structures,new Set(),{x:100,y:100,zoom:2});
 assert.deepEqual(distant,{woodland:0,coast:0,settlement:0});
 assert.ok(local.woodland+local.coast+local.settlement>0);
});
