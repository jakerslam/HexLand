import {GAME_STATE_FORMAT_VERSION,replayCommands,type GameCommand,type GameState} from '@hexlands/engine';

export interface StandardReplay {
 format:'hexland-standard-replay';
 version:1;
 initial:GameState;
 commands:GameCommand[];
 partial:boolean;
}

/** Older saves start a new recording at the restored position. */
export function makeStandardReplay(initial:GameState,current:GameState,partial=false):StandardReplay {
 const prefix=initial.commandLog.length;
 if(current.commandLog.length<prefix)throw new Error('The replay history is incomplete.');
 return {format:'hexland-standard-replay',version:1,initial,commands:current.commandLog.slice(prefix),partial};
}

export function parseStandardReplay(text:string):StandardReplay {
 const value:unknown=JSON.parse(text);
 if(!value||typeof value!=='object')throw new Error('Invalid replay file.');
 const replay=value as Partial<StandardReplay>;
 const initial=replay.initial;
 if(replay.format!=='hexland-standard-replay'||replay.version!==1||!initial||
   initial.formatVersion!==GAME_STATE_FORMAT_VERSION||!initial.world?.tiles||
   !Array.isArray(initial.players)||!initial.players.length||!Array.isArray(initial.commandLog)||
   !Array.isArray(initial.events)||!Array.isArray(replay.commands)||replay.commands.length>20000||
   typeof replay.partial!=='boolean')throw new Error('Unsupported or invalid replay file.');
 // Validate the entire command stream before opening a viewer.
 replayCommands(initial,replay.commands);
 return replay as StandardReplay;
}

export function downloadStandardReplay(replay:StandardReplay) {
 if(!window.confirm('Full replays include all players’ private cards and hidden information. Only share with people you trust. Export this replay?'))return;
 const blob=new Blob([JSON.stringify(replay)],{type:'application/json'});
 const url=URL.createObjectURL(blob);
 const link=document.createElement('a');
 link.href=url;link.download='hexland-replay.json';link.click();
 window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
