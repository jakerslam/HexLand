import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld} from '@hexlands/world';
import {fittedWorldView} from './cameraFit';

const world=()=>generateWorld(42,2,{terrainCounts:{forest:4,farmland:4,mountain:3,clay:3,pasture:4,lake:1,desert:1},productivityWeights:{5:1}});
test('map fit is centered and independent of rotation for top-down gameplay',()=>{
 const w=world(),a=fittedWorldView(w,900,420,0,0),b=fittedWorldView(w,900,420,0,90);
 assert.deepEqual(a,b);assert.ok(a.zoom>0);
});
test('decorative ocean does not shrink the view, but unexplored hexes remain in frame',()=>{
 const w=world(),tiles=Object.values(w.tiles);
 for(const tile of tiles)if(Math.max(Math.abs(tile.q),Math.abs(tile.r),Math.abs(tile.q+tile.r))===2)tile.terrainId='lake';
 w.oceanTiles=true;
 const land=fittedWorldView(w,300,700,0,0),fog=fittedWorldView(w,300,700,0,0,[tiles.find(t=>t.q===2&&t.r===0)!.id]);
 assert.ok(land.zoom>fog.zoom);
});
