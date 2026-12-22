import {routeRiverControls,smoothRiverControls} from './riverRouting';
import type {TerrainId,WorldGraph,WorldElevation} from './index';
import {DEFAULT_ELEVATION,sampleBaseTerrainHeight,sampleTerrainHeight as sampleHeightForRiver} from './elevation';
import {createSphereTopology,type SphereTopology,type SphereVector} from './spherical';

export const GEOGRAPHICAL_TERRAINS=['lake','farmland','pasture','forest','clay','mountain','desert'] as const;
export const TOPOGRAPHIES=['flat','gentlyRolling','rolling','hilly','rugged','steep'] as const;
export const SURFACES=['grass','fertileSoil','earth','clay','sand','gravel','rock'] as const;
export type Topography=typeof TOPOGRAPHIES[number];
export type Surface=typeof SURFACES[number];
export type Band=0|1|2|3|4;
type TerrainTable<T>=Record<TerrainId,T>;
export interface GeographyRule {
 terrain?:TerrainId; minBand?:Band; maxBand?:Band; forms?:Topography[];
 forbid?:true; surfaceBoost?:Partial<Record<Surface,number>>; vegetationScale?:number;
}
export interface GeographyConfig {
 version:1;
 bands:[number,number][]; // meters, contiguous
 metersPerBoardUnit:number;
 elevationWeights:TerrainTable<number[]>; formWeights:TerrainTable<number[]>;
 surfaces:TerrainTable<Partial<Record<Surface,number>>>;
 reliefMeters:Record<Topography,number>;
 rules:GeographyRule[];
 neighbors:{terrain:Partial<Record<TerrainId,Partial<Record<TerrainId,number>>>>; bandStepWeights:number[]; formAffinity:number; forms?:Partial<Record<Topography,Partial<Record<Topography,number>>>>};
 clustering:number; transitionStrength:number; detail:number; maxNeighborSlope?:number;
}
const table=<T>(values:TerrainTable<T>):TerrainTable<T>=>values;
export const DEFAULT_GEOGRAPHY:GeographyConfig={
 version:1,bands:[[-8,0],[0,5],[5,15],[15,30],[30,60]],metersPerBoardUnit:50,
 elevationWeights:table({lake:[100,0,0,0,0],farmland:[0,55,35,9,1],pasture:[0,40,38,18,4],
  forest:[0,22,32,30,16],clay:[0,7,32,42,19],mountain:[0,0,4,38,58],desert:[0,30,30,25,15]}),
 formWeights:table({lake:[90,10,0,0,0,0],farmland:[65,30,5,0,0,0],pasture:[35,35,20,10,0,0],
  forest:[15,20,25,25,10,5],clay:[5,10,15,40,25,5],mountain:[0,2,3,10,35,50],desert:[35,20,20,15,8,2]}),
 surfaces:table({lake:{sand:45,gravel:35,rock:20},farmland:{fertileSoil:75,grass:20,earth:5},
  pasture:{grass:85,earth:10,gravel:5},forest:{earth:38,grass:40,rock:12,gravel:10},
  clay:{clay:68,earth:18,gravel:10,rock:4},mountain:{rock:70,gravel:25,earth:5},desert:{sand:75,earth:15,gravel:10}}),
 reliefMeters:{flat:.2,gentlyRolling:1,rolling:2.5,hilly:5,rugged:9,steep:14},
 rules:[{terrain:'farmland',minBand:3,forms:['rolling','hilly','rugged','steep'],forbid:true},
  {terrain:'forest',forms:['rugged','steep'],surfaceBoost:{rock:2},vegetationScale:.65}],
 neighbors:{terrain:{forest:{forest:1.8},mountain:{mountain:2},clay:{clay:1.6},farmland:{pasture:1.3},pasture:{farmland:1.3}},
  bandStepWeights:[1,.8,.3,.12,.03],formAffinity:1.4},
 clustering:.8,transitionStrength:.85,detail:.7,maxNeighborSlope:.65
};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const smooth=(n:number)=>{const t=clamp(n,0,1);return t*t*(3-2*t);};
const hash=(seed:number,x:number,y:number,z=0)=>{let h=seed^Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647);
 h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
