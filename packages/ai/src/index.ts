import {commandRejectionReason,currentPlayer,dispatch,expectedProductionNextRound,expectedProductionPerRound,legalActions,settlementSiteAllowed,type GameCommand,type GameState,type TradeBundle} from '@hexlands/engine';
import {RESOURCE_IDS,RULESET} from '@hexlands/content';
import type {ResourceId,WorldConnection} from '@hexlands/world';

export interface PlayerController {chooseAction(state:GameState):GameCommand}
export type AiDiagnostic='invalidAction'|'actionLimit'|'expansionRoad'|'objectiveCompleted';
export interface ExpansionObjective {targetNodeId:string;connectionIds:string[];production:Partial<Record<ResourceId,number>>;cost:TradeBundle;score:number;reason:string}
const COSTS={road:RULESET.construction.road as TradeBundle,settlement:RULESET.construction.settlement as TradeBundle,city:RULESET.construction.city as TradeBundle};

function needWeight(state:GameState,playerId:string,resource:ResourceId){
 const player=state.players.find(p=>p.id===playerId)!;let income=0;for(const structure of Object.values(state.structures))if(structure.ownerId===playerId)income+=expectedProductionPerRound(state,structure.nodeId,structure.level)[resource]??0;
 const inventory=player.resources[resource],minimum=Math.min(COSTS.settlement[resource]??0,1)+Math.min(COSTS.road[resource]??0,1);
 return Math.max(.18,2.2/(1+income*1.8+inventory*.32)+(inventory<minimum?1.1:0));
}
function bundleValue(state:GameState,playerId:string,bundle:TradeBundle){return Object.entries(bundle).reduce((sum,[resource,quantity])=>sum+(quantity??0)*needWeight(state,playerId,resource as ResourceId),0);}
function siteScore(state:GameState,nodeId:string,playerId:string){
 const node=state.world.nodes[nodeId],production=expectedProductionPerRound(state,nodeId),next=expectedProductionNextRound(state,nodeId),resources=new Set<ResourceId>(),ownedIncome=new Map<ResourceId,number>();
 for(const structure of Object.values(state.structures))if(structure.ownerId===playerId)for(const [resource,rate]of Object.entries(expectedProductionPerRound(state,structure.nodeId,structure.level)))ownedIncome.set(resource as ResourceId,(ownedIncome.get(resource as ResourceId)??0)+rate);
 let score=0;for(const resource of RESOURCE_IDS){const rate=production[resource]??0;score+=rate*needWeight(state,playerId,resource);if(rate>0)resources.add(resource);score+=((next[resource]??0)*.28)/(1+(ownedIncome.get(resource)??0));}
 score+=resources.size*.34;
 const contested=node.adjacentTileIds.reduce((total,tileId)=>total+Object.values(state.structures).filter(structure=>structure.ownerId!==playerId&&state.world.nodes[structure.nodeId].adjacentTileIds.includes(tileId)).length,0);score-=contested*.22;
 score+=((state.seed+nodeId.length*31)%13)*.0001;
 return score;
}
function roadOptions(state:GameState){return Object.values(state.world.connections).filter(connection=>connection.buildable&&(connection.kind==='interior'?RULESET.world.allowInteriorRoads:RULESET.world.allowPerimeterRoads));}
function ownedNetworkNodes(state:GameState,playerId:string){const nodes=new Set<string>();for(const structure of Object.values(state.structures))if(structure.ownerId===playerId)nodes.add(structure.nodeId);for(const road of Object.values(state.roads))if(road.ownerId===playerId){const connection=state.world.connections[road.connectionId];if(connection){nodes.add(connection.fromNodeId);nodes.add(connection.toNodeId);}}return nodes;}
function pathToSite(state:GameState,playerId:string,target:string){
 const starts=ownedNetworkNodes(state,playerId);if(!starts.size)return null;const queue=[...starts],parent=new Map<string,{node:string;connection:string}|null>(queue.map(node=>[node,null]));
 while(queue.length){const nodeId=queue.shift()!;if(nodeId===target){const path:string[]=[];let cursor=nodeId;while(parent.get(cursor)){const step=parent.get(cursor)!;path.push(step.connection);cursor=step.node;}return path.reverse();}
  for(const connection of roadOptions(state)){if(connection.fromNodeId!==nodeId&&connection.toNodeId!==nodeId)continue;if(state.roads[connection.id])continue;const next=connection.fromNodeId===nodeId?connection.toNodeId:connection.fromNodeId;if(parent.has(next))continue;const structure=state.structures[next];if(structure&&structure.ownerId!==playerId)continue;if(!state.world.nodes[next]?.buildable)continue;parent.set(next,{node:nodeId,connection:connection.id});queue.push(next);}
 }
 return null;
}
export function planExpansion(state:GameState,playerId=currentPlayer(state).id):ExpansionObjective|null {
 let best:ExpansionObjective|null=null;for(const node of Object.values(state.world.nodes)){if(!settlementSiteAllowed(state,node.id))continue;const path=pathToSite(state,playerId,node.id);if(path===null)continue;const production=expectedProductionPerRound(state,node.id),cost:TradeBundle={};for(const [resource,quantity]of Object.entries(COSTS.settlement))cost[resource as ResourceId]=(cost[resource as ResourceId]??0)+(quantity??0);for(const connectionId of path)for(const [resource,quantity]of Object.entries(COSTS.road))cost[resource as ResourceId]=(cost[resource as ResourceId]??0)+(quantity??0);const benefit=siteScore(state,node.id,playerId),price=bundleValue(state,playerId,cost)*.29,pathPenalty=path.length*.42,score=benefit-price-pathPenalty;const objective={targetNodeId:node.id,connectionIds:path,production,cost,score,reason:`${path.length} road${path.length===1?'':'s'} to a site producing ${Object.entries(production).filter(([,rate])=>(rate??0)>0).map(([resource])=>resource).join(', ')}`};if(!best||objective.score>best.score)best=objective;}
 return best;
}
function cityValue(state:GameState,playerId:string){let best:GameCommand|undefined,bestScore=-Infinity;const actions=legalActions(state,playerId).filter((action):action is Extract<GameCommand,{type:'upgrade'}>=>action.type==='upgrade');for(const action of actions){const node=state.world.nodes[action.nodeId],rates=expectedProductionPerRound(state,action.nodeId,1),score=Object.entries(rates).reduce((sum,[resource,rate])=>sum+(rate??0)*needWeight(state,playerId,resource as ResourceId),0)+1.35+(state.world.nodes[action.nodeId].type==='center'?.7:0)-bundleValue(state,playerId,COSTS.city)*.24;if(score>bestScore){bestScore=score;best=action;}}return{action:best,score:bestScore};}
function chooseBankTrade(state:GameState,playerId:string,objective:ExpansionObjective|null){const player=state.players.find(p=>p.id===playerId)!,actions=legalActions(state,playerId).filter((action):action is Extract<GameCommand,{type:'bankTrade'}>=>action.type==='bankTrade');let best:{action:Extract<GameCommand,{type:'bankTrade'}>;score:number}|null=null;for(const action of actions){if(player.resources[action.give]<RULESET.economy.bankTradeRatio)continue;const shortage=(objective?.cost[action.receive]??0)-player.resources[action.receive];if(shortage<=0)continue;const score=needWeight(state,playerId,action.receive)-needWeight(state,playerId,action.give)*RULESET.economy.bankTradeRatio*.72;if(!best||score>best.score)best={action,score};}return best&&best.score>0?best.action:undefined;}
function tradeOffer(state:GameState,playerId:string,objective:ExpansionObjective|null):GameCommand|undefined {
 if(!objective)return;const player=state.players.find(p=>p.id===playerId)!;const wanted=RESOURCE_IDS.filter(resource=>(objective.cost[resource]??0)>player.resources[resource]).sort((a,b)=>needWeight(state,playerId,b)-needWeight(state,playerId,a))[0];if(!wanted)return;
 const offered=RESOURCE_IDS.filter(resource=>player.resources[resource]>(objective.cost[resource]??0)+1).sort((a,b)=>needWeight(state,playerId,a)-needWeight(state,playerId,b))[0];if(!offered)return;
 const existing=state.tradeOffers.some(offer=>offer.fromPlayerId===playerId&&offer.status==='open'&&offer.turnOwnerId===playerId);if(existing)return;
 const opponents=state.players.filter(p=>p.id!==playerId&&p.resources[wanted]>0);if(!opponents.length)return;
 return {type:'offerTrade',playerId,toPlayerId:opponents.sort((a,b)=>b.resources[wanted]-a.resources[wanted]||a.id.localeCompare(b.id))[0].id,give:{[offered]:1},request:{[wanted]:1}};
}
function explain(state:GameState,command:GameCommand,objective:ExpansionObjective|null){
 if(command.type==='buildSettlement')return `Founded at ${command.nodeId}; expected income ${Object.entries(expectedProductionPerRound(state,command.nodeId)).map(([resource,rate])=>`${resource} ${(rate??0).toFixed(2)}`).join(', ')} per round.`;
 if(command.type==='buildRoad')return objective?`Expansion objective: ${objective.targetNodeId}; ${objective.reason}; ${objective.connectionIds.length} road(s) remain.`:'Built a road to improve network access.';
 if(command.type==='upgrade')return `Upgraded a village for production and one victory point.`;
 if(command.type==='bankTrade')return `Traded toward expansion objective for ${objective?.targetNodeId??'a build'}.`;
 if(command.type==='offerTrade')return `Offered a surplus resource for ${Object.keys(command.request).join(', ')} needed at ${objective?.targetNodeId??'an expansion site'}.`;
 return command.type==='endTurn'?'Ended the turn to collect production.':'Resolved a trade response.';
}

