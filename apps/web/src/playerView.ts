import {currentPlayer,type GameState, type Player} from '@hexlands/engine';

/** Choose whose inventory the primary HUD shows without changing turn authority. */
export function selectHudPlayer(game:GameState,spectator:boolean,viewedPlayerId:string|null):Player {
 const active=currentPlayer(game);
 if(spectator)return game.players.find(player=>player.id===viewedPlayerId)??active;
 return active.controller==='human'?active:game.players.find(player=>player.controller==='human')??active;
}
