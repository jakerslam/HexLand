import {currentPlayer,dispatch,legalActions,type GameCommand,type GameState} from '@hexlands/engine';
import {RULESET} from '@hexlands/content';
export interface PlayerController {chooseAction(state:GameState):GameCommand}
const pipValue=(number:number)=>number===7?0:6-Math.abs(7-number);
function nodeValue(state:GameState,nodeId:string){const node=state.world.nodes[nodeId],resources=new Set<string>();let pips=0;for(const tileId of node.adjacentTileIds){const deposit=state.world.tiles[tileId].deposits[0];resources.add(deposit.resourceId);pips+=pipValue(deposit.productivity);}const openEdges=Object.values(state.world.connections).filter(c=>c.buildable&&(c.fromNodeId===nodeId||c.toNodeId===nodeId)).length;return pips+resources.size*2+openEdges*.35+((state.seed+nodeId.length*31)%13)*.001;}
export class HeuristicController implements PlayerController {
 chooseAction(state:GameState):GameCommand {const p=currentPlayer(state),actions=legalActions(state,p.id),first=(type:GameCommand['type'])=>actions.find(a=>a.type===type);
  const settlements=actions.filter((a):a is Extract<GameCommand,{type:'buildSettlement'}>=>a.type==='buildSettlement').sort((a,b)=>nodeValue(state,b.nodeId)-nodeValue(state,a.nodeId));
  if(state.phase==='setup'){
   if(state.pendingSetupSettlementNodeId){const road=actions.find((a):a is Extract<GameCommand,{type:'buildRoad'}>=>a.type==='buildRoad'&&(()=>{const c=state.world.connections[a.connectionId];return c.fromNodeId===state.pendingSetupSettlementNodeId||c.toNodeId===state.pendingSetupSettlementNodeId;})());return road??first('endTurn')!;}
   return settlements[0]??first('endTurn')!;
  }
  if(settlements[0])return settlements[0];
  const upgrade=first('upgrade');if(upgrade&&p.victoryPoints>=RULESET.victory.requiredPoints-3)return upgrade;
  const settlementCost=RULESET.construction.settlement as Record<string,number>;
  const trades=actions.filter((a):a is Extract<GameCommand,{type:'bankTrade'}>=>a.type==='bankTrade').map(a=>({action:a,need:(settlementCost[a.receive]??0)-(p.resources[a.receive]??0),surplus:p.resources[a.give]-(settlementCost[a.give]??0)})).filter(t=>t.need>0&&t.surplus>=RULESET.economy.bankTradeRatio).sort((a,b)=>b.need-a.need||b.surplus-a.surplus);
  if(trades.length)return trades[0].action;
  const roads=actions.filter((a):a is Extract<GameCommand,{type:'buildRoad'}>=>a.type==='buildRoad');
  if(roads.length){roads.sort((a,b)=>roadValue(state,b.connectionId,p.id)-roadValue(state,a.connectionId,p.id));return roads[0];}
  return first('endTurn')??{type:'endTurn',playerId:p.id};
 }
}
function roadValue(state:GameState,connectionId:string,playerId:string){const c=state.world.connections[connectionId];return [c.fromNodeId,c.toNodeId].filter(n=>!state.structures[n]||state.structures[n].ownerId===playerId).reduce((score,nodeId)=>score+state.world.nodes[nodeId].adjacentTileIds.reduce((sum,id)=>sum+pipValue(state.world.tiles[id].deposits[0].productivity)*.15,0),0);}
function explanation(state:GameState,command:GameCommand){if(command.type==='buildSettlement'){const node=state.world.nodes[command.nodeId],resources=new Set(node.adjacentTileIds.map(id=>state.world.tiles[id].deposits[0].resourceId));return `Picked a village site with ${resources.size} resource types and strong production potential.`;}if(command.type==='buildRoad')return state.phase==='setup'?'Connected the opening village to the road network.':'Extended the network toward productive open locations.';if(command.type==='upgrade')return 'Invested in a city to increase production and score.';if(command.type==='bankTrade')return `Traded ${command.give} for ${command.receive} to move toward a build.`;return 'Ended the turn to collect production.';}
export function playAiTurn(state:GameState,limit=8):GameState {let next=state;const actor=currentPlayer(state).id,agent=new HeuristicController();for(let i=0;i<limit&&next.phase!=='finished'&&currentPlayer(next).id===actor;i++){const command=agent.chooseAction(next),why=explanation(next,command),result=dispatch(next,command);if(!result.ok)break;next=result.state;if(command.type!=='endTurn')next.history.unshift(`${currentPlayer(state).name}: ${why}`);if(command.type==='endTurn')break;}return next;}
