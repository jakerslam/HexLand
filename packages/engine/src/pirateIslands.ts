import {analyzeMaritimeGeography,seededRandom,type ResourceId,type TerrainId,type WorldGraph} from '@hexlands/world';
import {createCoastalWorld,shorePorts} from './headingNewShores';

// Seafarers 2025, pp. 16–17. Coordinates follow the printed diagram.
const land:readonly (readonly [string,TerrainId,number?,boolean?])[]=[
 ['-1,-3','pasture',11,true],['0,-3','mountain',6],['3,-3','farmland',4],['4,-3','clay',5],
 ['-2,-2','clay'],['1,-2','desert'],['3,-2','mountain',9],['4,-2','forest',10],
 ['-3,-1','farmland',4],['0,-1','desert'],['2,-1','forest',3],['3,-1','pasture',8],['4,-1','forest',5],
 ['-2,0','mountain',8],['1,0','farmland',6],['2,0','clay',9],['3,0','pasture',12],
 ['-4,1','farmland',10],['-1,1','desert'],['1,1','pasture',11],['2,1','forest',8],['3,1','pasture',9],
 ['-4,2','clay'],['-1,2','pasture'],['1,2','mountain',5],['2,2','forest',2],
 ['-4,3','pasture',3,true],['-3,3','mountain',6],['0,3','farmland',10],['1,3','clay',4]
];
export const PIRATE_HOME='3,0';
export const PIRATE_MAIN=land.filter(([id])=>['3,-3','4,-3','3,-2','4,-2','2,-1','3,-1','4,-1','1,0','2,0','3,0','1,1','2,1','3,1','1,2','2,2','0,3','1,3'].includes(id)).map(([id])=>id);
export const PIRATE_WEST=land.filter(([id])=>!PIRATE_MAIN.includes(id)).map(([id])=>id);
export function createPirateIslandsWorld(seed:number){
 const world=createCoastalWorld(seed,land);
 // The two hills and the pasture in the central waters carry no number discs.
 // They are non-producing in this scenario.
 return world;
}

/** Transform world coordinates into the coordinate system of the printed map. */
export function pirateDiagramPoint(x:number,y:number){
 return {x:556+57.35*x+33.11*y,y:434-33.333*x+57.735*y};
}
export function pirateDiagramNode(world:WorldGraph,x:number,y:number){
 return Object.values(world.nodes).filter(n=>n.type==='vertex').sort((a,b)=>{
  const p=pirateDiagramPoint(a.x,a.y),q=pirateDiagramPoint(b.x,b.y);
  return Math.hypot(p.x-x,p.y-y)-Math.hypot(q.x-x,q.y-y);
 })[0]!.id;
}
export const PIRATE_SITES=[
 {fort:[268,69],beach:[441,167],start:[729,199]},
 {fort:[212,299],beach:[326,369],start:[671,369]},
 {fort:[212,549],beach:[326,499],start:[671,499]},
 {fort:[268,799],beach:[441,767],start:[729,669]}
] as const;
// Clockwise circuit through the central sea hexes.
export const PIRATE_FLEET_PATH=['1,-3','2,-3','2,-2','1,-1','0,0','0,1','0,2','-1,3','-2,3','-2,2','-2,1','-1,0','-1,-1','0,-2'];

/** The eight printed port positions are on the eastern island. Shuffle types only. */
export function pirateIslandsPorts(world:WorldGraph,seed:number){
 const geo=analyzeMaritimeGeography(world),main=new Set(PIRATE_MAIN);
 const edges=Object.values(world.connections).filter(e=>e.kind==='perimeter'&&geo.connectionTypes[e.id]==='coast'&&e.adjacentTileIds.some(id=>main.has(id))&&e.adjacentTileIds.length===2);
 const targets=[[681,175],[795,150],[925,240],[985,434],[985,625],[925,725],[795,795],[670,375]];
 const used=new Set<string>();
 const pairs:[string,string][]=[];
 for(const [x,y] of targets){
  const distance=(e:typeof edges[number])=>{
   const a=world.nodes[e.fromNodeId]!,b=world.nodes[e.toNodeId]!,p=pirateDiagramPoint((a.x+b.x)/2,(a.y+b.y)/2);
   return Math.hypot(p.x-x!,p.y-y!);
  };
  const edge=edges.filter(e=>!used.has(e.fromNodeId)&&!used.has(e.toNodeId)).sort((a,b)=>distance(a)-distance(b))[0];
  if(!edge)throw Error('Missing Pirate Islands port.');
  used.add(edge.fromNodeId);used.add(edge.toNodeId);pairs.push([edge.adjacentTileIds.find(id=>main.has(id))!,edge.adjacentTileIds.find(id=>!main.has(id))!]);
 }
 const types:(ResourceId|undefined)[]=['wood','brick','ore','wheat','wool',undefined,undefined,undefined],random=seededRandom(seed^0x50495241);
 for(let i=types.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[types[i],types[j]]=[types[j],types[i]];}
 return shorePorts(world,pairs.map(([a,b],i)=>[a,b,types[i]] as const));
}
