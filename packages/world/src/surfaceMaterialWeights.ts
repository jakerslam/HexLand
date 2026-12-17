import type {TerrainWeights} from './terrainInfluence';
/** Presentation weights for grass, soil, rock and sand, independent of tile identity. */
export function terrainSurfaceWeights(w:TerrainWeights,slope:number,geology:number):[number,number,number,number]{
 const t=Math.max(0,Math.min(1,(slope-.3)/.85)),exposure=t*t*(3-2*t)*Math.max(0,Math.min(1,geology))*.7;
 const weights:[number,number,number,number]=[w.pasture*(1-exposure),(w.forest*(1-exposure))+w.farmland+w.clay,w.mountain+(w.pasture+w.forest)*exposure,w.desert];
 const sum=weights.reduce((a,b)=>a+b,0);
 return sum>1e-8?weights.map(v=>v/sum) as typeof weights:[1,0,0,0];
}
