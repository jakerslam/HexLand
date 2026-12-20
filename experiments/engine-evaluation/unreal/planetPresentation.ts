import {generatePlanet,type WorldGraph,type GeographyConfig} from '../../../packages/world/src/index';

const cache=new Map<string,ReturnType<typeof generatePlanet>>();
/** Presentation of the same seeded planetary topology used by regional binding. */
export function planetPresentation(world:WorldGraph,hiddenTileIds:ReadonlySet<string>=new Set(),anchored=false){
 const binding=world.sphericalRegion;
 const seed=binding?.planetSeed??world.seed,resolution=binding?.resolution??3;
 const config:GeographyConfig|undefined=world.geographicalLayers?.config;
 const key=JSON.stringify([seed,resolution,binding?.radiusMeters,config]);
 let planet=cache.get(key);
 if(!planet){
  planet=generatePlanet({seed,resolution,radiusMeters:binding?.radiusMeters,geographyConfig:config});
  if(cache.size>=4)cache.delete(cache.keys().next().value!);
  cache.set(key,planet);
 }
 const palette={ocean:0x397fa5,coast:0x65adb2,tundra:0xb9c3ad,desert:0xd1b476,
  grassland:0x80a75d,forest:0x47764d,mountain:0x828b86};
 const selected=new Set(Object.values(binding?.tileToCell??{}));
 const concealed=new Set([...hiddenTileIds].flatMap(id=>binding?.tileToCell[id]?[binding.tileToCell[id]!]:[]));
 const center=planet.topology.cells[binding?.centerCellId??Object.keys(planet.topology.cells)[0]!]!.position;
 const cross=(a:readonly number[],b:readonly number[])=>[a[1]!*b[2]!-a[2]!*b[1]!,a[2]!*b[0]!-a[0]!*b[2]!,a[0]!*b[1]!-a[1]!*b[0]!];
 const unit=(a:readonly number[])=>a.map(v=>v/Math.hypot(...a));
 const dot=(a:readonly number[],b:readonly number[])=>a.reduce((n,v,i)=>n+v*b[i]!,0);
 const east=unit(cross(Math.abs(center[2])>.999?[0,1,0]:[0,0,1],center)),north=cross(center,east);
 const vertices:number[][]=[],colors:number[][]=[],triangles:number[][]=[];
 const linear=(v:number)=>{v/=255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4;};
 for(const cell of Object.values(planet.topology.cells)){
  const biome=planet.geography[cell.id]!.biome,hex=concealed.has(cell.id)?0xb6c4ca:palette[biome],highlight=selected.has(cell.id)&&!concealed.has(cell.id);
  const rgb=[linear(hex>>16&255),linear(hex>>8&255),linear(hex&255)];
  if(highlight)for(let i=0;i<3;i++)rgb[i]=Math.min(1,rgb[i]!*.72+[.28,.19,.035][i]!);
  const start=vertices.length;
  for(const p of [cell.position,...cell.vertices.map(id=>planet!.topology.vertices[id]!.position)]){
   // Frame the selected region toward the initial globe camera.
   const e=dot(p,east),n=dot(p,north),u=dot(p,center);
   // The anchored frame places the selected region at the local north pole.
   // Native world Y is the inverse of the board's north coordinate.
   const v=anchored?[e,-n,u]:[-.9063*u+.4226*n,e,.4226*u+.9063*n];
   const light=.58+.42*Math.max(0,dot(v,[-.65,.25,.718]));
   vertices.push(v);colors.push(rgb.map(c=>c*light));
  }
  for(let i=0;i<cell.vertices.length;i++)
   triangles.push([start,start+1+(i+1)%cell.vertices.length,start+1+i]);
 }
 return {seed,resolution,vertices,colors,triangles};
}
