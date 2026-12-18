import type {GameState} from '@hexlands/engine';

/** Scenario checks for simulation reports. These never modify game state. */
export function tradeInvariantFailure(state:GameState):string|undefined {
 const trade=state.tradersTrade;
 if(!trade)return;
 const players=new Set(state.players.map(player=>player.id));
 const gold=Object.values(trade.gold);
 if(!Number.isSafeInteger(trade.goldSupply)||trade.goldSupply<0||
  gold.some(n=>!Number.isSafeInteger(n)||n<0)||trade.goldSupply+gold.reduce((a,b)=>a+b,0)!==100)
  return 'Trade gold accounting';
 const goods=new Set(['sand','tools','glass','marble']);
 const stacks=Object.values(trade.stacks).flat();
 if(stacks.some(g=>!goods.has(g)))return 'Unknown trade cargo in supply';
 let accounted=stacks.length;
 for(const [owner,wagon] of Object.entries(trade.wagons)){
  if(!players.has(owner)||!Number.isSafeInteger(wagon.level)||wagon.level<0||wagon.level>4||
   !Number.isSafeInteger(wagon.remaining)||wagon.remaining<0||
   !Number.isSafeInteger(wagon.delivered)||wagon.delivered<0||
   (wagon.nodeId&&!state.world.nodes[wagon.nodeId]))return 'Invalid trade wagon: '+owner;
  if(wagon.cargo&&!goods.has(wagon.cargo))return 'Unknown wagon cargo: '+owner;
  accounted+=Number(!!wagon.cargo)+wagon.delivered;
 }
 // The three locations start with twelve pieces each. Deliveries consume a piece.
 if(accounted!==36)return 'Trade cargo accounting';
}

/** Check the physical commodity bank independently of ordinary resource cards. */
export function citiesKnightsInvariantFailure(state:GameState):string|undefined {
 const ck=state.citiesKnights;
 if(!ck)return;
 for(const good of ['paper','cloth','coin'] as const){
  const amounts=[ck.commodityBank[good],...state.players.map(p=>ck.commodities[p.id]?.[good])];
  if(amounts.some(n=>n===undefined||!Number.isSafeInteger(n)||n<0)||
   amounts.reduce<number>((sum,n)=>sum+(n??0),0)!==12)return 'Commodity accounting: '+good;
 }
}
