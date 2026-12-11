import {generateWorld,seededRandom,type ResourceId,type WorldGraph} from '@hexlands/world';
import {RESOURCE_IDS,RULESET} from '@hexlands/content';
export type Controller='human'|'ai';
export const GAME_STATE_FORMAT_VERSION=1;
export interface Player {id:string;name:string;color:string;controller:Controller;strategy:string;resources:Record<ResourceId,number>;victoryPoints:number}
export interface Structure {id:string;nodeId:string;ownerId:string;level:1|2}
export interface Road {id:string;connectionId:string;ownerId:string}
export interface GameState {formatVersion:typeof GAME_STATE_FORMAT_VERSION;seed:number;rulesetId:string;rulesetVersion:string;world:WorldGraph;players:Player[];structures:Record<string,Structure>;roads:Record<string,Road>;productionCredits:Record<string,number>;round:number;activePlayerIndex:number;startingPlayerIndex:number;phase:'setup'|'playing'|'finished';setupOrder:number[];setupIndex:number;pendingSetupSettlementNodeId?:string;lastSetupSettlementNodeId?:string;winnerId?:string;history:string[];randomState:number}
export type GameCommand={type:'buildRoad';playerId:string;connectionId:string}|{type:'buildSettlement';playerId:string;nodeId:string}|{type:'upgrade';playerId:string;nodeId:string}|{type:'bankTrade';playerId:string;give:ResourceId;receive:ResourceId}|{type:'endTurn';playerId:string};
export type CommandResult={ok:true;state:GameState}|{ok:false;reason:string};
const colors=['#376db6','#b54e43','#8b5bb2','#d08d39'];
const emptyInventory=()=>Object.fromEntries(RESOURCE_IDS.map(r=>[r,0])) as Record<ResourceId,number>;
const adjacent=(world:WorldGraph,nodeId:string)=>Object.values(world.connections).filter(c=>c.fromNodeId===nodeId||c.toNodeId===nodeId);
const other=(c:{fromNodeId:string;toNodeId:string},node:string)=>c.fromNodeId===node?c.toNodeId:c.fromNodeId;
const isResource=(value:unknown):value is ResourceId=>typeof value==='string'&&(RESOURCE_IDS as string[]).includes(value);
function validNode(state:GameState,nodeId:string){const node=state.world.nodes[nodeId];return !!node&&node.id===nodeId&&node.buildable&&(node.type==='center'?RULESET.world.allowCenterSettlements:RULESET.world.allowVertexSettlements);}
function validConnection(state:GameState,connectionId:string){const connection=state.world.connections[connectionId];return !!connection&&connection.id===connectionId&&connection.buildable&&state.world.nodes[connection.fromNodeId]?.id===connection.fromNodeId&&state.world.nodes[connection.toNodeId]?.id===connection.toNodeId&&connection.fromNodeId!==connection.toNodeId&&(connection.kind!=='interior'||RULESET.world.allowInteriorRoads);}
function violatesSettlementSpacing(state:GameState,nodeId:string){
 const minimum=RULESET.world.minimumSettlementGraphDistance;if(minimum<=1)return false;
 const queue:[string,number][]=[[nodeId,0]],visited=new Set([nodeId]);
 while(queue.length){const [current,distance]=queue.shift()!;if(distance>=minimum-1)continue;
  for(const connection of adjacent(state.world,current)){const next=other(connection,current);if(visited.has(next))continue;if(state.structures[next])return true;visited.add(next);queue.push([next,distance+1]);}
 }
 return false;
}
export function createGame(options:{seed?:number;radius?:number;startingPlayerIndex?:number;players?:{name:string;controller:Controller;strategy?:string}[]}={}):GameState {
 const seed=options.seed??1, defs=options.players??[{name:'You',controller:'human' as const},{name:'Rowan',controller:'ai' as const},{name:'Ash',controller:'ai' as const},{name:'Oak',controller:'ai' as const}];
 if(defs.length<2||defs.length>4)throw new Error('A game requires two to four players.');
 const world=generateWorld(seed,options.radius??RULESET.world.defaultRadius,RULESET.generation),players=defs.map((p,i)=>({id:`p${i+1}`,name:p.name,color:colors[i%4],controller:p.controller,strategy:p.strategy??'balanced',resources:emptyInventory(),victoryPoints:0}));
 const startingPlayerIndex=players.length?((options.startingPlayerIndex??0)%players.length+players.length)%players.length:0,forward=players.map((_,i)=>(startingPlayerIndex+i)%players.length),backward=[...forward].reverse();
 return {formatVersion:GAME_STATE_FORMAT_VERSION,seed,rulesetId:RULESET.id,rulesetVersion:RULESET.version,world,players,structures:{},roads:{},productionCredits:{},round:1,activePlayerIndex:startingPlayerIndex,startingPlayerIndex,phase:'setup',setupOrder:[...forward,...backward],setupIndex:0,history:['Choose a location for your first village.'],randomState:seed};
}
function canPay(player:Player,cost:Partial<Record<ResourceId,number>>) {return Object.entries(cost).every(([r,n])=>player.resources[r as ResourceId]>=(n??0));}
function pay(player:Player,cost:Partial<Record<ResourceId,number>>) {for(const [r,n] of Object.entries(cost))player.resources[r as ResourceId]-=n??0;}
function ownsNetwork(state:GameState,playerId:string,nodeId:string):boolean {return Object.values(state.roads).some(r=>r.ownerId===playerId&&(()=>{const c=state.world.connections[r.connectionId];return !!c&&(c.fromNodeId===nodeId||c.toNodeId===nodeId);})())||state.structures[nodeId]?.ownerId===playerId;}
function legal(state:GameState,command:GameCommand):string|undefined {
 if(!command||typeof command!=='object'||!['buildRoad','buildSettlement','upgrade','bankTrade','endTurn'].includes((command as {type:string}).type))return 'Unknown command.';
 if(state.phase==='finished')return 'This game has ended.';const active=state.players[state.activePlayerIndex];if(!active||command.playerId!==active.id)return 'It is not this player’s turn.';const p=active;
 if(command.type==='endTurn')return state.phase==='setup'?'Finish village and road placements first.':undefined;
 if(state.phase==='setup'){
  if(command.type==='buildSettlement'){
   if(state.pendingSetupSettlementNodeId)return 'Place the road beside your new village first.';
   if(!validNode(state,command.nodeId))return 'That location cannot hold a village.';if(state.structures[command.nodeId])return 'That location is occupied.';if(violatesSettlementSpacing(state,command.nodeId))return 'Villages must be at least two geographic connections apart.';return;
  }
  if(command.type==='buildRoad'){
   if(!state.pendingSetupSettlementNodeId)return 'Place a village before its road.';
   if(!validConnection(state,command.connectionId))return 'That connection cannot hold a road.';const c=state.world.connections[command.connectionId];if(state.roads[c.id])return 'A road already occupies that connection.';
   if(c.fromNodeId!==state.pendingSetupSettlementNodeId&&c.toNodeId!==state.pendingSetupSettlementNodeId)return 'The setup road must touch your new village.';return;
  }
  return 'Only a village and its road can be placed during setup.';
 }
 if(command.type==='bankTrade'){if(!isResource(command.give)||!isResource(command.receive))return 'Choose valid resources.';if(command.give===command.receive)return 'Choose two different resources.';if(p.resources[command.give]<RULESET.economy.bankTradeRatio)return `You need ${RULESET.economy.bankTradeRatio} ${command.give}.`;return;}
 if(command.type==='buildRoad'){if(!validConnection(state,command.connectionId))return 'That connection cannot hold a road.';const c=state.world.connections[command.connectionId];if(state.roads[c.id])return 'A road already occupies that connection.';if([c.fromNodeId,c.toNodeId].some(n=>state.structures[n]&&state.structures[n].ownerId!==p.id))return 'A road cannot pass through an opposing village.';const connected=[c.fromNodeId,c.toNodeId].some(n=>ownsNetwork(state,p.id,n)&&(!state.structures[n]||state.structures[n].ownerId===p.id));if(!connected)return 'Connect the road to one of your roads or settlements.';if(!canPay(p,RULESET.construction.road))return 'You need the resources for a road.';return;}
 if(command.type==='buildSettlement'){if(!validNode(state,command.nodeId))return 'That location cannot hold a settlement.';if(state.structures[command.nodeId])return 'That location is occupied.';if(violatesSettlementSpacing(state,command.nodeId))return 'Settlements must be at least two geographic connections apart.';if(!Object.values(state.roads).some(r=>r.ownerId===p.id&&(()=>{const c=state.world.connections[r.connectionId];return c&&(c.fromNodeId===command.nodeId||c.toNodeId===command.nodeId);})()))return 'Build beside one of your roads.';if(!canPay(p,RULESET.construction.settlement))return 'You do not have the resources for a settlement.';return;}
 if(command.type==='upgrade'){const s=state.structures[command.nodeId];if(!s||s.ownerId!==p.id||s.level!==1)return 'Choose one of your villages.';if(!canPay(p,RULESET.construction.city))return 'You need the resources for a city.';return;}
 return 'Unknown command.';
}
export function dispatch(state:GameState,command:GameCommand):CommandResult {
 const reason=legal(state,command);if(reason)return {ok:false,reason};const next=structuredClone(state),p=next.players[next.activePlayerIndex];
 if(next.phase==='setup'&&command.type==='buildSettlement'){
  const node=next.world.nodes[command.nodeId];next.structures[node.id]={id:`s:${node.id}`,nodeId:node.id,ownerId:p.id,level:1};p.victoryPoints++;next.pendingSetupSettlementNodeId=node.id;next.lastSetupSettlementNodeId=node.id;next.history.unshift(`${p.name} chose a village site.`);
 } else if(next.phase==='setup'&&command.type==='buildRoad'){
  next.roads[command.connectionId]={id:`r:${command.connectionId}`,connectionId:command.connectionId,ownerId:p.id};next.pendingSetupSettlementNodeId=undefined;next.history.unshift(`${p.name} placed a setup road.`);next.setupIndex++;
  if(next.setupIndex>=next.setupOrder.length){next.phase='playing';next.activePlayerIndex=next.startingPlayerIndex;next.history.unshift('Setup complete. The first round begins.');for(const owner of next.players){const second=Object.values(next.structures).filter(s=>s.ownerId===owner.id).at(-1);if(second){const node=next.world.nodes[second.nodeId];for(const tileId of node.adjacentTileIds)for(const deposit of next.world.tiles[tileId].deposits)owner.resources[deposit.resourceId]++;}}}
  else next.activePlayerIndex=next.setupOrder[next.setupIndex];
 } else if(command.type==='buildRoad'){pay(p,RULESET.construction.road);next.roads[command.connectionId]={id:`r:${command.connectionId}`,connectionId:command.connectionId,ownerId:p.id};next.history.unshift(`${p.name} built a road.`);}
 else if(command.type==='buildSettlement'){pay(p,RULESET.construction.settlement);next.structures[command.nodeId]={id:`s:${command.nodeId}`,nodeId:command.nodeId,ownerId:p.id,level:1};p.victoryPoints++;next.history.unshift(`${p.name} founded a village.`);if(p.victoryPoints>=RULESET.victory.requiredPoints){next.phase='finished';next.winnerId=p.id;}}
 else if(command.type==='upgrade'){pay(p,RULESET.construction.city);next.structures[command.nodeId].level=2;p.victoryPoints++;next.history.unshift(`${p.name} upgraded a village to a city.`);if(p.victoryPoints>=RULESET.victory.requiredPoints){next.phase='finished';next.winnerId=p.id;}}
 else if(command.type==='bankTrade'){p.resources[command.give]-=RULESET.economy.bankTradeRatio;p.resources[command.receive]++;next.history.unshift(`${p.name} traded ${RULESET.economy.bankTradeRatio} ${command.give} for ${command.receive}.`);}
 else {next.history.unshift(`${p.name} ended their turn.`);next.activePlayerIndex=(next.activePlayerIndex+1)%next.players.length;if(next.activePlayerIndex===next.startingPlayerIndex){if(next.round>=RULESET.victory.maximumRounds){next.phase='finished';next.history.unshift('The world reached its round limit.');}else{next.round++;produce(next);}}}
 return {ok:true,state:next};
}
function produce(state:GameState){for(const s of Object.values(state.structures)){const p=state.players.find(p=>p.id===s.ownerId)!;const node=state.world.nodes[s.nodeId];for(const tileId of node.adjacentTileIds){for(const deposit of state.world.tiles[tileId].deposits){const key=`${s.id}|${deposit.id}`,multiplier=(node.type==='center'?RULESET.economy.centerProductionMultiplier:1)*s.level;const credits=(state.productionCredits[key]??0)+deposit.productivity*multiplier,amount=Math.floor(credits/RULESET.economy.productionCreditThreshold);state.productionCredits[key]=credits%RULESET.economy.productionCreditThreshold;if(amount>0)p.resources[deposit.resourceId]+=amount;}}}}
export function currentPlayer(state:GameState){return state.players[state.activePlayerIndex];}
export function legalActions(state:GameState,playerId=currentPlayer(state).id):GameCommand[]{const candidates:GameCommand[]=[{type:'endTurn',playerId},...Object.values(state.world.connections).map(c=>({type:'buildRoad',playerId,connectionId:c.id} as const)),...Object.values(state.world.nodes).map(n=>({type:'buildSettlement',playerId,nodeId:n.id} as const)),...Object.values(state.structures).map(s=>({type:'upgrade',playerId,nodeId:s.nodeId} as const)),...RESOURCE_IDS.flatMap(give=>RESOURCE_IDS.filter(receive=>receive!==give).map(receive=>({type:'bankTrade' as const,playerId,give,receive})))];return candidates.filter(c=>!legal(state,c));}
