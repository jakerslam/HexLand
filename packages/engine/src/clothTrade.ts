import type {GameState} from './index';

export interface ClothVillage {nodeId:string;tileId:string;number:number;remaining:number;connectedPlayerIds:string[]}
export interface ClothState {official?:true;villages:ClothVillage[];reserve:number;holdings:Record<string,number>}

/** Original integrated adaptation: villages are coastal nodes on the
 * unexplored island. Their location is only actionable after discovery. */
export function createClothState(state:GameState,tileIds:readonly string[]):ClothState{
 const villages:ClothVillage[]=[];
 for(const tileId of [...tileIds].sort()){
  const tile=state.expansion?.fogTiles?.[tileId]??state.world.tiles[tileId];
  const node=Object.values(state.world.nodes).filter(n=>n.type==='vertex'&&n.adjacentTileIds.includes(tileId)&&!villages.some(v=>v.nodeId===n.id)).sort((a,b)=>a.id.localeCompare(b.id))[0];
  if(tile?.numberToken&&node)villages.push({nodeId:node.id,tileId,number:tile.numberToken,remaining:5,connectedPlayerIds:[]});
 }
 return {villages,reserve:10,holdings:{}};
}
export function visibleClothVillage(state:GameState,nodeId:string){
 return state.expansion?.cloth?.villages.find(v=>v.nodeId===nodeId&&!state.expansion?.fogTiles?.[v.tileId]);
}
export function syncClothTrade(state:GameState,roll?:number){
 const cloth=state.expansion?.cloth;if(!cloth)return [];
 const awards:{playerId:string;nodeId:string;amount:number;kind:'ClothTraded'|'ClothProduced'}[]=[];
 for(const village of cloth.villages){
  if(!visibleClothVillage(state,village.nodeId))continue;
  const reached:string[]=[];
  for(const player of state.players){
   const visited=new Set<string>(),queue=Object.values(state.structures).filter(s=>s.ownerId===player.id).map(s=>s.nodeId);
   const ships=Object.values(state.expansion!.ships).filter(s=>s.ownerId===player.id);
   while(queue.length){
    const node=queue.pop()!;if(visited.has(node))continue;visited.add(node);
    if(node===village.nodeId)break;
    if(state.structures[node]&&state.structures[node]!.ownerId!==player.id)continue;
    for(const ship of ships){
     const edge=state.world.connections[ship.connectionId];
     if(edge?.fromNodeId===node)queue.push(edge.toNodeId);else if(edge?.toNodeId===node)queue.push(edge.fromNodeId);
    }
   }
   if(visited.has(village.nodeId))reached.push(player.id);
  }
  const newcomers=reached.filter(id=>!village.connectedPlayerIds.includes(id));
  // Trade relationships persist after establishment.
  village.connectedPlayerIds.push(...newcomers);
  const grant=(ids:string[],kind:'ClothTraded'|'ClothProduced')=>{
   if(!village.remaining)return;
   const available=village.remaining+cloth.reserve;
   for(const playerId of ids.slice(0,available)){
    if(village.remaining>0)village.remaining--;else cloth.reserve--;
    cloth.holdings[playerId]=(cloth.holdings[playerId]??0)+1;
    awards.push({playerId,nodeId:village.nodeId,amount:1,kind});
   }
  };
  grant(newcomers,'ClothTraded');
  if(roll===village.number)grant(village.connectedPlayerIds,'ClothProduced');
 }
 return awards;
}
