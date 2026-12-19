import {mkdirSync,writeFileSync} from 'node:fs';
import {makeFixture} from '../src/fixture';
import {logicalTerrainAt} from '../../../packages/world/src/index';
import {terrainSurfaceHeight} from '../../../packages/renderer/src/terrain/terrainPlacement';
const world=makeFixture(3,42851).world;
const size=128,spacing=0.25,heights=new Float32Array(size*size),colors=new Uint8Array(size*size*4);
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const wx=(x-size/2)*spacing,wy=-(y-size/2)*spacing,tile=logicalTerrainAt(world,wx,wy);
 heights[y*size+x]=tile&&tile.terrainId!=='lake'?terrainSurfaceHeight(world,wx,wy,[tile.id]):-0.18;
 const palette={mountain:0x919c9e,clay:0xb77c53,forest:0x527847,farmland:0xb4a04e,pasture:0x90b35c,lake:0x438ea4,desert:0xd3b47b};
 const color=palette[tile?.terrainId??'lake'];
 colors.set([(color>>16)&255,(color>>8)&255,color&255,255],(y*size+x)*4);
}
const dir=new URL('./generated/',import.meta.url);mkdirSync(dir,{recursive:true});
writeFileSync(new URL('height.bin',dir),Buffer.from(heights.buffer));
writeFileSync(new URL('color.bin',dir),colors);
console.log('Exported 128 × 128 canonical terrain samples');
