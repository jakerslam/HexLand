import type {HexTile,ResourceId,TerrainId} from '@hexlands/world';

const resourceByTerrain:Partial<Record<TerrainId,ResourceId>>={forest:'wood',clay:'brick',mountain:'ore',farmland:'wheat',pasture:'wool',lake:'water'};
export function setPreviewTerrain(tile:HexTile,terrain:TerrainId){
 tile.terrainId=terrain;
 const resource=resourceByTerrain[terrain];
 if(!resource){tile.numberToken=undefined;tile.deposits=[];return;}
 tile.numberToken??=6;
 tile.deposits=[{id:`${tile.id}:preview-deposit`,resourceId:resource,productivity:tile.numberToken}];
}