/** Continuous seeded noise in Cartesian space, including on the unit sphere. */
export function geographicalNoise(seed:number,x:number,y:number,z=0):number{
 const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),u=smooth(x-a),v=smooth(y-b),w=smooth(z-c);
 const mix=(p:number,q:number,t:number)=>p+(q-p)*t;
 const plane=(k:number)=>mix(mix(hash(seed,a,b,k),hash(seed,a+1,b,k),u),mix(hash(seed,a,b+1,k),hash(seed,a+1,b+1,k),u),v);
 return mix(plane(c),plane(c+1),w);
}
export function validateGeographyConfig(c:GeographyConfig):void{
 const finite=(n:unknown)=>typeof n==='number'&&Number.isFinite(n);
 const weight=(n:unknown)=>finite(n)&&(n as number)>=0&&(n as number)<=1000;
 if(!c||c.version!==1||!Array.isArray(c.bands)||c.bands.length!==5||
  c.bands.some((b,i)=>!Array.isArray(b)||b.length!==2||!b.every(finite)||b[0]!>=b[1]!||(i>0&&b[0]!==c.bands[i-1]![1]))||
  c.bands[0]![1]!==0||(c.maxNeighborSlope!==undefined&&(!finite(c.maxNeighborSlope)||c.maxNeighborSlope<=0))||!finite(c.metersPerBoardUnit)||c.metersPerBoardUnit<=0||
  ![c.clustering,c.transitionStrength,c.detail].every(n=>finite(n)&&n>=0&&n<=1))throw Error('Invalid geographical ranges.');
 for(const terrain of GEOGRAPHICAL_TERRAINS){
  const b=c.elevationWeights?.[terrain],f=c.formWeights?.[terrain],s=c.surfaces?.[terrain];
  if(!Array.isArray(b)||b.length!==5||!b.every(weight)||!b.some(Boolean)||
   !Array.isArray(f)||f.length!==6||!f.every(weight)||!f.some(Boolean)||!s||
   Object.entries(s).some(([k,v])=>!SURFACES.includes(k as Surface)||!weight(v))||!Object.values(s).some(Boolean))throw Error('Invalid terrain weights: '+terrain);
 }
 if(c.neighbors?.forms&&Object.entries(c.neighbors.forms).some(([a,row])=>!TOPOGRAPHIES.includes(a as Topography)||!row||Object.entries(row).some(([b,w])=>!TOPOGRAPHIES.includes(b as Topography)||!weight(w))))throw Error('Invalid neighboring topography weights.');
 if(!c.reliefMeters||TOPOGRAPHIES.some(f=>!finite(c.reliefMeters[f])||c.reliefMeters[f]<0||c.reliefMeters[f]>10000)||
  !Array.isArray(c.rules)||!c.neighbors||!Array.isArray(c.neighbors.bandStepWeights)||c.neighbors.bandStepWeights.length!==5||
  !c.neighbors.bandStepWeights.every(weight)||!weight(c.neighbors.formAffinity)||!c.neighbors.terrain)throw Error('Invalid geographical rules.');
 for(const [a,row] of Object.entries(c.neighbors.terrain)){
  if(!GEOGRAPHICAL_TERRAINS.includes(a as TerrainId)||!row||Object.entries(row).some(([b,w])=>!GEOGRAPHICAL_TERRAINS.includes(b as TerrainId)||!weight(w)))throw Error('Invalid neighbor weights.');
 }
 for(const r of c.rules){
  if(!r||(r.terrain!==undefined&&!GEOGRAPHICAL_TERRAINS.includes(r.terrain))||
   (r.minBand!==undefined&&(!Number.isInteger(r.minBand)||r.minBand<0||r.minBand>4))||
   (r.maxBand!==undefined&&(!Number.isInteger(r.maxBand)||r.maxBand<0||r.maxBand>4))||
   (r.minBand??0)>(r.maxBand??4)||r.forms?.some(f=>!TOPOGRAPHIES.includes(f))||
   (r.vegetationScale!==undefined&&(!weight(r.vegetationScale)||r.vegetationScale>1))||
   (r.surfaceBoost&&Object.entries(r.surfaceBoost).some(([s,w])=>!SURFACES.includes(s as Surface)||!weight(w)))||
   (r.forbid!==undefined&&r.forbid!==true))throw Error('Invalid geographical constraint.');
 }
 for(const terrain of GEOGRAPHICAL_TERRAINS){
  const possible=c.elevationWeights[terrain].some((w,b)=>w>0&&c.formWeights[terrain].some((v,f)=>v>0&&!c.rules.some(r=>
   r.forbid&&(!r.terrain||r.terrain===terrain)&&b>=(r.minBand??0)&&b<=(r.maxBand??4)&&(!r.forms||r.forms.includes(TOPOGRAPHIES[f]!)))));
  if(!possible)throw Error('No permitted elevation and form for '+terrain);
 }
}
export interface GeographyInputCell {id:string; randomKey?:string; elevationTargetMeters?:number; terrain:TerrainId; position:readonly [number,number,number]; neighbors:string[]}
export interface GeographicalCell {
 id:string; gameplayType:TerrainId; baseElevationBand:Band; baseElevationMeters:number; topography:Topography;
 localReliefMeters:number; surfaces:Record<Surface,number>; vegetationScale:number;
}
export interface GeographyIssue {code:'scenarioAdjacency'|'steepTransition';severity:'scenarioOverride'|'aesthetic';cells:[string,string];message:string}
export interface GeographyDiagnostics {warnings:string[]; hardFailures:string[]; issues:GeographyIssue[]; bands:number[]; forms:Record<Topography,number>}
export interface GeographicalLayers {version:1; seed:number; config:GeographyConfig; cells:Record<string,GeographicalCell>; diagnostics:GeographyDiagnostics}
const stableHash=(s:string)=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const ruleMatches=(r:GeographyRule,t:TerrainId,b:number,f:Topography)=> (!r.terrain||r.terrain===t)&&b>=(r.minBand??0)&&b<=(r.maxBand??4)&&(!r.forms||r.forms.includes(f));
function pick(weights:number[],random:number):number{
 const total=weights.reduce((a,b)=>a+b,0);if(total<=0)throw Error('No compatible geographical choice.');
 let n=random*total;for(let i=0;i<weights.length;i++){n-=weights[i]!;if(n<0)return i;}for(let i=weights.length-1;i>=0;i--)if(weights[i]!>0)return i;throw Error('No compatible geographical choice.');
}
/** Gameplay classifications are inputs and are never changed by this generator.
 * Positions use continuous board coordinates or unit-sphere coordinates scaled to cell units.
 */
