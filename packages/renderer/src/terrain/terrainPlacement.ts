import type {Structure} from '@hexlands/engine';
import {sampleTerrainHeight,sampleBaseTerrainHeight,sampleGeologicalRelief,type WorldGraph} from '@hexlands/world';
import {clayHeightAt,clayReliefForTile,clayTileSeed} from './clay/clayComposition';
import {composeMountain,type MountainPeak} from './mountain/mountainComposition';
import {mountainSurfaceHeight} from './mountain/mountainModels';

export interface TerrainPlacementOptions{mountainPeakScale?:number;clayReliefScale?:number}

const peakCache=new WeakMap<WorldGraph,Map<string,{seed:number;peaks:MountainPeak[]}>>();
const buildingHeightCache=new WeakMap<WorldGraph,Map<string,number>>();

function tileCenter(q:number,r:number){return{x:1.5*q,y:Math.sqrt(3)*(r+q/2)};}

/** Samples the deterministic surface fields used to build mountain and clay meshes. */
export function terrainSurfaceHeight(world:WorldGraph,x:number,y:number,tileIds:string[],_structures:Record<string,Structure>={},options:TerrainPlacementOptions={}):number{
 if(world.geology?.enabled&&world.geology.mode==='continuous')return sampleTerrainHeight(world,x,y);
 let height=.025;
 for(const tileId of tileIds){
  const tile=world.tiles[tileId];if(!tile)continue;
  const center=tileCenter(tile.q,tile.r),localX=x-center.x,localY=y-center.y;
  if(tile.terrainId==='mountain'){
   // Structure placement never changes peak composition. The same untouched
   // relief remains visible below roads and architectural foundations.
   let cache=peakCache.get(world);if(!cache){cache=new Map();peakCache.set(world,cache);}
   const key=`${tileId}:${options.mountainPeakScale??1}`;let composition=cache.get(key);
   if(!composition){const generated=composeMountain(world,tile,{peakScale:options.mountainPeakScale});composition={seed:generated.seed,peaks:generated.peaks};cache.set(key,composition);}
   height=Math.max(height,mountainSurfaceHeight(localX,localY,composition.peaks,composition.seed));
  }else if(tile.terrainId==='clay')height=Math.max(height,clayHeightAt(localX,localY,clayTileSeed(world,tile),clayReliefForTile(tile,options.clayReliefScale)));
 }
 // The connecting saddle fills only the space below the detailed mesh.
 // Existing peaks remain at their original elevation.
 const saddle=sampleGeologicalRelief(world,x,y);
 return Math.max(height,saddle)+sampleBaseTerrainHeight(world,x,y);
}

/** Seats a building into the highest point under its footprint without altering terrain. */
export function buildingBaseHeight(world:WorldGraph,nodeId:string,structures:Record<string,Structure>={},options:TerrainPlacementOptions={},prospectiveLevel?:1|2):number{
 const node=world.nodes[nodeId];if(!node)return .065;
 const level=prospectiveLevel??structures[nodeId]?.level??1,key=`${nodeId}:${level}:${options.mountainPeakScale??1}:${options.clayReliefScale??1}`;
 let cache=buildingHeightCache.get(world);if(!cache){cache=new Map();buildingHeightCache.set(world,cache);}
 const cached=cache.get(key);if(cached!==undefined)return cached;
 // A corner settlement sits beside the mountain. Only a center settlement
 // should be raised onto its peak.
 const landTiles=node.adjacentTileIds.filter(tileId=>world.tiles[tileId]?.terrainId!=='lake'&&(node.type==='center'||!['mountain','clay'].includes(world.tiles[tileId]?.terrainId??'')));
 if(!landTiles.length)return .065;
 const radius=level===2?.4:.31;
 let maximum=terrainSurfaceHeight(world,node.x,node.y,landTiles,structures,options);
 // Sample concentric rings to keep the shared foundation on the visible
 // terrain surface even when a peak or clay ridge runs under the buildings.
 for(const ringRadius of [radius*.5,radius])for(let sample=0;sample<24;sample++){
  const angle=sample/24*Math.PI*2,x=node.x+Math.cos(angle)*ringRadius,y=node.y+Math.sin(angle)*ringRadius;
  maximum=Math.max(maximum,terrainSurfaceHeight(world,x,y,landTiles,structures,options));
 }
 // The model's stone plinth is .055 high; tuck it slightly into the sampled
 // high point so the walls emerge from the slope instead of floating above it.
 const result=Math.max(.065,maximum-.045);cache.set(key,result);return result;
}

/** Samples a canonical road connection against the same terrain height fields. */
export function roadSurfaceHeight(world:WorldGraph,connectionId:string,t:number,structures:Record<string,Structure>={},options:TerrainPlacementOptions={}):number{
 const connection=world.connections[connectionId];if(!connection)return .035;
 const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];if(!a||!b)return .035;
 if(t<=0)return roadNodeHeight(world,a.id,structures,options);
 if(t>=1)return roadNodeHeight(world,b.id,structures,options);
 const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,terrainIds=connection.adjacentTileIds.map(tileId=>world.tiles[tileId]?.terrainId);
 if(terrainIds.includes('lake'))return .16;
 const base=terrainIds.includes('forest')?.061:.035;
 return Math.max(base,terrainSurfaceHeight(world,x,y,connection.adjacentTileIds,structures,options));
}

export function roadNodeHeight(world:WorldGraph,nodeId:string,structures:Record<string,Structure>={},options:TerrainPlacementOptions={}):number{
 const node=world.nodes[nodeId];if(!node)return .035;
 if(structures[nodeId])return buildingBaseHeight(world,nodeId,structures,options)+.025;
 const terrainIds=node.adjacentTileIds.map(tileId=>world.tiles[tileId]?.terrainId);
 if(terrainIds.includes('lake'))return .16;
 const base=terrainIds.includes('forest')?.061:.035;
 return Math.max(base,terrainSurfaceHeight(world,node.x,node.y,node.adjacentTileIds,structures,options));
}
