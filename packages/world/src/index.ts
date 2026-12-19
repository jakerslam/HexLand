import type {GeologicalConfig} from './geology';
import type {GeographicalLayers,GeographicalRiver,SphericalGeographyProjection} from './geographicalLayers';
import {generateElevation,type WorldElevation,type ElevationConfig} from './elevation';
export type ResourceId = 'wood' | 'brick' | 'ore' | 'wheat' | 'wool' | 'water';
export type TerrainId = 'forest' | 'clay' | 'mountain' | 'farmland' | 'pasture' | 'lake' | 'desert';
export type NodeType = 'center' | 'vertex';
export interface Deposit { id: string; resourceId: ResourceId; productivity: number }
export interface HexTile { id: string; q: number; r: number; terrainId: TerrainId; numberToken?:number; additionalNumbers?:number[]; goldField?:true; deposits: Deposit[] }
export interface WorldNode { id: string; type: NodeType; x: number; y: number; adjacentTileIds: string[]; buildable: boolean }
export interface WorldConnection { id: string; fromNodeId: string; toNodeId: string; adjacentTileIds: string[]; kind: 'perimeter'|'interior'; buildable: boolean }
export interface SphericalRegionBinding {
 generatorVersion:1; planetId:string; planetSeed:number; resolution:number; radiusMeters:number;
 centerCellId:string; tileToCell:Record<string,string>; nodeToVertex:Record<string,string>; connectionToEdge:Record<string,string>; boundaryCellIds:string[];
}
export interface WorldGraph { geographicalProjection?:SphericalGeographyProjection; geographicalRivers?:GeographicalRiver[]; geographicalLayers?:GeographicalLayers; sphericalRegion?:SphericalRegionBinding; geology?:GeologicalConfig; oceanTiles?: boolean; seed: number; radius: number; tiles: Record<string,HexTile>; nodes: Record<string,WorldNode>; connections: Record<string,WorldConnection>; elevation?:WorldElevation }
export interface WorldGenerationOptions {terrainCounts:Partial<Record<TerrainId,number>>;productivityWeights:Partial<Record<number,number>>;productivityTokens?:readonly number[];terrainLayout?:Readonly<Record<string,TerrainId>>;nonProducingTerrains?:readonly TerrainId[]}