export function generateGeographicalLayers(input:GeographyInputCell[],seed:number,config:GeographyConfig=DEFAULT_GEOGRAPHY):GeographicalLayers{
 validateGeographyConfig(config);
 if(!Number.isSafeInteger(seed)||new Set(input.map(c=>c.id)).size!==input.length)throw Error('Invalid geographical input.');
 const ordered=input.slice().sort((a,b)=>a.id.localeCompare(b.id)),byId=new Map(ordered.map(c=>[c.id,c]));
 for(const c of ordered)if(!GEOGRAPHICAL_TERRAINS.includes(c.terrain)||c.position.some(n=>!Number.isFinite(n))||c.neighbors.some(n=>!byId.has(n)))throw Error('Invalid geographical cell.');
 const cells:Record<string,GeographicalCell>={},broad=new Map<string,number>();
 const jitter=(c:GeographyInputCell,salt:number)=>{
  const [x,y,z]=c.position;
  const spatial=geographicalNoise(seed^salt,x*.36+7,y*.36+13,z*.36+19);
  const local=hash(seed^stableHash(c.randomKey??c.id),salt,17);
  return local*(1-config.clustering*.8)+spatial*config.clustering*.8;
 };
 for(const c of ordered){const [x,y,z]=c.position;
  broad.set(c.id,.72*geographicalNoise(seed,x*.27,y*.27,z*.27)+.28*geographicalNoise(seed^731,x*.72,y*.72,z*.72));}
 const bands=new Map<string,number>();
 // Synchronous passes make results independent of input order.
 for(let pass=0;pass<3;pass++){
  const next=new Map<string,number>();
  for(const c of ordered){
   const weights=config.elevationWeights[c.terrain].map((w,b)=>{
    if(!w)return 0;
    const target=c.elevationTargetMeters;
    const range=config.bands[b]!;
    const targetDistance=target===undefined?0:Math.max(range[0]-target,target-range[1],0)/Math.max(1,range[1]-range[0]);
    const targetPreference=Math.exp(-targetDistance*5);
    const broadPreference=Math.exp(-Math.abs(b-(broad.get(c.id)!*4))*config.clustering*2);
    const neighbor=c.neighbors.reduce((sum,id)=>{
     const other=bands.get(id);if(other===undefined)return sum;
     const affinity=config.neighbors.terrain[c.terrain]?.[byId.get(id)!.terrain]??1;
     return sum+Math.log(Math.max(.001,config.neighbors.bandStepWeights[Math.abs(b-other)]!))*Math.min(4,affinity);
    },0)/Math.max(1,c.neighbors.length);
    return w*targetPreference*broadPreference*Math.exp(neighbor*config.transitionStrength);
   });
   // Exclude bands which cannot support any permitted form.
   for(let b=0;b<5;b++)if(!config.formWeights[c.terrain].some((w,f)=>w>0&&!config.rules.some(r=>r.forbid&&ruleMatches(r,c.terrain,b,TOPOGRAPHIES[f]!))))weights[b]=0;
   next.set(c.id,pick(weights,jitter(c,17+pass*23)));
  }
  bands.clear();for(const [id,b] of next)bands.set(id,b);
 }
 const forms=new Map<string,number>();
 for(let pass=0;pass<3;pass++){
  const next=new Map<string,number>();
  for(const c of ordered){
   const band=bands.get(c.id)!;
   const weights=config.formWeights[c.terrain].map((w,f)=>{
    if(config.rules.some(r=>r.forbid&&ruleMatches(r,c.terrain,band,TOPOGRAPHIES[f]!)))return 0;
    const affinity=c.neighbors.reduce((sum,id)=>{
     const other=forms.get(id);if(other===undefined)return sum;
     const preference=config.neighbors.forms?.[TOPOGRAPHIES[f]!]?.[TOPOGRAPHIES[other]!];
     return sum+(preference===undefined?-Math.abs(f-other)*Math.log(Math.max(.001,config.neighbors.formAffinity))/2:Math.log(Math.max(.001,preference)));
    },0)/Math.max(1,c.neighbors.length);
    return w*Math.exp(affinity*config.transitionStrength);
   });
   next.set(c.id,pick(weights,jitter(c,71)));
  }
  forms.clear();for(const [id,f] of next)forms.set(id,f);
 }
 // Explicit zero entries in the form matrix prohibit adjacent form pairs.
 // Assign in stable order after the preference passes. Conflicting custom
 // matrices are reported rather than silently producing prohibited pairs.
 if(config.neighbors.forms){
  const assigned=new Map<string,number>();
  for(const c of ordered){
   const band=bands.get(c.id)!;
   const weights=config.formWeights[c.terrain].map((w,f)=>{
    const form=TOPOGRAPHIES[f]!;
    if(config.rules.some(r=>r.forbid&&ruleMatches(r,c.terrain,band,form)))return 0;
    let factor=1;
    for(const id of c.neighbors){
     const other=assigned.get(id);if(other===undefined)continue;
     const neighbor=TOPOGRAPHIES[other]!;
     const a=config.neighbors.forms?.[form]?.[neighbor],b=config.neighbors.forms?.[neighbor]?.[form];
     if(a===0||b===0)return 0;
     factor*=Math.sqrt((a??1)*(b??1));
    }
    return w*factor;
   });
   if(!weights.some(Boolean))throw Error('Conflicting neighboring topography constraints at '+c.id);
   assigned.set(c.id,pick(weights,jitter(c,71)));
  }
  forms.clear();for(const [id,f] of assigned)forms.set(id,f);
 }
 const diagnostics:GeographyDiagnostics={warnings:[],hardFailures:[],issues:[],bands:[0,0,0,0,0],
  forms:{flat:0,gentlyRolling:0,rolling:0,hilly:0,rugged:0,steep:0}};
 for(const c of ordered){
  const band=bands.get(c.id)! as Band;
  const form=TOPOGRAPHIES[forms.get(c.id)!]!;
  const [min,max]=config.bands[band]!;
  const natural=min+(max-min)*(.2+.6*broad.get(c.id)!);
  const elevation=c.elevationTargetMeters===undefined?natural:
   clamp(c.elevationTargetMeters*.9+natural*.1,min+1e-6,max-1e-6);
  const surfaces=Object.fromEntries(SURFACES.map(s=>[s,config.surfaces[c.terrain][s]??0])) as Record<Surface,number>;
  let vegetationScale=1;
  for(const r of config.rules)if(ruleMatches(r,c.terrain,band,form)){
   for(const [s,m] of Object.entries(r.surfaceBoost??{}))surfaces[s as Surface]*=m;
   vegetationScale*=r.vegetationScale??1;
  }
  const sum=Object.values(surfaces).reduce((a,b)=>a+b,0);
  if(!sum)throw Error('Surface constraints eliminate all materials for '+c.terrain+' / '+form);
  for(const s of SURFACES)surfaces[s]/=sum;
  cells[c.id]={id:c.id,gameplayType:c.terrain,baseElevationBand:band,baseElevationMeters:elevation,
   topography:form,localReliefMeters:config.reliefMeters[form],surfaces,vegetationScale};
  diagnostics.bands[band]!++;diagnostics.forms[form]++;
 }
 for(const c of ordered)for(const n of c.neighbors)if(c.id<n){
  const other=byId.get(n)!;
  const issue=(code:GeographyIssue['code'],severity:GeographyIssue['severity'],message:string)=>{
   diagnostics.issues.push({code,severity,cells:[c.id,n],message});
   diagnostics.warnings.push(message+': '+c.id+' / '+n);
  };
  if(config.neighbors.terrain[c.terrain]?.[other.terrain]===0||config.neighbors.terrain[other.terrain]?.[c.terrain]===0)
   issue('scenarioAdjacency','scenarioOverride','Scenario adjacency overrides preference');
  const distance=Math.hypot(...c.position.map((v,i)=>v-other.position[i]!))*config.metersPerBoardUnit;
  const difference=Math.abs(cells[c.id]!.baseElevationMeters-cells[n]!.baseElevationMeters);
  if(distance>0&&difference/distance>(config.maxNeighborSlope??.65))
   issue('steepTransition','aesthetic','Steep base elevation transition ('+Math.round(difference)+' m)');
 }
 return {version:1,seed,config:structuredClone(config),cells,diagnostics};
}

