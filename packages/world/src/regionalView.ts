import {axialToWorld,generateWorld,type TerrainId,type WorldGraph} from './index';
import {attachGeographicalLayers,type GeographicalLayers} from './geographicalLayers';
import {nearestSphereCell,type Planet,type SphereVector,type PlanetBiome} from './spherical';

export interface GeographyRef {
 id:string;
 kind:'world'|'planet'|'region'|'cell'|'settlement'|'local';
 parentId?:string;
 coordinateSystem:'sphere'|'axial'|'local';
}
export interface RegionalView {
 region:GeographyRef;
 world:WorldGraph;
 /** Each local tile retains a reference to its source planetary cell. */
 sourceCellByTile:Record<string,string>;
}
const terrain:Record<PlanetBiome,TerrainId>={ocean:'lake',coast:'pasture',tundra:'pasture',desert:'desert',grassland:'pasture',forest:'forest',mountain:'mountain'};
const cross=(a:SphereVector,b:SphereVector):SphereVector=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=(a:SphereVector):SphereVector=>{const l=Math.hypot(...a);return [a[0]/l,a[1]/l,a[2]/l];};
/** Inspection projection. Local tiles inherit planetary biome identity. */
export function createRegionalView(planet:Planet,cellId:string,radius=2):RegionalView{
 const center=planet.topology.cells[cellId];
 if(!center||!Number.isInteger(radius)||radius<1||radius>4)throw new RangeError('Invalid region.');
 const p=center.position,u=unit(cross(Math.abs(p[2])<.9?[0,0,1]:[0,1,0],p)),v=cross(p,u);
 const spacing=.42*Math.sqrt(4*Math.PI/Object.keys(planet.topology.cells).length);
 const layout:Record<string,TerrainId>={},sourceCellByTile:Record<string,string>={};
 for(let q=-radius;q<=radius;q++)for(let r=Math.max(-radius,-q-radius);r<=Math.min(radius,-q+radius);r++){
  const xy=axialToWorld(q,r),direction:SphereVector=[p[0]+spacing*(u[0]*xy.x+v[0]*xy.y),p[1]+spacing*(u[1]*xy.x+v[1]*xy.y),p[2]+spacing*(u[2]*xy.x+v[2]*xy.y)];
  const cell=nearestSphereCell(planet.topology,direction),id=`${q},${r}`;
  layout[id]=terrain[planet.geography[cell.id]!.biome];sourceCellByTile[id]=cell.id;
 }
 let seed=planet.seed|0;
 for(const char of cellId)seed=Math.imul(seed^char.charCodeAt(0),16777619);
 let world=generateWorld(seed,radius,{terrainCounts:{pasture:1},terrainLayout:layout,productivityWeights:{5:1},nonProducingTerrains:['lake']});
 const cells:GeographicalLayers['cells']={};
 for(const [id,source] of Object.entries(sourceCellByTile)){
  const cell=planet.layers.cells[source]!;
  cells[id]={...structuredClone(cell),id};
 }
 world=attachGeographicalLayers(world,{...planet.layers,cells});
 // Include a two-ring halo so independently extracted charts sample identical
 // planetary values even at their edges.
 const halo=new Set(Object.values(sourceCellByTile));
 for(let ring=0;ring<3;ring++)for(const id of [...halo])
  for(const neighbor of planet.topology.cells[id]!.neighbors)halo.add(neighbor);
 world.geographicalProjection={seed:planet.seed,scale:Math.sqrt(Object.keys(planet.topology.cells).length/(4*Math.PI)),
  metersPerBoardUnit:planet.layers.config.metersPerBoardUnit,origin:p,east:u,north:v,spacing,
  samples:[...halo].sort().map(id=>({...planet.layers.cells[id]!,position:planet.topology.cells[id]!.position}))};
 return {region:{id:`region:${planet.seed}:${cellId}:${radius}`,kind:'region',parentId:cellId,coordinateSystem:'axial'},world,sourceCellByTile};
}
