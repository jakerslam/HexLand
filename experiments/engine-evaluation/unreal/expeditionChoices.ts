import {dispatchExpedition,type ExpeditionState,type ExpeditionCommand,type CargoLocation} from '../../../packages/engine/src/index';

/** Enumerate from public topology and known sites only. The reducer validates each option. */
export function expeditionChoices(s:ExpeditionState){
 const playerId=s.pendingTrade?.to??Object.keys(s.pendingDiscards)[0]??s.activePlayerId;
 const candidates:ExpeditionCommand[]=[];
 const add=(c:ExpeditionCommand)=>candidates.push(c);
 const ships=Object.values(s.ships).filter(x=>x.ownerId===playerId);
 const harbors=Object.values(s.harbors).filter(x=>x.ownerId===playerId);
 const locations:CargoLocation[]=[...ships.map(x=>({kind:'ship' as const,id:x.id})),...harbors.map(x=>({kind:'harbor' as const,id:x.id}))];
 const cargo=Object.values(s.cargo).filter(x=>x.ownerId===playerId);
 if(s.pendingTrade){add({type:'respondTrade',playerId,accept:true});add({type:'respondTrade',playerId,accept:false});}
 else if(s.phase==='discard'){
  const needed=s.pendingDiscards[playerId]??0,resources:Partial<Record<'wood'|'brick'|'ore'|'wheat'|'wool',number>>={};
  let left=needed;for(const r of ['wood','brick','ore','wheat','wool'] as const){const n=Math.min(left,s.wallets[playerId]!.resources[r]);if(n)resources[r]=n;left-=n;}
  add({type:'discard',playerId,resources});
 }else if(s.phase==='placePirate'){
  for(const tileId of s.pirateSeaTileIds)add({type:'placePirate',playerId,tileId});
 }else if(s.phase==='tradeBuild'){
  add({type:'beginMovement',playerId});add({type:'rollFish',playerId});
  for(const l of locations){add({type:'buildSettler',playerId,at:l});add({type:'buildCrew',playerId,at:l});}
  for(const x of Object.values(s.settlements))if(x.ownerId===playerId)add({type:'buildHarbor',playerId,nodeId:x.nodeId});
  for(const r of Object.values(s.board.routes)){
   if(r.ends.some(n=>harbors.some(h=>h.nodeId===n)||Object.values(s.settlements).some(x=>x.ownerId===playerId&&x.nodeId===n)||Object.entries(s.roads).some(([id,p])=>p===playerId&&s.board.routes[id]?.ends.includes(n))))
    add({type:'buildRoad',playerId,routeId:r.id});
   if(harbors.some(h=>r.ends.includes(h.nodeId)))add({type:'buildShip',playerId,routeId:r.id});
  }
  for(const give of ['wood','brick','ore','wheat','wool'] as const)
   for(const receive of ['wood','brick','ore','wheat','wool','gold'] as const)if(give!==receive)add({type:'tradeResource',playerId,give,receive});
 }else if(s.phase==='movement'){
  add({type:'endTurn',playerId});
  for(const ship of ships){
   add({type:'finishShip',playerId,shipId:ship.id});add({type:'boost',playerId,shipId:ship.id});
   const route=s.board.routes[ship.routeId];if(!route)continue;
   for(const r of Object.values(s.board.routes))if(r.id!==route.id&&r.ends.some(n=>route.ends.includes(n)))
    add({type:'move',playerId,shipId:ship.id,routeId:r.id});
   for(const nodeId of route.ends)add({type:'deploySettler',playerId,shipId:ship.id,nodeId});
   for(const h of harbors)add({type:'swap',playerId,shipId:ship.id,harborId:h.id});
   for(const [tileId] of Object.entries(s.board.known)){
    if(!route.tiles.includes(tileId))continue;
    for(const c of cargo)if(c.location.kind==='ship'&&c.location.id===ship.id){
     add({type:'placeCrew',playerId,cargoId:c.id,tileId});
     if(c.kind==='fish'||c.kind==='spice')add({type:'deliverCargo',playerId,cargoId:c.id});
    }
    add({type:'catchFish',playerId,shipId:ship.id,tileId});
    add({type:'recoverCrew',playerId,shipId:ship.id,tileId});
    add({type:'chasePirate',playerId,shipId:ship.id,tileId});
   }
  }
  for(const c of cargo)for(const to of locations)if(c.location.kind!==to.kind)add({type:'transfer',playerId,cargoId:c.id,to});
 }
 const seen=new Set<string>();
 return candidates.filter(c=>{
  const key=JSON.stringify(c);if(seen.has(key))return false;seen.add(key);
  return dispatchExpedition(s,c).ok;
 }).map(command=>{
  const {type,playerId:_,...details}=command;
  const suffix=Object.values(details).map(v=>typeof v==='object'?JSON.stringify(v):String(v)).join(' · ');
  return {command,label:type.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase())+(suffix?' · '+suffix:'')};
 });
}