export const GEOGRAPHY_PRESETS=['classicBalanced','gentleLowlands','rollingCountryside','mountainous','highlandPlateau','coastal','archipelago','rugged'] as const;
export type GeographyPreset=typeof GEOGRAPHY_PRESETS[number];
/** Presets change physical preferences only. They never alter the scenario's tile bag. */
export function geographyPreset(preset:GeographyPreset):GeographyConfig{
 if(!GEOGRAPHY_PRESETS.includes(preset))throw Error('Unknown geography preset.');
 const c=structuredClone(DEFAULT_GEOGRAPHY);
 const bias=(bands:number[],forms:number[])=>{
  for(const t of GEOGRAPHICAL_TERRAINS)if(t!=='lake'){
   c.elevationWeights[t]=c.elevationWeights[t].map((w,i)=>w*bands[i]!);
   c.formWeights[t]=c.formWeights[t].map((w,i)=>w*forms[i]!);
  }
 };
 if(preset==='gentleLowlands')bias([1,4,2,.5,.15],[4,3,1,.5,.25,.15]);
 if(preset==='rollingCountryside')bias([1,2,3,1,.5],[1,3,4,2,1,1]);
 if(preset==='mountainous')bias([1,.5,1,3,4],[.5,.7,1,2,4,4]);
 if(preset==='highlandPlateau')bias([1,.3,1,3,5],[4,2,1,.7,.5,.5]);
 if(preset==='coastal'){c.transitionStrength=.9;c.clustering=.8;bias([1,4,2,.7,.3],[2,3,2,1,1,1]);}
 if(preset==='archipelago'){c.clustering=.35;c.detail=.8;bias([1,3,2,1,1],[2,2,2,1,1,1]);}
 if(preset==='rugged'){c.detail=1;bias([1,1,1,2,2],[.5,.7,1,3,4,5]);}
 validateGeographyConfig(c);return c;
}
const sphereTopologies=new Map<number,SphereTopology>();
export function flatGeographyInputs(world:WorldGraph):GeographyInputCell[]{
 const neighbors=new Map<string,string[]>();
 for(const e of Object.values(world.connections))if(e.kind==='perimeter'&&e.adjacentTileIds.length===2){
  const [a,b]=e.adjacentTileIds as [string,string];
  neighbors.set(a,[...neighbors.get(a)??[],b]);neighbors.set(b,[...neighbors.get(b)??[],a]);
 }
 const binding=world.sphericalRegion;
 let topology:SphereTopology|undefined;
 if(binding){
  topology=sphereTopologies.get(binding.resolution);
  if(!topology){topology=createSphereTopology(binding.resolution);sphereTopologies.set(binding.resolution,topology);}
 }
 const scale=topology?Math.sqrt(Object.keys(topology.cells).length/(4*Math.PI)):1;
 return Object.values(world.tiles).map(t=>{
  const source=binding?.tileToCell[t.id],p=source?topology?.cells[source]?.position:undefined;
  return {id:t.id,randomKey:source,terrain:t.terrainId,
  position:p?p.map(v=>v*scale) as unknown as SphereVector:[1.5*t.q,Math.sqrt(3)*(t.r+t.q/2),0] as const,neighbors:neighbors.get(t.id)??[]};
 });

}
/** Attach a physical field after the authoritative scenario layout has been generated. */
export function applyGeographicalLayers(world:WorldGraph,config:GeographyConfig=DEFAULT_GEOGRAPHY):WorldGraph{
 const layers=generateGeographicalLayers(flatGeographyInputs(world),world.sphericalRegion?.planetSeed??(world.seed^0x51e7),config);
 return attachGeographicalLayers(world,layers);
}
/** Attach a sampled field to a regional graph without changing gameplay topology. */
export function attachGeographicalLayers(world:WorldGraph,layers:GeographicalLayers):WorldGraph{
 const config=layers.config;
 const units=config.metersPerBoardUnit,tiles:Record<string,number>={},nodes:Record<string,number>={};
 for(const c of Object.values(layers.cells))tiles[c.id]=c.baseElevationMeters/units;
 for(const n of Object.values(world.nodes)){
  const ids=n.adjacentTileIds,water=ids.some(id=>world.tiles[id]?.terrainId==='lake'),
   land=ids.some(id=>world.tiles[id]?.terrainId!=='lake');
  nodes[n.id]=n.type==='center'?tiles[ids[0]!]!:water&&land?0:
   ids.reduce((sum,id)=>sum+tiles[id]!,0)/Math.max(1,ids.length);
 }
 const elevation:WorldElevation={version:1,config:{...structuredClone(DEFAULT_ELEVATION),seed:world.seed,verticalScale:1},tiles,nodes};
 return {...world,geographicalLayers:layers,elevation};
}
/** Compact overlapping kernels blend physical properties across cell edges. */
function nearbyLayers(world:WorldGraph,x:number,y:number){
 const layers=world.geographicalLayers;if(!layers)return [];
 const q=Math.round(2*x/3),r=Math.round(y/Math.sqrt(3)-x/3),list:{cell:GeographicalCell;weight:number}[]=[];
 for(let dq=-2;dq<=2;dq++)for(let dr=-2;dr<=2;dr++){
  const t=world.tiles[`${q+dq},${r+dr}`];if(!t)continue;
  const d=Math.hypot(x-1.5*t.q,y-Math.sqrt(3)*(t.r+t.q/2))/2.15;
  if(d>=1)continue;
  const cell=layers.cells[t.id];if(cell)list.push({cell,weight:(1-d*d)**3});
 }
 return list;
}
export function sampleLayeredRelief(world:WorldGraph,x:number,y:number):number{
 const projected=sampleProjectedGeography(world,x,y);
 if(projected)return projected.reliefMeters/world.geographicalProjection!.metersPerBoardUnit;
 const layers=world.geographicalLayers;if(!layers)return 0;
 const list=nearbyLayers(world,x,y),sum=list.reduce((n,v)=>n+v.weight,0);if(!sum)return 0;
 const amplitude=list.reduce((n,v)=>n+v.cell.localReliefMeters*v.weight*(v.cell.gameplayType==='lake'?0:1),0)/sum;
 const n=geographicalNoise(layers.seed^1321,x*.9,y*.9)*2-1;
 const fine=geographicalNoise(layers.seed^937,x*2.3,y*2.3)*2-1;
 return amplitude*(n*.75+fine*.25*layers.config.detail)/layers.config.metersPerBoardUnit;
}
export function sampleLayeredSurface(world:WorldGraph,x:number,y:number,slope=0):Record<Surface,number>|undefined{
 const projected=sampleProjectedGeography(world,x,y);
 if(projected)return projected.surfaces;
 if(!world.geographicalLayers)return undefined;
 const list=nearbyLayers(world,x,y),out=Object.fromEntries(SURFACES.map(s=>[s,0])) as Record<Surface,number>;
 let total=0,water=0;
 for(const {cell,weight} of list){total+=weight;if(cell.gameplayType==='lake')water+=weight;
  for(const s of SURFACES)out[s]+=cell.surfaces[s]*weight;}
 if(!total)return undefined;
 for(const s of SURFACES)out[s]/=total;
 const exposure=smooth((slope-.18)/.85)*.55*(1-water/total);
 for(const s of SURFACES)out[s]*=1-exposure;
 out.rock+=exposure;
 return out;
}
export function layeredSurfaceChannels(s:Record<Surface,number>):[number,number,number,number]{
 return [s.grass,s.fertileSoil+s.earth+s.clay,s.rock+s.gravel,s.sand];
}

