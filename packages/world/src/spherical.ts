import {DEFAULT_GEOGRAPHY,generateGeographicalLayers,type GeographyConfig,type GeographicalLayers} from './geographicalLayers';
import type {TerrainId} from './index';

export type SphereVector = readonly [number, number, number];
export interface SphereVertex {id:string; position:SphereVector}
export interface SphereEdge {id:string; cells:readonly [string,string]; vertices:readonly [string,string]}
export interface SphereCell {id:string; position:SphereVector; neighbors:string[]; vertices:string[]; edges:string[]}
export interface SphereTopology {version:1; resolution:number; cells:Record<string,SphereCell>; vertices:Record<string,SphereVertex>; edges:Record<string,SphereEdge>}
const normalize=(v:SphereVector):SphereVector=>{const n=Math.hypot(...v);if(!Number.isFinite(n)||n===0)throw new RangeError('A finite nonzero vector is required.');return [v[0]/n,v[1]/n,v[2]/n];};
const dot=(a:SphereVector,b:SphereVector)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sum=(a:SphereVector,b:SphereVector):SphereVector=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const cross=(a:SphereVector,b:SphereVector):SphereVector=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
/** Dual of a recursively subdivided icosahedron. IDs are stable within a resolution. */
export function createSphereTopology(resolution=2):SphereTopology {
 if(!Number.isInteger(resolution)||resolution<0||resolution>4)throw new RangeError('Resolution must be an integer from 0 to 4.');
 const t=(1+Math.sqrt(5))/2;
 const points:SphereVector[]=([[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]] as SphereVector[]).map(normalize);
 let faces:number[][]=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
 for(let level=0;level<resolution;level++){
  const mids=new Map<string,number>();
  const midpoint=(a:number,b:number)=>{const key=[a,b].sort((x,y)=>x-y).join(':');let i=mids.get(key);if(i===undefined){i=points.length;points.push(normalize(sum(points[a]!,points[b]!)));mids.set(key,i);}return i;};
  faces=faces.flatMap(([a,b,c])=>{const ab=midpoint(a!,b!),bc=midpoint(b!,c!),ca=midpoint(c!,a!);return [[a!,ab,ca],[b!,bc,ab],[c!,ca,bc],[ab,bc,ca]];});
 }
 const cells:Record<string,SphereCell>={},vertices:Record<string,SphereVertex>={},edges:Record<string,SphereEdge>={};
 const cellId=(i:number)=>`s:${resolution}:${i}`;
 const faceId=(i:number)=>`sv:${resolution}:${i}`;
 const incident:number[][]=points.map(()=>[]);
 faces.forEach(([a,b,c],i)=>{
  const id=faceId(i);vertices[id]={id,position:normalize(sum(sum(points[a!]!,points[b!]!),points[c!]!))};
  for(const p of [a!,b!,c!])incident[p]!.push(i);
 });
 points.forEach((p,i)=>{
  // Sort corners around the outward normal to produce a consistent polygon winding.
  const u=normalize(cross(Math.abs(p[2])<0.9?[0,0,1]:[0,1,0],p)),v=cross(p,u);
  const ordered=incident[i]!.slice().sort((a,b)=>{
   const x=vertices[faceId(a)]!.position,y=vertices[faceId(b)]!.position;
   return Math.atan2(dot(x,v),dot(x,u))-Math.atan2(dot(y,v),dot(y,u));
  });
  const id=cellId(i);cells[id]={id,position:p,neighbors:[],vertices:ordered.map(faceId),edges:[]};
 });
 const pairFaces=new Map<string,number[]>();
 faces.forEach((face,i)=>{for(let j=0;j<3;j++){const a=face[j]!,b=face[(j+1)%3]!,key=[a,b].sort((x,y)=>x-y).join(':');const list=pairFaces.get(key)??[];list.push(i);pairFaces.set(key,list);}});
 for(const [key,fs] of pairFaces){
  const [a,b]=key.split(':').map(Number) as [number,number];
  if(fs.length!==2)throw new Error('Non-manifold sphere.');
  const ids=[cellId(a),cellId(b)] as const,id=`se:${resolution}:${key}`;
  edges[id]={id,cells:ids,vertices:[faceId(fs[0]!),faceId(fs[1]!)]};
  for(const [self,other] of [[ids[0],ids[1]],[ids[1],ids[0]]]){cells[self]!.neighbors.push(other);cells[self]!.edges.push(id);}
 }
 for(const cell of Object.values(cells)){cell.neighbors.sort();cell.edges.sort();}
 return {version:1,resolution,cells,vertices,edges};
}
export function sphereDistance(a:SphereVector,b:SphereVector,radius=1):number{
 if(!Number.isFinite(radius)||radius<=0)throw new RangeError('Radius must be positive.');
 return Math.acos(Math.max(-1,Math.min(1,dot(normalize(a),normalize(b)))))*radius;
}
export function nearestSphereCell(topology:SphereTopology,position:SphereVector):SphereCell {
 const p=normalize(position);let best:SphereCell|undefined,score=-Infinity;
 for(const c of Object.values(topology.cells)){const s=dot(c.position,p);if(s>score){score=s;best=c;}}
 return best!;
}
export function spherePath(topology:SphereTopology,from:string,to:string,passable:(cell:SphereCell)=>boolean=()=>true):string[]|null{
 if(!topology.cells[from]||!topology.cells[to]||!passable(topology.cells[from]!)||!passable(topology.cells[to]!))return null;
 const queue=[from],previous=new Map<string,string|null>([[from,null]]);
 for(let i=0;i<queue.length;i++){const id=queue[i]!;if(id===to){const path:string[]=[];let step:string|null=id;while(step!==null){path.push(step);step=previous.get(step)??null;}return path.reverse();}
  for(const next of topology.cells[id]!.neighbors)if(!previous.has(next)&&passable(topology.cells[next]!)){previous.set(next,id);queue.push(next);}
 }return null;
}

