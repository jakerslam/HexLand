import {EXPEDITION_SHIP_CAPACITY,expeditionCargoSize,expeditionMovementAllowance,type ExpeditionState} from '@hexlands/engine';

/** Check public supplies and authoritative transport state after each AI command. */
export function expeditionInvariantFailure(state:ExpeditionState):string|undefined{
 for(const resource of ['wood','brick','ore','wheat','wool'] as const){
  const supply=state.resourceSupply[resource],total=supply+state.players.reduce((n,p)=>n+state.wallets[p]!.resources[resource],0);
  if(supply<0||total!==19||state.players.some(p=>state.wallets[p]!.resources[resource]<0))return 'Resource accounting: '+resource;
 }
 const gold=state.goldSupply+state.players.reduce((n,p)=>n+state.wallets[p]!.gold,0);
 if(gold!==168||state.goldSupply<0||state.players.some(p=>state.wallets[p]!.gold<0))return 'Gold accounting';
 const occupied=new Map<string,number>();
 for(const cargo of Object.values(state.cargo)){
  const owner=cargo.location.kind==='ship'?state.ships[cargo.location.id]?.ownerId:state.harbors[cargo.location.id]?.ownerId;
  if(!owner||owner!==cargo.ownerId)return 'Cargo ownership or location: '+cargo.id;
  const key=cargo.location.kind+':'+cargo.location.id;
  const size=(occupied.get(key)??0)+expeditionCargoSize(cargo.kind);
  if(size>EXPEDITION_SHIP_CAPACITY)return 'Cargo capacity: '+key;
  occupied.set(key,size);
 }
 for(const ship of Object.values(state.ships)){
  if(!state.players.includes(ship.ownerId)||!state.board.routes[ship.routeId])return 'Ship location or ownership: '+ship.id;
  if(!Number.isInteger(ship.moved)||ship.moved<0||ship.moved>expeditionMovementAllowance(state,ship))return 'Ship movement: '+ship.id;
 }
}