export type GeographyVector=readonly [number,number,number];
export interface SphericalGeographySample {position:GeographyVector;baseElevationMeters:number;localReliefMeters:number;surfaces:Record<Surface,number>}
export interface SphericalGeographyProjection {
 seed:number; scale:number; metersPerBoardUnit:number; origin:GeographyVector; east:GeographyVector; north:GeographyVector;
 spacing:number; samples:SphericalGeographySample[];
}
const sphericalIndexes=new WeakMap<readonly SphericalGeographySample[],{scale:number;buckets:Map<string,SphericalGeographySample[]>}>();
function nearbySphericalSamples(samples:readonly SphericalGeographySample[],scale:number,p:number[]){
 let index=sphericalIndexes.get(samples);
 if(!index||index.scale!==scale){
  const buckets=new Map<string,SphericalGeographySample[]>();
  for(const sample of samples){
   const key=sample.position.map(v=>Math.floor(v*scale/2.15)).join(',');
   const bucket=buckets.get(key)??[];bucket.push(sample);buckets.set(key,bucket);
  }
  index={scale,buckets};sphericalIndexes.set(samples,index);
 }
 const [x,y,z]=p.map(v=>Math.floor(v*scale/2.15)) as [number,number,number],near:SphericalGeographySample[]=[];
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
  const bucket=index.buckets.get([x+i,y+j,z+k].join(','));if(bucket)near.push(...bucket);
 }
 return near;
}
/** Sample the canonical planetary field in Cartesian coordinates. */
export function sampleSphericalField(samples:readonly SphericalGeographySample[],seed:number,scale:number,direction:GeographyVector){
 const length=Math.hypot(...direction);if(!Number.isFinite(length)||length===0)throw Error('Invalid direction.');
 const p=direction.map(v=>v/length);
 const surfaces=Object.fromEntries(SURFACES.map(s=>[s,0])) as Record<Surface,number>;
 let elevation=0,relief=0,total=0;
 for(const cell of nearbySphericalSamples(samples,scale,p)){
  const d=Math.hypot(...cell.position.map((v,i)=>(v-p[i]!)*scale));
  if(d>=2.15)continue;
  const w=(1-(d/2.15)**2)**3;
  total+=w;elevation+=w*cell.baseElevationMeters;relief+=w*cell.localReliefMeters;
  for(const s of SURFACES)surfaces[s]+=w*cell.surfaces[s];
 }
 if(!total)return undefined;
 for(const s of SURFACES)surfaces[s]/=total;
 const n=geographicalNoise(seed^1321,p[0]!*scale*.9,p[1]!*scale*.9,p[2]!*scale*.9)*2-1;
 const fine=geographicalNoise(seed^937,p[0]!*scale*2.3,p[1]!*scale*2.3,p[2]!*scale*2.3)*2-1;
 return {baseElevationMeters:elevation/total,reliefMeters:relief/total*(n*.8+fine*.2),surfaces};
}
export function sampleSphericalLayers(planet:import('./spherical').Planet,direction:GeographyVector){
 const samples=Object.values(planet.topology.cells).map(c=>({...planet.layers.cells[c.id]!,position:c.position}));
 const result=sampleSphericalField(samples,planet.seed,Math.sqrt(samples.length/(4*Math.PI)),direction);
 if(!result)throw Error('No spherical field coverage.');return result;
}
/** Regional charts share the same planet-space function and a small halo of
 * canonical samples. The chart axes only convert local coordinates to directions. */
