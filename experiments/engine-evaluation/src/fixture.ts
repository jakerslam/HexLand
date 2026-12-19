import {terrainSurfaceHeight} from '../../../packages/renderer/src/terrain/terrainPlacement';
import {riverCourseCurve} from '../../../packages/renderer/src/riverPresentation';
import {createGame,type GameState} from '../../../packages/engine/src/index';
import {generateWorld,DEFAULT_GEOLOGY,axialToWorld,sampleTerrainHeight,type TerrainId} from '../../../packages/world/src/index';

export const SEED=42851;
const overrides:Record<string,TerrainId>={
 '-3,0':'mountain','-3,1':'mountain','-2,0':'mountain',
 '-2,1':'clay','-2,2':'clay','-1,1':'clay',
 '-1,-1':'forest','-1,-2':'forest','0,-2':'forest','0,-3':'forest',
 '0,0':'farmland','0,1':'farmland','1,-1':'pasture','1,0':'pasture',
 '2,-2':'lake','2,-1':'lake','2,0':'lake','3,-2':'lake','3,-1':'lake','3,0':'lake','3,1':'lake'
};
export function makeFixture(radius=3,seed=SEED):GameState{
 if(![2,3,4,8].includes(radius))throw new Error('Use radius 2, 3, 4 or 8');
 const layout:Record<string,TerrainId>={};
 for(let q=-radius;q<=radius;q++)for(let r=Math.max(-radius,-q-radius);r<=Math.min(radius,-q+radius);r++){
  const id=q+','+r;
  const roll=((Math.imul(q+113,374761393)^Math.imul(r+79,668265263)^seed)>>>0);
  layout[id]=overrides[id]??(q>=2?'lake':q<0?(r<0?(roll%4===0?'pasture':'forest'):(roll%3===0?'mountain':'clay')):r>1?'farmland':'pasture');
 }
 const world=generateWorld(seed,radius,{terrainCounts:{pasture:1},productivityWeights:{5:1},terrainLayout:layout});
 world.geology=structuredClone(DEFAULT_GEOLOGY);
 world.oceanTiles=true;
 const game=createGame({seed,ruleset:'classic',preview:true,players:[{name:'Blue',controller:'human'},{name:'Red',controller:'human'}]});
 game.world=world;game.structures={};game.roads={};game.ports=[];game.robberTileId='-3,0';
 const nodes=Object.values(world.nodes).filter(n=>n.type==='vertex');
 const used=new Set<string>();
 for(const [i,[q,r]] of [[0,0],[0,1],[-2,1],[1,-1],[-1,-1]].entries()){
  const p=axialToWorld(q!,r!);
  const node=nodes.filter(n=>n.buildable&&!used.has(n.id)&&n.adjacentTileIds.every(id=>world.tiles[id]?.terrainId!=='lake'))
   .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)||a.id.localeCompare(b.id))[0];
  if(!node)continue;
  used.add(node.id);game.structures[node.id]={id:'fixture-building-'+i,nodeId:node.id,ownerId:game.players[i%2]!.id,level:i===0?2:1};
 }
 const edges=Object.values(world.connections).filter(e=>e.kind==='perimeter'&&e.adjacentTileIds.every(id=>world.tiles[id]?.terrainId!=='lake'));
 const center=world.nodes[[...used][0]!]!;
 for(const [i,e] of edges.sort((a,b)=>{
  const d=(id:string)=>{const edge=world.connections[id]!,n=world.nodes[edge.fromNodeId]!;return Math.hypot(n.x-center.x,n.y-center.y);};
  return d(a.id)-d(b.id)||a.id.localeCompare(b.id);
 }).slice(0,5).entries())game.roads[e.id]={id:'fixture-road-'+i,connectionId:e.id,ownerId:game.players[0]!.id};
 const courses=[['-2,0','-1,0','0,-1','1,-2']].map(c=>c.filter(id=>!!world.tiles[id]));
 game.rivers={courses,riverTileIds:courses.flat(),bridgeSiteIds:[],gold:{[game.players[0]!.id]:0,[game.players[1]!.id]:0},supply:100,goldPurchases:{[game.players[0]!.id]:0,[game.players[1]!.id]:0}};
 const crossing=Object.values(world.connections).find(e=>e.kind==='perimeter'&&e.adjacentTileIds.includes('-2,0')&&e.adjacentTileIds.includes('-1,0'));
 if(crossing)game.roads[crossing.id]={id:'fixture-bridge',connectionId:crossing.id,ownerId:game.players[0]!.id,bridge:true};
 return game;
}

// A disposable action-phase fixture for testing the production command adapter.
export function makeInteractiveFixture(radius=3,seed=SEED):GameState {
 const s=makeFixture(radius,seed);
 s.phase='playing';s.turnStep='actions';s.activePlayerIndex=0;
 for(const key of Object.keys(s.players[0]!.resources) as (keyof typeof s.players[0]['resources'])[]){
  const amount=Math.min(8,s.bank[key]);s.players[0]!.resources[key]=amount;s.bank[key]-=amount;
 }
 return s;
}