export type PlanetBiome='ocean'|'coast'|'tundra'|'desert'|'grassland'|'forest'|'mountain';
export interface PlanetCell {cellId:string; elevation:number; temperature:number; moisture:number; biome:PlanetBiome; resource?:'wood'|'ore'|'wheat'|'brick'|'wool'; downstream?:string}
export interface PlanetOptions {seed:number; geographyConfig?:GeographyConfig; radiusMeters?:number; resolution?:number; oceanCoverage?:number; mountainDensity?:number; climate?:number}
export interface Planet {version:1; layers:GeographicalLayers; seed:number; options:Required<PlanetOptions>; topology:SphereTopology; geography:Record<string,PlanetCell>; seaLevel:number}
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
function noise(x:number,y:number,z:number,seed:number):number{
 const hash=(a:number,b:number,c:number)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c,2147483647)^seed;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
 const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),smooth=(t:number)=>t*t*(3-2*t),u=smooth(x-ix),v=smooth(y-iy),w=smooth(z-iz),lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
 const plane=(k:number)=>lerp(lerp(hash(ix,iy,k),hash(ix+1,iy,k),u),lerp(hash(ix,iy+1,k),hash(ix+1,iy+1,k),u),v);
 return lerp(plane(iz),plane(iz+1),w);
}
/** Continuous seeded noise keeps continents coherent across cell boundaries. */
export function generatePlanet(input:PlanetOptions):Planet{
 const options:Required<PlanetOptions>={seed:input.seed,geographyConfig:input.geographyConfig??DEFAULT_GEOGRAPHY,radiusMeters:input.radiusMeters??1000000,resolution:input.resolution??2,oceanCoverage:input.oceanCoverage??0.62,mountainDensity:input.mountainDensity??0.18,climate:input.climate??0.5};
 if(!Number.isSafeInteger(options.seed)||!Number.isFinite(options.radiusMeters)||options.radiusMeters<=0||![options.oceanCoverage,options.mountainDensity,options.climate].every(n=>Number.isFinite(n)&&n>=0&&n<=1))throw new RangeError('Invalid planet settings.');
 const topology=createSphereTopology(options.resolution),cells=Object.values(topology.cells),geography:Record<string,PlanetCell>={};
 const field=(p:SphereVector,s:number,scale:number)=>noise(p[0]*scale+11,p[1]*scale+19,p[2]*scale+7,s);
 const elevations=cells.map(c=>({id:c.id,value:0.64*field(c.position,options.seed,1.65)+0.25*field(c.position,options.seed^12345,3.7)+0.11*field(c.position,options.seed^7890,8.1)}));
 const sorted=elevations.map(e=>e.value).sort((a,b)=>a-b),oceanCount=Math.round(options.oceanCoverage*sorted.length);
 const seaLevel=oceanCount===0?sorted[0]!-Number.EPSILON:oceanCount===sorted.length?sorted.at(-1)!:(sorted[oceanCount-1]!+sorted[oceanCount]!)/2;
 const land=sorted.filter(v=>v>seaLevel),mountainLevel=options.mountainDensity===0?Infinity:land[Math.min(land.length-1,Math.floor((1-options.mountainDensity)*land.length))]??Infinity;
 const values=new Map(elevations.map(e=>[e.id,e.value]));
 for(const c of cells){
  const elevation=values.get(c.id)!,temperature=clamp(1-Math.abs(c.position[2])*0.85+(options.climate-0.5)*0.5-(elevation-seaLevel)*0.35),moisture=field(c.position,options.seed^9981,3.2);
  const biome:PlanetBiome=elevation<=seaLevel?'ocean':elevation>=mountainLevel?'mountain':elevation-seaLevel<0.025?'coast':temperature<0.25?'tundra':moisture<0.31?'desert':moisture>0.54?'forest':'grassland';
  const resource=biome==='mountain'?'ore':biome==='forest'?'wood':biome==='grassland'?'wheat':biome==='coast'?'wool':biome==='desert'?'brick':undefined;
  geography[c.id]={cellId:c.id,elevation,temperature,moisture,biome,resource};
 }
 for(const c of cells){if(geography[c.id]!.biome==='ocean')continue;
  const lower=c.neighbors.filter(n=>geography[n]!.elevation<geography[c.id]!.elevation).sort((a,b)=>geography[a]!.elevation-geography[b]!.elevation||a.localeCompare(b))[0];
  if(lower)geography[c.id]!.downstream=lower;
 }
 const terrain:Record<PlanetBiome,TerrainId>={ocean:'lake',coast:'pasture',tundra:'pasture',desert:'desert',grassland:'pasture',forest:'forest',mountain:'mountain'};
 const scale=Math.sqrt(cells.length/(4*Math.PI));
 const min=elevations.reduce((v,e)=>Math.min(v,e.value),Infinity),max=elevations.reduce((v,e)=>Math.max(v,e.value),-Infinity);
 const bands=options.geographyConfig.bands,low=bands[0]![0],high=bands[4]![1];
 const layers=generateGeographicalLayers(cells.map(c=>({id:c.id,
  elevationTargetMeters:geography[c.id]!.elevation<=seaLevel?
   low*(seaLevel-geography[c.id]!.elevation)/Math.max(1e-9,seaLevel-min):
   high*(geography[c.id]!.elevation-seaLevel)/Math.max(1e-9,max-seaLevel),
  terrain:terrain[geography[c.id]!.biome],
  position:c.position.map(v=>v*scale) as unknown as SphereVector,neighbors:c.neighbors})),options.seed,options.geographyConfig);
 return {version:1,seed:options.seed,options,topology,geography,seaLevel,layers};
}