export function evaluateTradeResponse(state:GameState,offerId:string,playerId:string){const offer=state.tradeOffers.find(item=>item.id===offerId);if(!offer||offer.status!=='open'||offer.fromPlayerId===playerId||offer.toPlayerId&&offer.toPlayerId!==playerId)return false;const player=state.players.find(item=>item.id===playerId);if(!player||!Object.entries(offer.request).every(([resource,quantity])=>player.resources[resource as ResourceId]>=(quantity??0)))return false;const objective=planExpansion(state,playerId),cost=objective?.cost??COSTS.settlement;for(const [resource,quantity]of Object.entries(offer.request)){const reserve=Math.min(cost[resource as ResourceId]??0,player.resources[resource as ResourceId]);if(player.resources[resource as ResourceId]-(quantity??0)<reserve)return false;}const gain=bundleValue(state,playerId,offer.give)-bundleValue(state,playerId,offer.request);return gain>.08;}
export function processAiTradeResponses(state:GameState){let next=state;const turnOwner=currentPlayer(next).id;for(const offer of [...next.tradeOffers]){if(offer.status!=='open'||offer.turnOwnerId!==turnOwner)continue;const recipients=next.players.filter(player=>player.controller==='ai'&&player.id!==offer.fromPlayerId&&(!offer.toPlayerId||offer.toPlayerId===player.id)&&!offer.rejectedByPlayerIds?.includes(player.id));for(const recipient of recipients){let command:GameCommand;if(evaluateTradeResponse(next,offer.id,recipient.id))command={type:'acceptTrade',playerId:recipient.id,offerId:offer.id};else if(!offer.parentOfferId){const counterGive=Object.fromEntries(Object.entries(offer.request).map(([resource,quantity])=>[resource,Math.floor((quantity??0)/2)]).filter(([,quantity])=>Number(quantity)>0)) as TradeBundle,canPayCounter=Object.entries(counterGive).every(([resource,quantity])=>recipient.resources[resource as ResourceId]>=(quantity??0));command=canPayCounter&&Object.keys(counterGive).length?{type:'counterTrade',playerId:recipient.id,offerId:offer.id,give:counterGive,request:offer.give}:{type:'rejectTrade',playerId:recipient.id,offerId:offer.id};}else command={type:'rejectTrade',playerId:recipient.id,offerId:offer.id};const result=dispatch(next,command);if(result.ok){next=result.state;if(command.type==='acceptTrade'||command.type==='counterTrade')break;}}}return next;}

