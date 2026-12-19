import type {TerrainId,WorldGraph} from './index';
import {sampleTerrainHeight,sampleTerrainSlope} from './elevation';

export const TERRAIN_IDS:readonly TerrainId[]=['forest','farmland','pasture','clay','mountain','desert','lake'];
export interface TerrainTransitionSettings {
 version:1;enabled:boolean;rounding:number;width:number;displacement:number;frequency:number;
 elevationResponse:number;slopeResponse:number;vegetation:number;geology:number;cultivation:number;
}
export const TERRAIN_TRANSITION_PRESETS:Record<'classic'|'natural'|'cinematic'|'previous',TerrainTransitionSettings>={
 classic:{version:1,enabled:true,rounding:.4,width:.42,displacement:.19,frequency:.65,elevationResponse:.25,slopeResponse:.45,vegetation:.65,geology:.55,cultivation:.65},
 natural:{version:1,enabled:true,rounding:.7,width:.58,displacement:.24,frequency:.6,elevationResponse:.4,slopeResponse:.6,vegetation:.85,geology:.8,cultivation:.7},
 cinematic:{version:1,enabled:true,rounding:1,width:.68,displacement:.3,frequency:.55,elevationResponse:.5,slopeResponse:.7,vegetation:1,geology:1,cultivation:.8},
 previous:{version:1,enabled:false,rounding:0,width:.08,displacement:0,frequency:.65,elevationResponse:0,slopeResponse:0,vegetation:0,geology:0,cultivation:0}
};
/** Width and response are shared by both sides of a terrain pair. */
const pairs:Partial<Record<string,{width:number}>>={
 'forest|pasture':{width:1.2},'forest|mountain':{width:1.2},
 'farmland|forest':{width:.85},'farmland|pasture':{width:.85},
 'farmland|mountain':{width:.8},'clay|mountain':{width:1.15},
 'lake|mountain':{width:.55},'lake|clay':{width:.7}
};
export function getTerrainTransitionProfile(a:TerrainId,b:TerrainId){
 return pairs[[a,b].sort().join('|')]??{width:1};
}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const smooth=(v:number)=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
function hash(seed:number,x:number,y:number){
 let h=Math.imul(x,374761393)^Math.imul(y,668265263)^seed;
 h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;
}
function noise(seed:number,x:number,y:number){
 const ix=Math.floor(x),iy=Math.floor(y),u=smooth(x-ix),v=smooth(y-iy),mix=(a:number,b:number,t:number)=>a+(b-a)*t;
 return mix(mix(hash(seed,ix,iy),hash(seed,ix+1,iy),u),mix(hash(seed,ix,iy+1),hash(seed,ix+1,iy+1),u),v)*2-1;
}
export function logicalTerrainAt(world:WorldGraph,x:number,y:number){
 const q=2*x/3,r=y/Math.sqrt(3)-x/3,s=-q-r;
 let a=Math.round(q),b=Math.round(r),c=Math.round(s);
 const da=Math.abs(a-q),db=Math.abs(b-r),dc=Math.abs(c-s);
 if(da>db&&da>dc)a=-b-c;else if(db>dc)b=-a-c;
 return world.tiles[`${a},${b}`];
}
export type TerrainWeights=Record<TerrainId,number>;
const empty=():TerrainWeights=>({forest:0,farmland:0,pasture:0,clay:0,mountain:0,desert:0,lake:0});
const profileCache=new WeakMap<WorldGraph,Map<string,number>>();
function tileWidths(world:WorldGraph){
 let widths=profileCache.get(world);if(widths)return widths;
 widths=new Map();const sums=new Map<string,{sum:number;count:number}>();
 for(const edge of Object.values(world.connections))if(edge.kind==='perimeter'&&edge.adjacentTileIds.length===2){
  const [a,b]=edge.adjacentTileIds.map(id=>world.tiles[id]);if(!a||!b||a.terrainId===b.terrainId)continue;
  const width=getTerrainTransitionProfile(a.terrainId,b.terrainId).width;
  for(const tile of [a,b]){const entry=sums.get(tile.id)??{sum:0,count:0};entry.sum+=width;entry.count++;sums.set(tile.id,entry);}
 }
 for(const tile of Object.values(world.tiles)){const entry=sums.get(tile.id);widths.set(tile.id,entry?entry.sum/entry.count:1);}
 profileCache.set(world,widths);return widths;
}
/**
 * Presentation-only field. A shared world-space domain warp and smooth hex
 * distance kernels resolve all nearby regions together, including triple points.
 * No geometry, resource or gameplay classification is changed.
 */
