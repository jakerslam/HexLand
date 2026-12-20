import type {ExpeditionState} from '../../../packages/engine/src/index';

/** Mission markers are derived only after a tile becomes public. */
export function nativeMissionMarkers(state:ExpeditionState){
 return Object.entries(state.sites).flatMap(([tileId,site])=>{
  if(!state.board.known[tileId]||(site.kind==='lair'&&site.resolved))return [];
  const asset=site.kind==='lair'?'seafarers/fortress':
   site.kind==='fish'?'exploration/fish-shoal':'exploration/spice-market';
  return [{tileId,kind:site.kind,asset}];
 });
}