export class HeuristicController implements PlayerController {
 chooseAction(state:GameState):GameCommand {
  const player=currentPlayer(state),playerId=player.id,actions=legalActions(state,playerId),first=(type:GameCommand['type'])=>actions.find(action=>action.type===type);
  if(state.phase==='setup'){if(state.pendingSetupSettlementNodeId){const road=actions.find((action):action is Extract<GameCommand,{type:'buildRoad'}>=>action.type==='buildRoad'&&(()=>{const c=state.world.connections[action.connectionId];return c.fromNodeId===state.pendingSetupSettlementNodeId||c.toNodeId===state.pendingSetupSettlementNodeId;})());return road??first('endTurn')!;}return actions.filter((action):action is Extract<GameCommand,{type:'buildSettlement'}>=>action.type==='buildSettlement').sort((a,b)=>siteScore(state,b.nodeId,playerId)-siteScore(state,a.nodeId,playerId))[0]??first('endTurn')!;}
  if((state.actionCounts[playerId]??0)>=12)return first('endTurn')??{type:'endTurn',playerId};
  const settlements=actions.filter((action):action is Extract<GameCommand,{type:'buildSettlement'}>=>action.type==='buildSettlement').sort((a,b)=>siteScore(state,b.nodeId,playerId)-siteScore(state,a.nodeId,playerId));
  const objective=planExpansion(state,playerId),city=cityValue(state,playerId);
  if(settlements[0]&&siteScore(state,settlements[0].nodeId,playerId)>.35&&siteScore(state,settlements[0].nodeId,playerId)>=city.score)return settlements[0];
  if(city.action&&city.score>(settlements[0]?siteScore(state,settlements[0].nodeId,playerId):objective?.score??-Infinity))return city.action;
  if(objective?.connectionIds.length){const nextRoad=actions.find((action):action is Extract<GameCommand,{type:'buildRoad'}>=>action.type==='buildRoad'&&action.connectionId===objective.connectionIds[0]);if(nextRoad)return nextRoad;}
  if(settlements[0])return settlements[0];
  const bank=chooseBankTrade(state,playerId,objective);if(bank)return bank;
  const offer=tradeOffer(state,playerId,objective);if(offer&&!commandRejectionReason(state,offer))return offer;
  return first('endTurn')??{type:'endTurn',playerId};
 }
}

