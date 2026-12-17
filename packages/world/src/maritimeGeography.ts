import type {WorldGraph,TerrainId} from './index';
export interface MaritimeGeography {
 islands:Record<string,number>;
 islandByTile:Record<string,string>;
 connectionTypes:Record<string,'land'|'coast'|'sea'|'outside'>;
}
const cache=new WeakMap<WorldGraph,Map<string,MaritimeGeography>>();
/** Classify canonical perimeter edges and connected land regions. Water types
 * are explicit so Classic lakes need not acquire maritime gameplay behavior. */
export function analyzeMaritimeGeography(world:WorldGraph,waterTerrains:readonly TerrainId[]=['lake']):MaritimeGeography{
 const key=[...waterTerrains].sort().join(',');
 let entries=cache.get(world);if(!entries){entries=new Map();cache.set(world,entries);}
 const cached=entries.get(key);if(cached)return cached;
 const water=new Set(waterTerrains),land=(id:string)=>!!world.tiles[id]&&!water.has(world.tiles[id]!.terrainId);
 const adjacent=new Map<string,string[]>(),connectionTypes:MaritimeGeography['connectionTypes']={};
 for(const edge of Object.values(world.connections)){
  if(edge.kind!=='perimeter'){connectionTypes[edge.id]='outside';continue;}
  const ids=edge.adjacentTileIds,landIds=ids.filter(land),waterIds=ids.filter(id=>!land(id));
  connectionTypes[edge.id]=ids.length<2&&waterIds.length?'outside':landIds.length&&waterIds.length?'coast':landIds.length?'land':waterIds.length?'sea':'outside';
  if(landIds.length===2){for(const id of landIds){const list=adjacent.get(id)??[];list.push(landIds.find(other=>other!==id)!);adjacent.set(id,list);}}
 }
 const islandByTile:Record<string,string>={},islands:Record<string,number>={};
 for(const id of Object.keys(world.tiles).sort()){
  if(!land(id)||islandByTile[id])continue;
  const island=`island:${id}`,queue=[id];islandByTile[id]=island;let size=0;
  for(let i=0;i<queue.length;i++){const current=queue[i]!;size++;for(const next of adjacent.get(current)??[])if(!islandByTile[next]){islandByTile[next]=island;queue.push(next);}}
  islands[island]=size;
 }
 const result={islands,islandByTile,connectionTypes};entries.set(key,result);return result;
}
