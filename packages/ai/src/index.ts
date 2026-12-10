import {currentPlayer,dispatch,legalActions,type GameCommand,type GameState} from '@hexlands/engine';
export interface PlayerController {chooseAction(state:GameState):GameCommand}
export class HeuristicController implements PlayerController {
 chooseAction(state:GameState):GameCommand {const p=currentPlayer(state),actions=legalActions(state,p.id),first=(type:GameCommand['type'])=>actions.find(a=>a.type===type);const settlement=first('buildSettlement');if(settlement)return settlement;const upgrade=first('upgrade');if(upgrade)return upgrade;
  const settlementCost:Record<string,number>={wood:1,brick:1,wheat:1,wool:1,water:1};
  const trades=actions.filter((a):a is Extract<GameCommand,{type:'bankTrade'}>=>a.type==='bankTrade').map(a=>({action:a,need:settlementCost[a.receive]-(p.resources[a.receive]??0),surplus:p.resources[a.give]-(settlementCost[a.give]??0)})).filter(t=>t.need>0&&t.surplus>=4).sort((a,b)=>b.need-a.need||b.surplus-a.surplus);
  if(trades.length)return trades[0].action;
  return first('buildRoad')??first('endTurn')??{type:'endTurn',playerId:p.id};}
}
export function playAiTurn(state:GameState,limit=8):GameState {let next=state;const agent=new HeuristicController();for(let i=0;i<limit&&next.phase==='playing';i++){const command=agent.chooseAction(next);const result=dispatch(next,command);if(!result.ok)break;next=result.state;if(command.type==='endTurn')break;}return next;}
