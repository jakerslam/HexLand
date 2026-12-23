// Opt-in preparation only. Reuse the production renderer's shared world-space
// pigment field; never mutate the saved region mesh or the authoritative world.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {createStandardMap,standardWorld} from '../../../standardMaps';
import {axialToWorld} from '../../../../../../packages/world/src/index';
import {createTerrainPigmentSampler} from '../../../../../../packages/renderer/src/terrain/transitions/organicGround';
import {HEX_REGION_SIDE_SAMPLES} from '../../hexRegionGeometry';

const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('Usage: prepare.ts <existing pcg-region.json> <new web-ground.json>');
type Region={seed:number;vertices:number[][];triangles:number[][];cells:{id:string;terrain:string;x:number;y:number;height:number;slope:number}[]};
const original=readFileSync(input);
const region=JSON.parse(original.toString()) as Region;
assert.ok([456,789].includes(region.seed),'Only native-reviewed generated regions');
const world=standardWorld(createStandardMap({mode:'classic',scenario:'standard',seed:region.seed,radius:3,geography:'rollingCountryside',binding:'flat'}));
const tiles=Object.values(world.tiles).filter(tile=>tile.terrainId!=='lake');
assert.equal(region.cells.length,tiles.length);
const verticesPerCell=1+8*HEX_REGION_SIDE_SAMPLES;
assert.equal(region.vertices.length,tiles.length*verticesPerCell);
assert.equal(region.triangles.length,tiles.length*HEX_REGION_SIDE_SAMPLES*15);
for(let i=0;i<tiles.length;i++){
 const tile=tiles[i]!,cell=region.cells[i]!,center=axialToWorld(tile.q,tile.r);
 assert.equal(cell.id,tile.id);assert.equal(cell.terrain,tile.terrainId);
 assert.ok(Math.abs(center.x-cell.x)<1e-9&&Math.abs(center.y-cell.y)<1e-9);
 const point=region.vertices[i*verticesPerCell]!;
 assert.ok(Math.abs(center.x-point[0]!)<1e-9&&Math.abs(center.y-point[1]!)<1e-9);
}
// Existing production sampler blends pigments continuously in world space.
// Match the native bridge's .55 exposure multiplier and 10m UV repeat.
const sample=createTerrainPigmentSampler(world);
const pigments=region.vertices.map(([x,y,z])=>{
 assert.ok([x,y,z].every(Number.isFinite));
 const c=sample(x!,y!);
 const rgb=[c.r,c.g,c.b].map(v=>Math.max(0,Math.min(1,v*.55)));
 assert.ok(rgb.every(Number.isFinite));
 return [...rgb,1];
});
const uvs=region.vertices.map(([x,y])=>[x!,-y!]);
const faceBiomes=region.triangles.map(face=>{
 assert.equal(face.length,3);
 assert.ok(face.every(i=>Number.isSafeInteger(i)&&i>=0&&i<region.vertices.length));
 const cell=Math.floor(face[0]!/verticesPerCell);
 assert.ok(face.every(i=>Math.floor(i/verticesPerCell)===cell),'Cross-cell triangle');
 return region.cells[cell]!.terrain;
});
const prepared={...region,pigments,uvs,faceBiomes,sourceSha256:createHash('sha256').update(original).digest('hex'),pigmentSource:'createTerrainPigmentSampler x 0.55, linear RGB',uvSource:'native bridge: 10m world-space repeat'};
writeFileSync(output,JSON.stringify(prepared),{flag:'wx'});
console.log(JSON.stringify({seed:region.seed,vertices:region.vertices.length,triangles:region.triangles.length,biomes:[...new Set(faceBiomes)].sort(),sourceSha256:prepared.sourceSha256}));
