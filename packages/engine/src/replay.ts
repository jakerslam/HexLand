import {dispatch,type GameCommand,type GameState} from './index';

export interface ReplayResult {state:GameState;commandsApplied:number}

/** Rebuild authoritative state by applying a recorded command sequence to its saved initial state. */
export function replayCommands(initial:GameState,commands:readonly GameCommand[]):ReplayResult {
 let state=structuredClone(initial),commandsApplied=0;
 for(const command of commands){const result=dispatch(state,command);if(!result.ok)throw new Error(`Replay command ${commandsApplied} was rejected: ${result.reason}`);state=result.state;commandsApplied++;}
 return {state,commandsApplied};
}
