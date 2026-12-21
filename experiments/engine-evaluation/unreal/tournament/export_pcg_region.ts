import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createStandardMap,standardWorld} from '../standardMaps';
import {axialToWorld,sampleTerrainSlope} from '../../../../packages/world/src/index';
import {nativeSurfaceHeight} from '../nativeTerrain';
import {flatTopHexPoint,HEX_REGION_SIDE_SAMPLES} from './hexRegionGeometry';

const seed=Number(process.env.HEX_PCG_SEED??123);
if(!Number.isSafeInteger(seed))throw Error('Invalid seed');
const world=standardWorld(createStandardMap({mode:'classic',scenario:'standard',seed,radius:3,geography:'rollingCountryside',binding:'flat'}));
const vertices:number[][]=[],triangles:number[][]=[],cells:object[]=[];
for(const tile of Object.values(world.tiles)){
 if(tile.terrainId==='lake')continue;
 // A cell is exactly six-sided. Axial neighbors meet on the flat-top grid's
 // 30° axes, so corners are at 0°, 60°... and each hex has six outer vertices.
 const c=axialToWorld(tile.q,tile.r), base=vertices.length, rings=8, sides=HEX_REGION_SIDE_SAMPLES;
 const h=(x:number,y:number)=>nativeSurfaceHeight(world,x,y,[tile.id]);
 vertices.push([c.x,c.y,h(c.x,c.y)]);
 for(let ring=1;ring<=rings;ring++)for(let i=0;i<sides;i++){
  const a=i*Math.PI*2/sides,[x,y]=flatTopHexPoint([c.x,c.y],a,ring/rings);
  vertices.push([x,y,h(x,y)]);
 }
 for(let i=0;i<sides;i++)triangles.push([base,base+1+i,base+1+(i+1)%sides]);
 for(let ring=1;ring<rings;ring++)for(let i=0;i<sides;i++){
  const a=base+1+(ring-1)*sides+i,b=base+1+(ring-1)*sides+(i+1)%sides;
  triangles.push([a,a+sides,b+sides],[a,b+sides,b]);
 }
 cells.push({id:tile.id,terrain:tile.terrainId,x:c.x,y:c.y,height:h(c.x,c.y),slope:sampleTerrainSlope(world,c.x,c.y).gradient});
}
const output=resolve(process.env.HEX_PCG_OUTPUT??new URL('.',import.meta.url).pathname);
mkdirSync(output,{recursive:true});
writeFileSync(join(output,'pcg-region.json'),JSON.stringify({seed,vertices,triangles,cells}));
