import {seededRandom,type TerrainId,type ResourceId,type WorldGraph} from '@hexlands/world';
import {createCoastalWorld,shorePorts} from './headingNewShores';
import type {GameState,Port,DevelopmentCardType} from './index';

// The large island is shuffled as specified in the 2025 rulebook.
export const FORGOTTEN_MAIN=['-3,0','-2,0','-1,0','0,0','1,0','2,0','-3,1','-2,1','-1,1','0,1','1,1','2,1','-4,2','-3,2','-2,2','-1,2','0,2','1,2'];
const outer:readonly (readonly [string,TerrainId,boolean?])[]=[
 ['-1,-2','pasture',true],['0,-2','mountain'],['2,-2','desert'],['3,-2','mountain'],['4,-2','farmland'],
 ['4,0','pasture'],['3,2','forest'],['-4,4','desert'],['-3,4','clay'],['-1,4','clay'],['0,4','desert'],['1,4','pasture',true]
];
const portEdges:readonly (readonly [string,string])[]=[
 ['-1,-2','-1,-3'],['2,-2','2,-3'],['4,0','5,-1'],['3,2','3,3'],['-4,4','-5,5'],['-1,4','-1,5']
];
const vpEdges:readonly (readonly [string,string])[]=[
 ['-1,-2','0,-3'],['2,-2','3,-3'],['4,-2','5,-3'],['4,0','5,0'],['3,2','4,2'],['-4,4','-4,5'],['-1,4','-2,5'],['1,4','1,5']
];
const cardEdges:readonly (readonly [string,string])[]=[
 ['-1,-2','-2,-2'],['4,-2','5,-2'],['-4,4','-5,4'],['1,4','2,4']
];
export function createForgottenWorld(seed:number){
 const random=seededRandom(seed^0x46545249);
 const shuffle=<T>(v:readonly T[])=>{const a=[...v];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j]!,a[i]!];}return a;};
 const terrain=shuffle<TerrainId>([...Array(4).fill('forest'),...Array(4).fill('pasture'),...Array(4).fill('farmland'),...Array(3).fill('clay'),...Array(3).fill('mountain')]);
 const numbers=[2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12];
 let tokens:number[]=[];
 for(let attempt=0;attempt<10000;attempt++){
  const candidate=shuffle(numbers);
  // The eastern three hexes cannot carry 5, 6, 8 or 9. Red discs cannot touch.
  if(['2,0','2,1','1,2'].some(id=>[5,6,8,9].includes(candidate[FORGOTTEN_MAIN.indexOf(id)]!)))continue;
  const red=FORGOTTEN_MAIN.filter((_,i)=>[6,8].includes(candidate[i]!));
  if(red.some((a,i)=>red.slice(i+1).some(b=>{const [q,r]=a.split(',').map(Number),[s,t]=b.split(',').map(Number);return Math.max(Math.abs(q!-s!),Math.abs(r!-t!),Math.abs(q!+r!-s!-t!))===1;})))continue;
  tokens=candidate;break;
 }
 if(!tokens.length)throw Error('Could not assign Forgotten Tribe number discs.');
 return createCoastalWorld(seed,[...FORGOTTEN_MAIN.map((id,i)=>[id,terrain[i]!,tokens[i]!] as const),...outer.map(([id,t,g])=>[id,t,undefined,g] as const)]);
}
function edgeFor(world:WorldGraph,[a,b]:readonly [string,string]){
 const edge=Object.values(world.connections).find(e=>e.kind==='perimeter'&&e.adjacentTileIds.includes(a)&&e.adjacentTileIds.includes(b));
 if(!edge)throw Error('Missing Forgotten Tribe edge '+a+' / '+b);
 return edge.id;
}
export function createForgottenRewards(world:WorldGraph,seed:number,deck:DevelopmentCardType[]){
 const resources:ResourceId[]=['wood','brick','ore','wheat','wool'];
 const random=seededRandom(seed^0x504f5254);
 for(let i=resources.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[resources[i],resources[j]]=[resources[j]!,resources[i]!];}
 const kinds: (ResourceId|undefined)[]=[...resources,undefined];
 for(let i=kinds.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[kinds[i],kinds[j]]=[kinds[j],kinds[i]];}
 const ports:Port[]=shorePorts(world,portEdges).map((p,i)=>({id:'forgotten-port:'+i,connectionId:p.connectionId,ratio:kinds[i]?2:3,...(kinds[i]?{resourceId:kinds[i]}:{})}));
 const vpEdgesLeft=vpEdges.map(pair=>edgeFor(world,pair));
 const cards=deck.splice(0,4);
 return {vpEdges:vpEdgesLeft,cardEdges:Object.fromEntries(cardEdges.map((pair,i)=>[edgeFor(world,pair),cards[i]!])),portTokens:ports,heldPorts:{} as Record<string,Port[]>,points:{} as Record<string,number>};
}
export type ForgottenRewards=ReturnType<typeof createForgottenRewards>;
export function forgottenPortOptions(state:GameState,playerId:string,portId:string):string[]{
 const held=state.forgotten?.heldPorts[playerId]?.find(p=>p.id===portId);if(!held)return [];
 const occupied=state.ports.map(p=>state.world.connections[p.connectionId]!);
 return Object.values(state.world.connections).filter(e=>e.kind==='perimeter'&&e.adjacentTileIds.some(id=>state.world.tiles[id]?.terrainId==='lake')&&
  e.adjacentTileIds.some(id=>state.world.tiles[id]?.terrainId!=='lake')&&
  [e.fromNodeId,e.toNodeId].some(n=>state.structures[n]?.ownerId===playerId)&&
  !occupied.some(o=>[o.fromNodeId,o.toNodeId].some(n=>n===e.fromNodeId||n===e.toNodeId))).map(e=>e.id).sort();
}
export function collectForgottenReward(state:GameState,edgeId:string,playerId:string){
 const f=state.forgotten;if(!f)return undefined;
 let reward:'victory'|'card'|'port'|undefined;
 if(f.vpEdges.includes(edgeId)){f.vpEdges=f.vpEdges.filter(id=>id!==edgeId);f.points[playerId]=(f.points[playerId]??0)+1;reward='victory';}
 const type=f.cardEdges[edgeId];
 if(type){delete f.cardEdges[edgeId];state.players.find(p=>p.id===playerId)!.developmentCards.push({id:'forgotten-card:'+edgeId,type,boughtTurn:state.turnCount,played:false});reward='card';}
 const port=f.portTokens.find(p=>p.connectionId===edgeId);
 if(port){f.portTokens=f.portTokens.filter(p=>p.id!==port.id);state.ports=state.ports.filter(p=>p.id!==port.id);(f.heldPorts[playerId]??=[]).push(port);reward='port';}
 return reward;
}
