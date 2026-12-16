import {axialToWorld,sampleTerrainInfluences,sampleVegetationSuitability,type TerrainTransitionSettings,type HexTile,type WorldGraph} from '@hexlands/world';
import {normalizeWoodlandSettings,type WoodlandSettings} from './woodlandSettings';

export type TreeSpecies='oak'|'pine'|'birch';
export type TreeAge='young'|'established'|'mature';
export type WoodlandProfile='open'|'mixed'|'dense'|'old-growth'|'regenerating';
export interface VegetationPoint {
 id:string;tileId:string;x:number;y:number;species:TreeSpecies;age:TreeAge;
 height:number;radius:number;trunkRadius:number;rotation:number;tint:number;
}
export const TREE_DIMENSIONS:Record<TreeSpecies,Record<TreeAge,{height:number;radius:number;trunkRadius:number}>>={
 oak:{young:{height:.65,radius:.20,trunkRadius:.035},established:{height:1.05,radius:.31,trunkRadius:.065},mature:{height:1.42,radius:.39,trunkRadius:.09}},
 pine:{young:{height:.76,radius:.16,trunkRadius:.028},established:{height:1.23,radius:.22,trunkRadius:.045},mature:{height:1.63,radius:.27,trunkRadius:.06}},
 birch:{young:{height:.64,radius:.15,trunkRadius:.025},established:{height:.99,radius:.23,trunkRadius:.038},mature:{height:1.31,radius:.28,trunkRadius:.052}}
};
export const WOODLAND_PROFILES:Record<WoodlandProfile,{density:number;pine:number;birch:number;mature:number;young:number}>={
 open:{density:.52,pine:.24,birch:.22,mature:.44,young:.18},
 mixed:{density:.78,pine:.32,birch:.24,mature:.32,young:.25},
 dense:{density:1,pine:.76,birch:.08,mature:.37,young:.22},
 'old-growth':{density:.8,pine:.31,birch:.12,mature:.76,young:.07},
 regenerating:{density:.86,pine:.32,birch:.38,mature:.10,young:.72}
};
const hash=(seed:number,x:number,y:number,salt=0)=>{
 let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed^salt,1442695041);
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;
};
const smooth=(t:number)=>t*t*(3-2*t);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
/** Smooth, seeded world-space field. It has no knowledge of tile boundaries. */
export function vegetationNoise(seed:number,x:number,y:number){
 const ix=Math.floor(x),iy=Math.floor(y),u=smooth(x-ix),v=smooth(y-iy);
 return mix(mix(hash(seed,ix,iy),hash(seed,ix+1,iy),u),mix(hash(seed,ix,iy+1),hash(seed,ix+1,iy+1),u),v);
}
export function pointInCanonicalHex(x:number,y:number,margin=0){
 return Math.sqrt(3)*Math.abs(x)+Math.abs(y)<=Math.sqrt(3)*(1-margin)+1e-9;
}
/** Nearest axial center is the canonical flat-top hex's Voronoi cell. */
export function tileAtVegetationPoint(world:WorldGraph,x:number,y:number):HexTile|undefined{
 const q=x/1.5,r=y/Math.sqrt(3)-q/2,s=-q-r;
 let rq=Math.round(q),rr=Math.round(r),rs=Math.round(s);
 const dq=Math.abs(rq-q),dr=Math.abs(rr-r),ds=Math.abs(rs-s);
 if(dq>dr&&dq>ds)rq=-rr-rs;else if(dr>ds)rr=-rq-rs;
 return world.tiles[`${rq},${rr}`];
}
const STEP=.31;
type Candidate=VegetationPoint&{priority:number;accepted:boolean};
export interface VegetationOptions{
 density?:number;profile?:WoodlandProfile;species?:'pine'|'broadleaf'|'mixed';woodland?:Partial<WoodlandSettings>;
 transitions?:TerrainTransitionSettings;
}
/** Jittered world lattice with local priority thinning. No mutable random stream
 * depends on traversal order or infrastructure, so IDs survive construction. */
