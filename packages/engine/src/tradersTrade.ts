import {generateWorld,seededRandom,type WorldGraph,type TerrainId} from '@hexlands/world';
import {RULESET} from '@hexlands/content';
export type Commodity='sand'|'tools'|'glass'|'marble';
export type TradeLocation='castle'|'glassworks'|'quarry';
export const TRADE_TILES:Record<TradeLocation,string>={castle:'-2,0',glassworks:'0,2',quarry:'2,-2'};
export const WAGON_UPGRADE_COSTS=[{wood:1,wool:1,ore:1},{wood:1,wool:1,ore:1},{wood:2,wool:1,ore:1},{wood:2,wool:1,ore:1}] as const;
export const WAGON_MOVEMENT=[4,5,6,7,7] as const;
export const WAGON_DRIVE_MIN=[7,6,5,4,3] as const;
export const TRADE_DELIVERY:Record<Commodity,TradeLocation>={sand:'glassworks',tools:'quarry',glass:'castle',marble:'castle'};
export interface TradeWagon {nodeId:string;level:number;cargo?:Commodity;delivered:number;remaining:number;extended:boolean;arrived:boolean;attempted:string[];journeys:number}
export interface TradersTradeState {
 locations:Record<TradeLocation,string>;blockedEdges:string[];interiorEdges:string[];barbarians:Record<string,string>;
 wagons:Record<string,TradeWagon>;stacks:Record<TradeLocation,Commodity[]>;gold:Record<string,number>;goldSupply:number;goldPurchases:Record<string,number>;
 pendingBarbarian?:'roll'|'knight'|'knightBeforeRoll';
}
export function createTradersTradeWorld(seed:number):WorldGraph{
 const rand=seededRandom(seed^0x54524144),shuffle=<T>(a:T[])=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j]!,a[i]!];}return a;};
 const ids=new Set(Object.values(TRADE_TILES)),layout:Record<string,TerrainId>={};
 for(const id of ids)layout[id]='desert';
 const terrain:TerrainId[]=['forest','forest','forest','forest','clay','clay','clay','mountain','mountain','mountain','pasture','pasture','pasture','farmland','farmland','farmland'];
 // Sixteen ordinary hexes remain on the board.
 terrain.push('farmland');shuffle(terrain);
 let i=0;for(let q=-2;q<=2;q++)for(let r=Math.max(-2,-q-2);r<=Math.min(2,-q+2);r++){const id=q+','+r;if(!layout[id])layout[id]=terrain[i++]!;}
 return generateWorld(seed,2,{terrainCounts:{forest:4,clay:3,mountain:3,pasture:3,farmland:3,desert:3},
  productivityWeights:RULESET.generation.productivityWeights,terrainLayout:layout,productivityTokens:[3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11]});
}
export function createTradersTradeState(world:WorldGraph,seed:number,players:string[]):TradersTradeState{
 const rand=seededRandom(seed^0x43415247),blockedEdges:string[]=[],interiorEdges:string[]=[];
 for(const tile of Object.values(TRADE_TILES)){
  const perimeter=Object.values(world.connections).filter(e=>e.kind==='perimeter'&&e.adjacentTileIds.includes(tile)&&e.adjacentTileIds.length===1);
  blockedEdges.push(...perimeter.map(e=>e.id));
  const center=world.nodes['c:'+tile]!;
  const spokes=Object.values(world.connections).filter(e=>e.kind==='interior'&&e.adjacentTileIds.includes(tile))
   .sort((a,b)=>{
    const distance=(e:typeof a)=>{const n=world.nodes[e.fromNodeId===center.id?e.toNodeId:e.fromNodeId]!;return Math.hypot(n.x,n.y);};
    return distance(a)-distance(b)||a.id.localeCompare(b.id);
   });
  interiorEdges.push(...spokes.slice(0,4).map(e=>e.id));
 }
 const available=Object.values(world.connections).filter(e=>e.kind==='perimeter'&&e.adjacentTileIds.length===2&&!blockedEdges.includes(e.id));
 const shuffled=[...available];for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j]!,shuffled[i]!];}
 const stack=(a:Commodity[])=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j]!,a[i]!];}return a;};
 return {locations:{...TRADE_TILES},blockedEdges,interiorEdges,barbarians:Object.fromEntries(shuffled.slice(0,3).map((e,i)=>['barbarian'+i,e.id])),
  wagons:Object.fromEntries(players.map(id=>[id,{nodeId:'',level:0,delivered:0,remaining:0,extended:false,arrived:false,attempted:[],journeys:1}])),
  stacks:{castle:stack([...Array<Commodity>(6).fill('tools'),...Array<Commodity>(6).fill('sand')]),
   glassworks:stack([...Array<Commodity>(6).fill('glass'),...Array<Commodity>(6).fill('tools')]),
   quarry:stack([...Array<Commodity>(6).fill('sand'),...Array<Commodity>(6).fill('marble')])},
  gold:Object.fromEntries(players.map(id=>[id,5])),goldSupply:100-players.length*5,goldPurchases:Object.fromEntries(players.map(id=>[id,0]))};
}
export function tradeEdgeCost(world:WorldGraph,s:TradersTradeState,roads:Record<string,{ownerId:string}>,playerId:string,edgeId:string){
 const e=world.connections[edgeId];if(!e||s.blockedEdges.includes(edgeId)||e.kind==='interior'&&!s.interiorEdges.includes(edgeId))return;
 const road=roads[edgeId],barbarian=Object.values(s.barbarians).includes(edgeId);
 return {mp:(road?1:2)+(barbarian?2:0),gold:road&&road.ownerId!==playerId?1:0,recipient:road?.ownerId};
}
export function tradeWagonMoves(world:WorldGraph,s:TradersTradeState,roads:Record<string,{ownerId:string}>,playerId:string,extraWheat=0){
 const w=s.wagons[playerId]!;if(!w.nodeId||w.arrived)return [];
 const result:{edgeId:string;nodeId:string;mp:number;gold:number;recipient?:string;extend?:true}[]=[];
 for(const e of Object.values(world.connections)){
  if(e.fromNodeId!==w.nodeId&&e.toNodeId!==w.nodeId)continue;
  const cost=tradeEdgeCost(world,s,roads,playerId,e.id);if(!cost||cost.gold>s.gold[playerId]!)continue;
  const extend=cost.mp>w.remaining&&!!extraWheat&&!w.extended;
  if(cost.mp>w.remaining+(extend?2:0))continue;
  result.push({...cost,edgeId:e.id,nodeId:e.fromNodeId===w.nodeId?e.toNodeId:e.fromNodeId,...(extend?{extend:true}:{})});
 }
 return result;
}
export function tradeLocationAt(s:TradersTradeState,nodeId:string):TradeLocation|undefined{
 return (Object.keys(s.locations) as TradeLocation[]).find(k=>'c:'+s.locations[k]===nodeId);
}
export function resolveTradeArrival(s:TradersTradeState,playerId:string){
 const w=s.wagons[playerId]!,location=tradeLocationAt(s,w.nodeId);if(!location)return;
 w.arrived=true;
 if(w.cargo&&TRADE_DELIVERY[w.cargo]===location){
  delete w.cargo;w.delivered++;
  const gold=Math.min(s.goldSupply,w.level+1);s.gold[playerId]!+=gold;s.goldSupply-=gold;
 }
 if(!w.cargo)w.cargo=s.stacks[location].pop();
}
/** Find the cheapest legal route to a useful plaza using current road ownership and gold. */
export function tradeWagonPlan(world:WorldGraph,s:TradersTradeState,roads:Record<string,{ownerId:string}>,playerId:string){
 const w=s.wagons[playerId]!,targets=(Object.keys(s.locations) as TradeLocation[]).filter(k=>w.cargo?TRADE_DELIVERY[w.cargo]===k:s.stacks[k].length>0).map(k=>'c:'+s.locations[k]);
 const distances=new Map<string,number>([[w.nodeId,0]]),first=new Map<string,string>(),visited=new Set<string>();
 while(true){
  const node=[...distances].filter(([id])=>!visited.has(id)).sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0]))[0];
  if(!node)return;
  const [id,dist]=node;if(targets.includes(id)&&id!==w.nodeId)return first.get(id);
  visited.add(id);
  for(const e of Object.values(world.connections)){
   if(e.fromNodeId!==id&&e.toNodeId!==id)continue;
   const cost=tradeEdgeCost(world,s,roads,playerId,e.id);if(!cost||cost.gold>s.gold[playerId]!)continue;
   const next=e.fromNodeId===id?e.toNodeId:e.fromNodeId,nd=dist+cost.mp+cost.gold*2;
   if(nd<(distances.get(next)??Infinity)){distances.set(next,nd);first.set(next,first.get(id)??e.id);}
  }
 }
}
export function tradeBarbarianEdges(world:WorldGraph,s:TradersTradeState){
 return Object.values(world.connections).filter(e=>!Object.values(s.barbarians).includes(e.id)&&
  !s.blockedEdges.includes(e.id)&&(e.kind==='perimeter'||s.interiorEdges.includes(e.id))).map(e=>e.id);
}