const resourceFor: Partial<Record<TerrainId, ResourceId>> = {forest:'wood',clay:'brick',mountain:'ore',farmland:'wheat',pasture:'wool',lake:'water'};
const ratings = [2,3,4,5,6,7,8,9,10,11,12];
export function seededRandom(seed:number) { let s = seed >>> 0; return () => { s += 0x6D2B79F5; let t=s; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }; }
export function hexDistance(a:{q:number;r:number},b:{q:number;r:number}) { return (Math.abs(a.q-b.q)+Math.abs(a.r-b.r)+Math.abs(a.q+a.r-b.q-b.r))/2; }
export function axialToWorld(q:number,r:number) { return {x:1.5*q,y:Math.sqrt(3)*(r+q/2)}; }
// Flat-top corners in an integer lattice matching axialToWorld. Integer
// coordinates give neighbors canonical shared vertex IDs without trig.
const cornerOffsets = [[2,0],[1,1],[-1,1],[-2,0],[-1,-1],[1,-1]] as const;
export function generateWorld(seed:number,radius:number,generation:WorldGenerationOptions,elevationConfig:Partial<ElevationConfig>={}):WorldGraph {
  const rand=seededRandom(seed), coords:{q:number;r:number}[]=[];
  for(let q=-radius;q<=radius;q++) for(let r=Math.max(-radius,-q-radius);r<=Math.min(radius,-q+radius);r++) coords.push({q,r});
  const base=(Object.entries(generation.terrainCounts) as [TerrainId,number][]).filter(([,count])=>Number.isFinite(count)&&count>0),total=base.reduce((sum,[,count])=>sum+count,0);
  if(!total)throw new Error('World generation requires at least one positive terrain count.');
  const scaled=base.map(([terrain,count],i)=>({terrain,i,exact:count*coords.length/total}));let remainder=coords.length-scaled.reduce((sum,item)=>sum+Math.floor(item.exact),0);
  scaled.sort((a,b)=>(b.exact-Math.floor(b.exact))-(a.exact-Math.floor(a.exact))||a.i-b.i);
  const bag:TerrainId[]=[],target=scaled.map(item=>[item.terrain,Math.floor(item.exact)+(remainder-->0?1:0)] as [TerrainId,number]);
  for(const [terrain,count] of target) for(let i=0;i<count;i++) bag.push(terrain);
  if(bag.length!==coords.length)throw new Error('World generation terrain counts do not match the map size.');
  for(let i=bag.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
  if(generation.terrainLayout){
    for(let i=0;i<coords.length;i++){
      const {q,r}=coords[i]!,terrain=generation.terrainLayout[`${q},${r}`];
      if(!terrain||!['forest','clay','mountain','farmland','pasture','lake','desert'].includes(terrain))throw new Error('Scenario layout must specify a valid terrain for every hex.');
      bag[i]=terrain;
    }
  }
  const nonProducing=new Set<TerrainId>(['desert',...(generation.nonProducingTerrains??[])]);
  const productiveIndexes=bag.flatMap((terrain,index)=>nonProducing.has(terrain)?[]:[index]),tokenValues:number[]=[];
  if(generation.productivityTokens){if(generation.productivityTokens.length!==productiveIndexes.length)throw new Error('The number of productivity tokens must match the productive terrain count.');tokenValues.push(...generation.productivityTokens);}
  else {const weights=ratings.map(rating=>Math.max(0,generation.productivityWeights[rating]??0)),weightTotal=weights.reduce((sum,weight)=>sum+weight,0);if(!weightTotal)throw new Error('World generation requires a positive productivity weight.');for(let i=0;i<productiveIndexes.length;i++){const roll=rand()*weightTotal;let cumulative=0,rating=ratings[0];for(let k=0;k<weights.length;k++){cumulative+=weights[k];if(roll<cumulative){rating=ratings[k];break;}}tokenValues.push(rating);}}
  const shuffleTokens=()=>{for(let i=tokenValues.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[tokenValues[i],tokenValues[j]]=[tokenValues[j],tokenValues[i]];}};
  const tokenAt=new Map<number,number>();if(generation.productivityTokens){
    const byCoord=new Map(coords.map((coord,index)=>[`${coord.q},${coord.r}`,index])),productiveIndexByTile=new Map(productiveIndexes.map((tileIndex,index)=>[tileIndex,index]));
    const hasInvalidNeighbors=()=>{
      for(let index=0;index<productiveIndexes.length;index++){
        const tileIndex=productiveIndexes[index],coord=coords[tileIndex],token=tokenValues[index];
        for(const [dq,dr] of [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]]){
          const neighborTile=byCoord.get(`${coord.q+dq},${coord.r+dr}`);if(neighborTile===undefined||neighborTile<tileIndex)continue;
          const neighborIndex=productiveIndexByTile.get(neighborTile);if(neighborIndex===undefined)continue;
          const neighborToken=tokenValues[neighborIndex];
          if(token===neighborToken||((token===6||token===8)&&(neighborToken===6||neighborToken===8)))return true;
        }
      }
      return false;
    };
    for(let attempt=0;attempt<4096;attempt++){shuffleTokens();if(!hasInvalidNeighbors())break;if(attempt===4095)throw new Error('Could not place the number tokens without adjacent red or matching numbers.');}
    productiveIndexes.forEach((tileIndex,index)=>tokenAt.set(tileIndex,tokenValues[index]));
  }
  const tiles:Record<string,HexTile>={}; const nodes:Record<string,WorldNode>={}; const connections:Record<string,WorldConnection>={};
  const addNode=(id:string,type:NodeType,x:number,y:number,tileId:string)=>{const n=nodes[id]??{id,type,x,y,adjacentTileIds:[],buildable:false};if(!n.adjacentTileIds.includes(tileId))n.adjacentTileIds.push(tileId);nodes[id]=n;};
  const addConnection=(a:string,b:string,kind:'perimeter'|'interior',tileId:string)=>{const [from,to]=[a,b].sort();const id=`${kind}:${from}|${to}`;const c=connections[id]??{id,fromNodeId:from,toNodeId:to,adjacentTileIds:[],kind,buildable:true};if(!c.adjacentTileIds.includes(tileId))c.adjacentTileIds.push(tileId);connections[id]=c;};
  coords.forEach(({q,r},i)=>{const id=`${q},${r}`,terrainId=bag[i],p=axialToWorld(q,r),numberToken=generation.productivityTokens?tokenAt.get(i):tokenValues[productiveIndexes.indexOf(i)],resource=nonProducing.has(terrainId)?undefined:resourceFor[terrainId],deposits:Deposit[]=resource&&numberToken!==undefined?[{id:`${id}:deposit`,resourceId:resource,productivity:numberToken}]:[];tiles[id]={id,q,r,terrainId,numberToken,deposits};const center=`c:${id}`;addNode(center,'center',p.x,p.y,id);
    const corners:{id:string;x:number;y:number}[]=[];for(const [dx,dy] of cornerOffsets){const vx=3*q+dx,vy=2*r+q+dy;const vertexId=`v:${vx},${vy}`;const x=vx/2,y=vy*Math.sqrt(3)/2;corners.push({id:vertexId,x,y});addNode(vertexId,'vertex',x,y,id);addConnection(center,vertexId,'interior',id);}
    for(let k=0;k<6;k++)addConnection(corners[k].id,corners[(k+1)%6].id,'perimeter',id);
  });
  for(const n of Object.values(nodes)){n.buildable=n.adjacentTileIds.some(id=>tiles[id].terrainId!=='lake');}
  for(const c of Object.values(connections)){c.buildable=c.kind==='perimeter'?c.adjacentTileIds.some(id=>tiles[id].terrainId!=='lake'):c.adjacentTileIds.every(id=>tiles[id].terrainId!=='lake');}
  const world:WorldGraph={seed,radius,tiles,nodes,connections};world.elevation=generateElevation(world,elevationConfig);return world;
}

export * from './orientation';
export * from './environment';
export * from './worldClock';
export * from './maritimeGeography';

export * from './elevation';

export * from './terrainInfluence';
export * from './graphicsQuality';
export * from './mobileGraphics';
export * from './surfaceMaterialWeights';
export * from './islandLayout';

export * from './explicitWorld';

export * from './weather';
export * from './atmosphere';

export * from './geology';

export * from './spherical';

export * from './regionalView';
export * from './sphereRegion';
export * from './geographyGraph';
export * from './geographicalLayers';

export * from './geographicalLayers';