export function vegetationForWorld(world:WorldGraph,options:VegetationOptions={},profileForTile?:(tile:HexTile)=>WoodlandProfile):VegetationPoint[]{
 const density=Math.max(0,Math.min(2,Number.isFinite(options.density)?options.density!:1));
 const settings=normalizeWoodlandSettings(options.woodland);
 const profile=(tile:HexTile)=>profileForTile?.(tile)??options.profile??'mixed';
 const make=(ix:number,iy:number):Candidate|null=>{
  const x=(ix+.12+.76*hash(world.seed,ix,iy,11))*STEP,y=(iy+.12+.76*hash(world.seed,ix,iy,12))*STEP;
  const tile=tileAtVegetationPoint(world,x,y);if(!tile||tile.terrainId==='lake'||tile.terrainId==='farmland'||tile.terrainId==='desert'||tile.terrainId==='clay')return null;
  if(tile.terrainId!=='forest'&&!options.transitions?.enabled)return null;
  if(tile.terrainId!=='forest'&&options.transitions?.vegetation===0)return null;
  const suitability=options.transitions?.enabled?sampleVegetationSuitability(world,x,y,options.transitions):null;
  if(tile.terrainId!=='forest'&&(!suitability||suitability<.025))return null;
  const center=axialToWorld(tile.q,tile.r),dx=x-center.x,dy=y-center.y;
  // Keep the token readable without creating a clearing in every hex center.
  if(Math.hypot(dx,dy+.48)<.26)return null;
  const cfg=WOODLAND_PROFILES[profile(tile)],field=vegetationNoise(world.seed,x*.62*settings.clusterScale/settings.clearingSize+4,y*.62*settings.clusterScale/settings.clearingSize-8);
  // Distance to a non-forest edge, using the six canonical flat-top side normals.
  let edge=1,nearTerrain='';
  for(let side=0;side<6;side++){
   const angle=(side+.5)*Math.PI/3,nx=Math.cos(angle),ny=Math.sin(angle);
   const distance=Math.sqrt(3)/2-dx*nx-dy*ny;
   const neighbor=tileAtVegetationPoint(world,center.x+nx*1.74,center.y+ny*1.74);
   if(neighbor?.terrainId!=='forest'&&distance<edge){edge=distance;nearTerrain=neighbor?.terrainId??'lake';}
  }
  const edgeFactor=suitability===null?smooth(Math.max(0,Math.min(1,edge/settings.boundaryWidth))):smooth(Math.max(0,Math.min(1,suitability)));
  if(nearTerrain==='lake'&&edge<.18)return null;
  const fieldFactor=Math.max(.08,1+(field-.62)*settings.clusterStrength*settings.clearingFrequency*1.3);
  const probability=Math.min(1,cfg.density*density*1.5*fieldFactor*(suitability===null?.46+.54*edgeFactor:edgeFactor)*(tile.terrainId==='forest'?1:options.transitions?.vegetation??0));
  if(hash(world.seed,ix,iy,13)>probability)return null;
  const speciesField=vegetationNoise(world.seed+91,x*.43,y*.43);
  const pineWeight=(options.species==='broadleaf'?0:cfg.pine)*settings.pineWeight*(nearTerrain==='mountain'?1.6:1),birchWeight=cfg.birch*settings.birchWeight,oakWeight=Math.max(0,1-cfg.pine-cfg.birch)*settings.oakWeight;
  const roll=(hash(world.seed,ix,iy,14)*.72+speciesField*.28)*(pineWeight+birchWeight+oakWeight);
  const species:TreeSpecies=options.species==='pine'?'pine':roll<pineWeight?'pine':roll<pineWeight+birchWeight?'birch':'oak';
  const youngWeight=cfg.young*settings.youngWeight,matureWeight=cfg.mature*settings.matureWeight,establishedWeight=(1-cfg.young-cfg.mature)*settings.establishedWeight;
  const ageRoll=hash(world.seed,ix,iy,15)*(youngWeight+matureWeight+establishedWeight);
  const age:TreeAge=ageRoll<youngWeight+(1-edgeFactor)*.12?'young':ageRoll>youngWeight+establishedWeight?'mature':'established';
  const dim=TREE_DIMENSIONS[species][age],variation=hash(world.seed,ix,iy,16)-.5,edgeScale=.83+.17*edgeFactor;

  return{id:`veg:${ix},${iy}`,tileId:tile.id,x,y,species,age,height:dim.height*(1+variation*.2*settings.heightVariation)*edgeScale,radius:dim.radius*(1+variation*.2*settings.widthVariation)*edgeScale,trunkRadius:dim.trunkRadius*edgeScale,rotation:hash(world.seed,ix,iy,17)*Math.PI*2*settings.rotationVariation,tint:1+(hash(world.seed,ix,iy,18)-.55)*.18*settings.colorVariation,priority:hash(world.seed,ix,iy,19),accepted:true};
 };
 const candidates=new Map<string,Candidate>();
 for(const tile of Object.values(world.tiles)){
  if(tile.terrainId!=='forest'&&(!options.transitions?.enabled||!['pasture','mountain'].includes(tile.terrainId)))continue;
  const c=axialToWorld(tile.q,tile.r);
  for(let ix=Math.floor((c.x-1)/STEP);ix<=Math.floor((c.x+1)/STEP);ix++)
   for(let iy=Math.floor((c.y-.867)/STEP);iy<=Math.floor((c.y+.867)/STEP);iy++){
    const key=`${ix},${iy}`;if(candidates.has(key))continue;
    const candidate=make(ix,iy);if(candidate)candidates.set(key,candidate);
   }
 }
 const result:VegetationPoint[]=[];
 for(const [key,candidate] of candidates){
  const [ix,iy]=key.split(',').map(Number);
  let blocked=false;
  for(let ox=-2;ox<=2&&!blocked;ox++)for(let oy=-2;oy<=2;oy++){
   const other=candidates.get(`${ix!+ox},${iy!+oy}`);if(!other||other===candidate)continue;
   if(other.priority>candidate.priority&&Math.hypot(other.x-candidate.x,other.y-candidate.y)<(other.radius+candidate.radius)*Math.max(1-settings.canopyOverlap,.25)*settings.minimumSeparation){blocked=true;break;}
  }
  if(!blocked){const {priority,accepted,...point}=candidate;result.push(point);}
 }
 return result.sort((a,b)=>a.id.localeCompare(b.id));
}
