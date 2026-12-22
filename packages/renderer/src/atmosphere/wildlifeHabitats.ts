import {axialToWorld,logicalTerrainAt,type HexTile,type Point2,type TerrainId,type WorldGraph} from '@hexlands/world';

export const WILDLIFE_TERRAIN:Record<'deer'|'hen'|'rabbit'|'woodlandBird'|'butterfly',readonly TerrainId[]>={
 deer:['forest','pasture'],
 hen:['pasture','farmland'],
 rabbit:['forest','pasture'],
 woodlandBird:['forest','pasture','farmland'],
 butterfly:['pasture','farmland'],
};

export function wildlifeTerrainAllows(species:keyof typeof WILDLIFE_TERRAIN,tile:HexTile|undefined){
 return !!tile&&!tile.goldField&&WILDLIFE_TERRAIN[species].includes(tile.terrainId);
}

const neighbors=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]] as const;

export interface DeerCorridor{start:Point2;end:Point2;heading:number;seconds:number}

export function findDeerCorridor(world:WorldGraph,home:HexTile,start:Point2,hidden:ReadonlySet<string>,clear:(p:Point2,tile:HexTile)=>boolean,order:number){
 const candidates=neighbors.map(([q,r])=>world.tiles[`${home.q+q},${home.r+r}`])
  .filter((tile):tile is HexTile=>!!tile&&wildlifeTerrainAllows('deer',tile)&&!hidden.has(tile.id));
 // Prefer crossings between different biomes, with a stable choice among like neighbors.
 candidates.sort((a,b)=>Number(a.terrainId===home.terrainId)-Number(b.terrainId===home.terrainId));
 const alternate=candidates.filter(tile=>tile.terrainId!==home.terrainId);
 const same=candidates.filter(tile=>tile.terrainId===home.terrainId);
 const rotate=(list:HexTile[])=>{const index=Math.floor(order*list.length);return [...list.slice(index),...list.slice(0,index)];};
 for(const destination of [...rotate(alternate),...rotate(same)]){
  const end=axialToWorld(destination.q,destination.r);
  const dx=end.x-start.x,dy=end.y-start.y,length=Math.hypot(dx,dy);
  const steps=Math.max(1,Math.ceil(length/.075));
  let valid=true;
  for(let i=0;i<=steps;i++){
   const p={x:start.x+dx*i/steps,y:start.y+dy*i/steps},tile=logicalTerrainAt(world,p.x,p.y);
   if(!tile||tile.id!==home.id&&tile.id!==destination.id||!clear(p,tile)){valid=false;break;}
  }
  if(valid)return {start,end,heading:Math.atan2(dy,dx),seconds:length/.127};
 }
}

/** Stroll out, pause and turn, then walk back along the same clear trail. */
export function sampleDeerCorridor(route:DeerCorridor,time:number,offset:number){
 const walk=route.seconds,cycle=(walk+3)*2;
 const t=(time+offset*cycle)%cycle,returning=t>=walk+3,leg=t%(walk+3);
 const u=Math.min(1,leg/walk),progress=u*u*(3-2*u),p=returning?1-progress:progress;
 const turn=Math.max(0,(leg-walk-1.5)/1.5);
 const yaw=route.heading+(Number(returning)+turn)*Math.PI;
 return {x:route.start.x+(route.end.x-route.start.x)*p,y:route.start.y+(route.end.y-route.start.y)*p,heading:yaw,walking:leg<walk};
}