export const ASSETS={
 village:'/assets/buildings/hexland-village.glb',city:'/assets/buildings/hexland-city.glb',
 harbor:'/assets/exploration/harbor.glb',ship:'/assets/ships/hexland-sail-ship.glb',
 farmer:'/assets/characters/farmer.glb',horse:'/assets/cavalry/horse.glb',rider:'/assets/cavalry/rider.glb',
 wagon:'/assets/cities-knights/models/covered-wagon.glb',fish:'/assets/aquatic/reef-fish.glb'
} as const;
export type AssetKey=keyof typeof ASSETS;
export function portableScene(radius=3,seed=SEED,game=makeFixture(radius,seed)){
 const world=game.world;
 const tiles=Object.values(world.tiles).map(t=>({id:t.id,q:t.q,r:t.r,terrain:t.terrainId,center:axialToWorld(t.q,t.r)}));
 // Each tile is sampled on concentric hex rings. Coordinates are X/Y ground,
 // Z up, in world units. Shared height samples are deterministic.
 const meshes=tiles.map(tile=>{
  const vertices:number[][]=[],triangles:number[][]=[],rings=8,sides=36;
  const add=(x:number,y:number)=>{vertices.push([x,y,tile.terrain==='lake'?-.18:terrainSurfaceHeight(world,x,y,[tile.id])]);};
  add(tile.center.x,tile.center.y);
  for(let ring=1;ring<=rings;ring++)for(let j=0;j<sides;j++){
   const edge=Math.floor(j/6),u=(j%6)/6,a=edge*Math.PI/3,b=(edge+1)*Math.PI/3;
   const x=(Math.cos(a)*(1-u)+Math.cos(b)*u)*ring/rings,y=(Math.sin(a)*(1-u)+Math.sin(b)*u)*ring/rings;
   add(tile.center.x+x,tile.center.y+y);
  }
  for(let j=0;j<sides;j++)triangles.push([0,1+j,1+(j+1)%sides]);
  for(let ring=1;ring<rings;ring++)for(let j=0;j<sides;j++){
   const a=1+(ring-1)*sides+j,b=1+(ring-1)*sides+(j+1)%sides,c=a+sides,d=b+sides;
   triangles.push([a,c,b],[b,c,d]);
  }
  return {tileId:tile.id,vertices,triangles};
 });
 const structures=Object.values(game.structures).map(s=>{const n=world.nodes[s.nodeId]!;return {...s,x:n.x,y:n.y,z:terrainSurfaceHeight(world,n.x,n.y,n.adjacentTileIds),asset:s.level===2?'city':'village'};});
 const roads=Object.values(game.roads).map(r=>{const e=world.connections[r.connectionId]!,a=world.nodes[e.fromNodeId]!,b=world.nodes[e.toNodeId]!;return {...r,from:[a.x,a.y,sampleTerrainHeight(world,a.x,a.y)],to:[b.x,b.y,sampleTerrainHeight(world,b.x,b.y)]};});
 const extras:[AssetKey,number,number,number][]=[['harbor',1.8,-1.6,.9],['ship',4,-1,1.1],['farmer',-.5,.2,.35],['horse',-1,-.3,.65],['rider',-1,-.3,.45],['wagon',-.2,1,.7],['fish',3,-.4,.25]];
 const instances=extras.map(([asset,x,y,size])=>({asset,x,y,z:asset==='ship'||asset==='fish'?0:sampleTerrainHeight(world,x,y)+(asset==='rider'?.38:0),size}));
 const rivers=game.rivers!.courses.filter(c=>c.length>=2).map(course=>{
  const curve=riverCourseCurve(world,course),vertices:number[][]=[],triangles:number[][]=[];
  for(let i=0;i<=72;i++){
   const p=curve.getPoint(i/72),d=curve.getTangent(i/72);
   for(const side of [-1,1]){
    const x=p.x-side*d.y*.17,y=p.y+side*d.x*.17;
    vertices.push([x,y,sampleTerrainHeight(world,x,y)+.047]);
   }
   if(i<72){const a=i*2;triangles.push([a,a+1,a+2],[a+1,a+3,a+2]);}
  }
  return {course,vertices,triangles};
 });
 return {schema:'hexland-benchmark-v1',rivers,seed,radius,coordinates:'X/Y ground, Z up; world units',tiles,meshes,structures,roads,riverCourses:game.rivers!.courses,assets:ASSETS,instances,
  environment:{sun:[-4,-6,10],ambient:1.5,weather:'clear',time:'noon'},
  cameras:{world:[10,-13,15],settlement:[4,-6,6],ground:[3,-5,2.5]}};
}
