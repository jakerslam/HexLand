import {createGame} from '@hexlands/engine';
import {generateElevation,type TerrainId} from '@hexlands/world';
import {setPreviewTerrain} from './galleryWorld';

/** Reproducible art fixture. It is never loaded as a playable match. */
export function createFlagshipScene(seed=42851){
 const game=createGame({seed,players:[{name:'Blue',controller:'human'},{name:'Red',controller:'ai'},{name:'Gold',controller:'ai'}]});
 const terrain:Record<string,TerrainId>={
  '-2,0':'forest','-2,1':'forest','-2,2':'pasture',
  '-1,-1':'forest','-1,0':'pasture','-1,1':'farmland','-1,2':'farmland',
  '0,-2':'mountain','0,-1':'mountain','0,0':'pasture','0,1':'pasture','0,2':'clay',
  '1,-2':'mountain','1,-1':'clay','1,0':'pasture','1,1':'farmland',
  '2,-2':'forest','2,-1':'pasture','2,0':'clay'
 };
 for(const tile of Object.values(game.world.tiles))setPreviewTerrain(tile,terrain[tile.id]??'pasture');
 game.world.elevation=generateElevation(game.world);
 const nodes=Object.values(game.world.nodes).filter(n=>n.type==='center'&&game.world.tiles[n.adjacentTileIds[0]!]?.terrainId==='pasture');
 const available=new Set(nodes.map(n=>n.id));
 const pick=(x:number,y:number)=>{const node=[...nodes].filter(n=>available.has(n.id)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]!;available.delete(node.id);return node;};
 const harbor=game.ports.map(port=>({port,edge:game.world.connections[port.connectionId]}))
  .filter(item=>item.edge).flatMap(item=>[item.edge!.fromNodeId,item.edge!.toNodeId].map(id=>({id,port:item.port,node:game.world.nodes[id]!})))
  .filter(item=>item.node.adjacentTileIds.every(id=>['pasture','clay'].includes(game.world.tiles[id]!.terrainId)))
  .sort((a,b)=>Math.hypot(a.node.x-2,a.node.y)-Math.hypot(b.node.x-2,b.node.y))[0];
 const sites=[pick(-1.5,.86),pick(0,1.73),pick(1.5,.86),harbor?.node??pick(2,0)];
 if(harbor)game.ports=game.ports.filter(port=>port.id===harbor.port.id);
 sites.forEach((node,i)=>{game.structures[node.id]={id:'flagship:'+node.id,nodeId:node.id,ownerId:'p1',level:i===1||i===2?2:1};});
 const edges=Object.values(game.world.connections).filter(e=>e.buildable);
 for(let i=1;i<sites.length;i++){
  const start=sites[i-1]!.id,goal=sites[i]!.id,parents=new Map<string,{node:string;edge:string}>(),distance=new Map([[start,0]]),visited=new Set<string>();
  while(!visited.has(goal)){
   const current=[...distance].filter(([id])=>!visited.has(id)).sort((a,b)=>a[1]-b[1])[0];if(!current)break;
   const [id,cost]=current;visited.add(id);
   for(const edge of edges){
    const next=edge.fromNodeId===id?edge.toNodeId:edge.toNodeId===id?edge.fromNodeId:null;if(!next||visited.has(next))continue;
    const terrain=edge.adjacentTileIds.map(t=>game.world.tiles[t]!.terrainId);
    const weight=1+terrain.reduce((n,t)=>n+(['mountain','forest','farmland'].includes(t)?2:0),0);
    if(cost+weight<(distance.get(next)??Infinity)){distance.set(next,cost+weight);parents.set(next,{node:id,edge:edge.id});}
   }
  }
  for(let n=goal;n!==start;){const parent=parents.get(n);if(!parent)break;game.roads[parent.edge]={id:'flagship:'+parent.edge,connectionId:parent.edge,ownerId:'p1'};n=parent.node;}
 }
 game.phase='playing';return game;
}