export function playAiTurn(state:GameState,limit=8,onDiagnostic?:(event:AiDiagnostic)=>void):GameState {
 let next=state;const actor=currentPlayer(state).id,agent=new HeuristicController(),budget=Math.max(1,Math.min(12,limit));
 if(state.phase==='setup'){for(let i=0;i<budget&&next.phase==='setup'&&currentPlayer(next).id===actor;i++){const command=agent.chooseAction(next),result=dispatch(next,command);if(!result.ok){onDiagnostic?.('invalidAction');break;}next=result.state;}return next;}
 next=processAiTradeResponses(next);
 const initialCount=next.actionCounts[actor]??0,allowed=Math.min(budget,Math.max(0,12-initialCount));
 for(let i=0;i<allowed&&next.phase!=='finished'&&currentPlayer(next).id===actor;i++){
  const objective=planExpansion(next,actor),command=agent.chooseAction(next),why=explain(next,command,objective),result=dispatch(next,command);if(!result.ok){onDiagnostic?.('invalidAction');break;}next=result.state;
  if(command.type==='buildRoad'&&objective?.connectionIds[0]===command.connectionId)onDiagnostic?.('expansionRoad');if(command.type==='buildSettlement'&&objective?.targetNodeId===command.nodeId)onDiagnostic?.('objectiveCompleted');
  if(command.type!=='endTurn')next.history.unshift(`${currentPlayer(state).name}: ${why}`);
  next=processAiTradeResponses(next);
  if(command.type==='endTurn')break;
 }
 if(next.phase!=='finished'&&currentPlayer(next).id===actor&&(next.actionCounts[actor]??0)>=12){onDiagnostic?.('actionLimit');const ended=dispatch(next,{type:'endTurn',playerId:actor});if(ended.ok)next=ended.state;}
 return next;
}