const lastProjectionSample=new WeakMap<WorldGraph,{x:number;y:number;value:ReturnType<typeof sampleSphericalField>}>();
export function sampleProjectedGeography(world:WorldGraph,x:number,y:number){
 const p=world.geographicalProjection;if(!p)return undefined;
 const cached=lastProjectionSample.get(world);if(cached?.x===x&&cached.y===y)return cached.value;
 const d=p.origin.map((v,i)=>v+p.spacing*(p.east[i]!*x+p.north[i]!*y)) as unknown as GeographyVector;
 const value=sampleSphericalField(p.samples,p.seed,p.scale,d);
 lastProjectionSample.set(world,{x,y,value});return value;
}
export interface GeographicalRiver {width:number;points:{x:number;y:number;height:number}[]}
/** Shared downstream-facing river controls for carving and presentation. */
export function riverControlPoints(world:WorldGraph,course:readonly string[]){
 return routeRiverControls(world,course,(x,y)=>sampleBaseTerrainHeight(world,x,y));
}
/** The scenario course remains authoritative. This profile only changes the surface. */
export function attachRiverValleys(world:WorldGraph,courses:readonly (readonly string[])[]):void{
 delete world.geographicalRivers;
 const rivers:GeographicalRiver[]=[];
 for(const course of courses){
  if(course.length<2)continue;
  const points=smoothRiverControls(riverControlPoints(world,course),8).map(p=>({...p,height:sampleHeightForRiver(world,p.x,p.y)}));
  if(points.length<2)continue;
  points[0]!.height-=.035;
  for(let i=1;i<points.length;i++){
   const a=points[i-1]!,b=points[i]!,step=Math.hypot(b.x-a.x,b.y-a.y);
   b.height=Math.min(b.height-.035/8,a.height-step*.015);
  }
  rivers.push({width:.32,points});
 }
 world.geographicalRivers=rivers;
}
export function carveRiverValleys(world:WorldGraph,x:number,y:number,height:number):number{
 let result=height;
 for(const river of world.geographicalRivers??[]){
  for(let i=1;i<river.points.length;i++){
   const a=river.points[i-1]!,b=river.points[i]!,dx=b.x-a.x,dy=b.y-a.y;
   const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
   const distance=Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
   if(distance>=river.width)continue;
   const bed=a.height+(b.height-a.height)*t,weight=1-smooth(distance/river.width);
   result=Math.min(result,height+Math.min(0,bed-height)*weight);
  }
 }
 return result;
}

/** Half width of the visible river bank. The wider carved valley can still
 * support vegetation. */
export const RIVER_SURFACE_HALF_WIDTH=.115;
/** Test the visible channel and bank, with an optional object footprint. */
export function riverOccupies(world:WorldGraph,x:number,y:number,margin=0):boolean{
 for(const river of world.geographicalRivers??[])for(let i=1;i<river.points.length;i++){
  const a=river.points[i-1]!,b=river.points[i]!,dx=b.x-a.x,dy=b.y-a.y;
  const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
  if(Math.hypot(x-a.x-t*dx,y-a.y-t*dy)<Math.min(river.width,RIVER_SURFACE_HALF_WIDTH)+margin)return true;
 }
 return false;
}
