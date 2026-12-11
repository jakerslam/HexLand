import {generateWorld,seededRandom,type ResourceId,type WorldGraph} from '@hexlands/world';
import {RESOURCE_IDS,RULESET} from '@hexlands/content';
export type Controller='human'|'ai';
export interface Player {id:string;name:string;color:string;controller:Controller;strategy:string;resources:Record<ResourceId,number>;victoryPoints:number}
export interface Structure {id:string;nodeId:string;ownerId:string;level:1|2}
export interface Road {id:string;connectionId:string;ownerId:string}
export interface GameState {seed:number;rulesetId:string;rulesetVersion:string;world:WorldGraph;players:Player[];structures:Record<string,Structure>;roads:Record<string,Road>;productionCredits:Record<string,number>;round:number;activePlayerIndex:number;phase:'setup'|'playing'|'finished';setupOrder:number[];setupIndex:number;pendingSetupSettlementNodeId?:string;lastSetupSettlementNodeId?:string;winnerId?:string;history:string[];randomState:number}
export type GameCommand={type:'buildRoad';playerId:string;connectionId:string}|{type:'buildSettlement';playerId:string;nodeId:string}|{type:'upgrade';playerId:string;nodeId:string}|{type:'bankTrade';playerId:string;give:ResourceId;receive:ResourceId}|{type:'endTurn';playerId:string};
export type CommandResult={ok:true;state:GameState}|{ok:false;reason:string};
const colors=['#376db6','#b54e43','#8b5bb2','#d08d39'];
const emptyInventory=()=>Object.fromEntries(RESOURCE_IDS.map(r=>[r,0])) as Record<ResourceId,number>;
const adjacent=(world:WorldGraph,nodeId:string)=>Object.values(world.connections).filter(c=>c.fromNodeId===nodeId||c.toNodeId===nodeId);
const other=(c:{fromNodeId:string;toNodeId:string},node:string)=>c.fromNodeId===node?c.toNodeId:c.fromNodeId;
export function createGame(options:{seed?:number;radius?:number;players?:{name:string;controller:Controller;strategy?:string}[]}={}):GameState {
 const seed=options.seed??1, defs=options.players??[{name:'You',controller:'human' as const},{name:'Rowan',controller:'ai' as const},{name:'Ash',controller:'ai' as const},{name:'Oak',controller:'ai' as const}];
 const world=generateWorld(seed,options.radius??2),players=defs.map((p,i)=>({id:`p${i+1}`,name:p.name,color:colors[i%4],controller:p.controller,strategy:p.strategy??'balanced',resources:emptyInventory(),victoryPoints:0}));
 const forward=players.map((_,i)=>i),backward=[...forward].reverse();
 return {seed,rulesetId:RULESET.id,rulesetVersion:RULESET.version,world,players,structures:{},roads:{},productionCredits:{},round:1,activePlayerIndex:0,phase:'setup',setupOrder:[...forward,...backward],setupIndex:0,history:['Choose a location for your first village.'],randomState:seed};
}
function canPay(player:Player,cost:Partial<Record<ResourceId,number>>) {return Object.entries(cost).every(([r,n])=>player.resources[r as ResourceId]>=(n??0));}
function pay(player:Player,cost:Partial<Record<ResourceId,number>>) {for(const [r,n] of Object.entries(cost))player.resources[r as ResourceId]-=n??0;}
function ownsNetwork(state:GameState,playerId:string,nodeId:string):boolean {return Object.values(state.roads).some(r=>r.ownerId===playerId&&(()=>{const c=state.world.connections[r.connectionId];return c.fromNodeId===nodeId||c.toNodeId===nodeId;})())||state.structures[nodeId]?.ownerId===playerId;}
function legal(state:GameState,command:GameCommand):string|undefined {
 if(state.phase==='finished')return 'This game has ended.';const active=state.players[state.activePlayerIndex];if(!active||command.playerId!==active.id)return 'It is not this player’s turn.';const p=active;
 if(command.type==='endTurn')return state.phase==='setup'?'Finish village and road placements first.':undefined;
 if(state.phase==='setup'){
  if(command.type==='buildSettlement'){
   if(state.pendingSetupSettlementNodeId)return 'Place the road beside your new village first.';
   const n=state.world.nodes[command.nodeId];if(!n?.buildable)return 'That location cannot hold a village.';if(state.structures[n.id])return 'That location is occupied.';if(adjacent(state.world,n.id).some(c=>state.structures[other(c,n.id)]))return 'Villages need one open connection between them.';return;
  }
  if(command.type==='buildRoad'){
   if(!state.pendingSetupSettlementNodeId)return 'Place a village before its road.';
   const c=state.world.connections[command.connectionId];if(!c?.buildable)return 'That connection cannot hold a road.';if(state.roads[c.id])return 'A road already occupies that connection.';
   if(c.fromNodeId!==state.pendingSetupSettlementNodeId&&c.toNodeId!==state.pendingSetupSettlementNodeId)return 'The setup road must touch your new village.';return;
  }
  return 'Only a village and its road can be placed during setup.';
 }
 if(command.type==='bankTrade'){if(command.give===command.receive)return 'Choose two different resources.';if(p.resources[command.give]<RULESET.economy.bankTradeRatio)return `You need ${RULESET.economy.bankTradeRatio} ${command.give}.`;return;}
 if(command.type==='buildRoad'){const c=state.world.connections[command.connectionId];if(!c?.buildable)return 'That connection cannot hold a road.';if(state.roads[c.id])return 'A road already occupies that connection.';if([c.fromNodeId,c.toNodeId].some(n=>state.structures[n]&&state.structures[n].ownerId!==p.id))return 'A road cannot pass through an opposing village.';const connected=[c.fromNodeId,c.toNodeId].some(n=>ownsNetwork(state,p.id,n)&&(!state.structures[n]||state.structures[n].ownerId===p.id));if(!connected)return 'Connect the road to one of your roads or settlements.';if(!canPay(p,RULESET.costs.road))return 'You need 1 wood and 1 brick.';return;}
 if(command.type==='buildSettlement'){const n=state.world.nodes[command.nodeId];if(!n?.buildable)return 'That location cannot hold a settlement.';if(state.structures[n.id])return 'That location is occupied.';if(adjacent(state.world,n.id).some(c=>state.structures[other(c,n.id)]))return 'Settlements need one open connection between them.';if(!Object.values(state.roads).some(r=>r.ownerId===p.id&&(()=>{const c=state.world.connections[r.connectionId];return c.fromNodeId===n.id||c.toNodeId===n.id;})()))return 'Build beside one of your roads.';if(!canPay(p,RULESET.costs.settlement))return 'You do not have the resources for a settlement.';return;}
 if(command.type==='upgrade'){const s=state.structures[command.nodeId];if(!s||s.ownerId!==p.id||s.level!==1)return 'Choose one of your villages.';if(!canPay(p,RULESET.costs.city))return 'You need 3 ore, 2 wheat and 1 water.';return;}
}
export function dispatch(state:GameState,command:GameCommand):CommandResult {
 const reason=legal(state,command);if(reason)return {ok:false,reason};const next=structuredClone(state),p=next.players[next.activePlayerIndex];
 if(next.phase==='setup'&&command.type==='buildSettlement'){
  const node=next.world.nodes[command.nodeId];next.structures[node.id]={id:`s:${node.id}`,nodeId:node.id,ownerId:p.id,level:1};p.victoryPoints++;next.pendingSetupSettlementNodeId=node.id;next.lastSetupSettlementNodeId=node.id;next.history.unshift(`${p.name} chose a village site.`);
 } else if(next.phase==='setup'&&command.type==='buildRoad'){
  next.roads[command.connectionId]={id:`r:${command.connectionId}`,connectionId:command.connectionId,ownerId:p.id};next.pendingSetupSettlementNodeId=undefined;next.history.unshift(`${p.name} placed a setup road.`);next.setupIndex++;
  if(next.setupIndex>=next.setupOrder.length){next.phase='playing';next.activePlayerIndex=0;next.history.unshift('Setup complete. The first round begins.');for(const owner of next.players){const second=Object.values(next.structures).filter(s=>s.ownerId===owner.id).at(-1);if(second){const node=next.world.nodes[second.nodeId];for(const tileId of node.adjacentTileIds)for(const deposit of next.world.tiles[tileId].deposits)owner.resources[deposit.resourceId]++;}}}
  else next.activePlayerIndex=next.setupOrder[next.setupIndex];
 } else if(command.type==='buildRoad'){pay(p,RULESET.costs.road);next.roads[command.connectionId]={id:`r:${command.connectionId}`,connectionId:command.connectionId,ownerId:p.id};next.history.unshift(`${p.name} built a road.`);}
 else if(command.type==='buildSettlement'){pay(p,RULESET.costs.settlement);next.structures[command.nodeId]={id:`s:${command.nodeId}`,nodeId:command.nodeId,ownerId:p.id,level:1};p.victoryPoints++;next.history.unshift(`${p.name} founded a village.`);if(p.victoryPoints>=RULESET.victory.requiredPoints){next.phase='finished';next.winnerId=p.id;}}
 else if(command.type==='upgrade'){pay(p,RULESET.costs.city);next.structures[command.nodeId].level=2;p.victoryPoints++;next.history.unshift(`${p.name} upgraded a village to a city.`);if(p.victoryPoints>=RULESET.victory.requiredPoints){next.phase='finished';next.winnerId=p.id;}}
 else if(command.type==='bankTrade'){p.resources[command.give]-=RULESET.economy.bankTradeRatio;p.resources[command.receive]++;next.history.unshift(`${p.name} traded ${RULESET.economy.bankTradeRatio} ${command.give} for ${command.receive}.`);}
 else {next.history.unshift(`${p.name} ended their turn.`);next.activePlayerIndex=(next.activePlayerIndex+1)%next.players.length;if(next.activePlayerIndex===0){if(next.round>=RULESET.victory.maximumRounds){next.phase='finished';next.history.unshift('The world reached its round limit.');}else{next.round++;produce(next);}}}
 return {ok:true,state:next};
}
function produce(state:GameState){for(const s of Object.values(state.structures)){const p=state.players.find(p=>p.id===s.ownerId)!;const node=state.world.nodes[s.nodeId];for(const tileId of node.adjacentTileIds){for(const deposit of state.world.tiles[tileId].deposits){const key=`${s.id}|${deposit.id}`,multiplier=(node.type==='center'?RULESET.economy.centerProductionMultiplier:1)*s.level;const credits=(state.productionCredits[key]??0)+deposit.productivity*multiplier,amount=Math.floor(credits/RULESET.economy.productionCreditThreshold);state.productionCredits[key]=credits%RULESET.economy.productionCreditThreshold;if(amount>0)p.resources[deposit.resourceId]+=amount;}}}}
export function currentPlayer(state:GameState){return state.players[state.activePlayerIndex];}
export function legalActions(state:GameState,playerId=currentPlayer(state).id):GameCommand[]{const candidates:GameCommand[]=[{type:'endTurn',playerId},...Object.values(state.world.connections).map(c=>({type:'buildRoad',playerId,connectionId:c.id} as const)),...Object.values(state.world.nodes).map(n=>({type:'buildSettlement',playerId,nodeId:n.id} as const)),...Object.values(state.structures).map(s=>({type:'upgrade',playerId,nodeId:s.nodeId} as const)),...RESOURCE_IDS.flatMap(give=>RESOURCE_IDS.filter(receive=>receive!==give).map(receive=>({type:'bankTrade' as const,playerId,give,receive})))];return candidates.filter(c=>!legal(state,c));}
