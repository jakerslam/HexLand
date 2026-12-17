import {createGame,dispatch,commandRejectionReason,type GameState,type GameCommand} from './index';
import type {ProgressCardId} from '@hexlands/content';

export const CITIES_SCENARIOS=[
 'Commodity production','City improvements','Knight recruitment','Knight activation','Knight promotion',
 'Knight movement','Knight displacement','Robber eviction','Barbarian advancement','Successful defense',
 'Failed defense','City downgrade','City walls','Metropolis construction','Merchant placement','Progress cards'
] as const;
export type CitiesScenario=typeof CITIES_SCENARIOS[number];

/** Deterministic development fixtures. Subsequent actions use the normal command dispatcher. */
export function createCitiesScenario(name:CitiesScenario,seed=42851):GameState {
 let state=createGame({seed,ruleset:'citiesKnights',players:['Amber','Azure','Violet'].map(name=>({name,controller:'human'}))});
 const run=(command:GameCommand)=>{const r=dispatch(state,command);if(!r.ok)return false;state=r.state;return true;};
 while(state.phase==='setup'){
  const playerId=state.players[state.activePlayerIndex]!.id;
  const command:GameCommand|undefined=state.pendingSetupSettlementNodeId
   ?Object.keys(state.world.connections).map(connectionId=>({type:'buildRoad' as const,playerId,connectionId})).find(c=>!commandRejectionReason(state,c))
   :Object.keys(state.world.nodes).map(nodeId=>({type:'buildSettlement' as const,playerId,nodeId})).find(c=>!commandRejectionReason(state,c));
  if(!command||!run(command))throw new Error('Could not initialize scenario.');
 }
 state.turnStep='actions';const id=state.players[0]!.id;
 const stock=()=>{
  for(const r of ['wood','brick','ore','wheat','wool'] as const){const n=Math.min(8-state.players[0]!.resources[r],state.bank[r]);state.players[0]!.resources[r]+=n;state.bank[r]-=n;}
  for(const c of ['paper','cloth','coin'] as const){const n=Math.min(8-state.citiesKnights!.commodities[id]![c],state.citiesKnights!.commodityBank[c]);state.citiesKnights!.commodities[id]![c]+=n;state.citiesKnights!.commodityBank[c]-=n;}
 };
 stock();
 if(name==='Commodity production')state.turnStep='awaitRoll';
 const city=Object.values(state.structures).find(s=>s.ownerId===id&&s.level===2)!;
 if(name==='City improvements'||name==='Metropolis construction'){
  const count=name==='Metropolis construction'?3:1;
  for(let i=0;i<count;i++)run({type:'improveCity',playerId:id,track:'science'});
  stock();
 }
 if(name==='City walls')run({type:'buildWall',playerId:id,nodeId:city.nodeId});
 if(['Knight activation','Knight promotion','Knight movement','Knight displacement','Robber eviction','Successful defense','Failed defense','City downgrade'].includes(name)){
  const recruit=Object.keys(state.world.nodes).map(nodeId=>({type:'recruitKnight' as const,playerId:id,nodeId})).find(c=>!commandRejectionReason(state,c));
  if(recruit)run(recruit);
  const k=Object.values(state.citiesKnights!.knights)[0];
  if(k&&name!=='Knight activation'&&name!=='Knight promotion')run({type:'activateKnight',playerId:id,knightId:k.id});
  if(k&&name==='Knight promotion')run({type:'promoteKnight',playerId:id,knightId:k.id});
  if(k&&['Knight movement','Knight displacement','Robber eviction'].includes(name)){
   state.citiesKnights!.knights[k.id]!.activatedTurn=-1;
   if(name==='Knight displacement'){
    run({type:'promoteKnight',playerId:id,knightId:k.id});
    const edge=Object.values(state.world.connections).find(e=>e.kind==='perimeter'&&[e.fromNodeId,e.toNodeId].includes(k.nodeId)&&!state.roads[e.id]&&!state.structures[e.fromNodeId===k.nodeId?e.toNodeId:e.fromNodeId]);
    if(edge&&run({type:'buildRoad',playerId:id,connectionId:edge.id})){
     const nodeId=edge.fromNodeId===k.nodeId?edge.toNodeId:edge.fromNodeId;
     state.citiesKnights!.knights.enemy={id:'enemy',ownerId:state.players[1]!.id,nodeId,strength:1,active:false,createdTurn:0};
    }
   }
  }
  if(k&&name==='Robber eviction'){state.citiesKnights!.firstInvasion=true;state.robberTileId=state.world.nodes[k.nodeId]!.adjacentTileIds[0]!;}
 }
 if(name==='City downgrade'||name==='Failed defense'||name==='Successful defense'||name==='Barbarian advancement'){
  const ck=state.citiesKnights!;ck.barbarianPosition=name==='Barbarian advancement'?2:6;
  if(name==='Successful defense'){
   for(const k of Object.values(ck.knights)){k.active=true;k.strength=3;}
  }else for(const k of Object.values(ck.knights))k.active=false;
  if(name!=='Barbarian advancement'){
   for(let i=0;i<1000;i++){const candidate={...state,randomState:i};const r=dispatch(candidate,{type:'rollDice',playerId:id});if(r.ok&&r.state.citiesKnights!.firstInvasion){state=candidate;break;}}
   state.turnStep='awaitRoll';
  }
 }
 if(name==='Merchant placement'||name==='Progress cards'){
  const ck=state.citiesKnights!,type:ProgressCardId=name==='Merchant placement'?'merchant':'roadBuilding';
  const deck=type==='merchant'?ck.decks.trade:ck.decks.science,index=deck.findIndex(c=>c.type===type);
  ck.hands[id]!.push(deck.splice(index,1)[0]!);
  if(name==='Progress cards')for(let i=0;i<3;i++)ck.hands[id]!.push(ck.decks.trade.shift()!);
 }
 return state;
}