export function sampleTerrainInfluences(world:WorldGraph,x:number,y:number,settings:TerrainTransitionSettings=TERRAIN_TRANSITION_PRESETS.classic):TerrainWeights{
 const weights=empty(),logical=logicalTerrainAt(world,x,y);
 if(!settings.enabled||settings.rounding<=0){weights[logical?.terrainId??'lake']=1;return weights;}
 const f=Math.max(.01,settings.frequency),seed=world.seed^0x6b4d39a1;
 const amplitude=clamp(settings.displacement*settings.rounding,0,.3);
 const wx=x+amplitude*(noise(seed,x*f,y*f)*.8+noise(seed+37,x*f*2,y*f*2)*.2);
 const wy=y+amplitude*(noise(seed+71,x*f,y*f)*.8+noise(seed+103,x*f*2,y*f*2)*.2);
 const q=Math.round(2*wx/3),r=Math.round(wy/Math.sqrt(3)-wx/3);
 const slope=sampleTerrainSlope(world,x,y).gradient,height=sampleTerrainHeight(world,x,y);
 const width=clamp(settings.width*(.55+.45*settings.rounding)*(1+settings.elevationResponse*Math.min(.15,Math.abs(height)))/(1+settings.slopeResponse*slope),.015,.72),widths=tileWidths(world);
 let total=0;
 for(let dq=-2;dq<=2;dq++)for(let dr=-2;dr<=2;dr++){
  const tile=world.tiles[`${q+dq},${r+dr}`];if(!tile)continue;
  const cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2),dx=wx-cx,dy=wy-cy;
  // Signed distance to the six supporting lines of a unit flat-top hex.
  const distance=Math.max(Math.abs(dy),Math.abs(Math.sqrt(3)/2*dx+.5*dy),Math.abs(Math.sqrt(3)/2*dx-.5*dy))-Math.sqrt(3)/2;
  const radius=clamp(width*(widths.get(tile.id)??1),.015,.78);
  const weight=smooth((radius-distance)/(2*radius));
  weights[tile.terrainId]+=weight;total+=weight;
 }
 if(total<1e-9){weights[logical?.terrainId??'lake']=1;return weights;}
 for(const id of TERRAIN_IDS)weights[id]/=total;
 return weights;
}
export function dominantVisualTerrain(weights:TerrainWeights):TerrainId{
 return TERRAIN_IDS.reduce((best,id)=>weights[id]>weights[best]?id:best,TERRAIN_IDS[0]!);
}
/** Distance to the nearest logical boundary between different terrain types. */
export function getTerrainBoundaryDistance(world:WorldGraph,x:number,y:number){
 let distance=Infinity;
 for(const edge of Object.values(world.connections)){
  if(edge.kind!=='perimeter'||edge.adjacentTileIds.length!==2)continue;
  const [first,second]=edge.adjacentTileIds.map(id=>world.tiles[id]?.terrainId);
  if(!first||!second||first===second)continue;
  const a=world.nodes[edge.fromNodeId],b=world.nodes[edge.toNodeId];if(!a||!b)continue;
  const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy),0,1);
  distance=Math.min(distance,Math.hypot(x-a.x-t*dx,y-a.y-t*dy));
 }
 return distance;
}
export function sampleTerrainCurvature(world:WorldGraph,x:number,y:number,step=.12){
 const center=sampleTerrainHeight(world,x,y);
 return (sampleTerrainHeight(world,x+step,y)+sampleTerrainHeight(world,x-step,y)+sampleTerrainHeight(world,x,y+step)+sampleTerrainHeight(world,x,y-step)-4*center)/(step*step);
}
export function sampleVegetationSuitability(world:WorldGraph,x:number,y:number,settings:TerrainTransitionSettings=TERRAIN_TRANSITION_PRESETS.classic){
 const w=sampleTerrainInfluences(world,x,y,settings),slope=sampleTerrainSlope(world,x,y).gradient;
 const spill=w.forest+(1-w.forest)*settings.vegetation;
 const id=logicalTerrainAt(world,x,y)?.id,scale=id?world.geographicalLayers?.cells[id]?.vegetationScale??1:1;
 return clamp(w.forest*spill/(1+slope*1.8)*(1-w.lake)*scale,0,1);
}
export function sampleGeologicalExposure(world:WorldGraph,x:number,y:number,settings:TerrainTransitionSettings=TERRAIN_TRANSITION_PRESETS.classic){
 const w=sampleTerrainInfluences(world,x,y,settings),slope=sampleTerrainSlope(world,x,y).gradient;
 return clamp(w.mountain+w.clay*.8+Math.min(1,slope)*settings.geology*(w.forest+w.pasture)*.45,0,1);
}
