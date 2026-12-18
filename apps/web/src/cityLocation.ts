import {TERRAIN_INFO} from '@hexlands/content';
import type {GameState} from '@hexlands/engine';

/** Give each owned city a stable, recognizable description for placement choices. */
export function cityLocationLabel(game:GameState,nodeId:string,cityIds:readonly string[]){
 const index=[...cityIds].sort().indexOf(nodeId)+1;
 const tiles=(game.world.nodes[nodeId]?.adjacentTileIds??[])
  .map(id=>game.world.tiles[id]).filter(tile=>tile&&tile.terrainId!=='lake');
 const terrain=tiles.map(tile=>tile?TERRAIN_INFO[tile.terrainId].label+(tile.numberToken!==undefined?' '+tile.numberToken:''):'')
  .sort().join(' · ');
 return `City ${index}${terrain?' · '+terrain:''}`;
}
