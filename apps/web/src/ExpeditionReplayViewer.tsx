import {useEffect,useState} from 'react';
import {createExplorationScenario,dispatchExpedition,replayExpedition,type ExpeditionReplay,type ExpeditionState} from '@hexlands/engine';
import {usePreviewWorld} from './expeditionPreviewWorld';
import {LazyWorldView} from './LazyPresentation';

export function parseExpeditionReplay(value:unknown):ExpeditionReplay {
 if(!value||typeof value!=='object')throw Error('Invalid replay.');
 const replay=value as Partial<ExpeditionReplay>;
 if(!['landHo','pirateLairs','fish','spices','explorersPirates'].includes(replay.scenario??'')||
  !Number.isInteger(replay.seed)||!Array.isArray(replay.players)||replay.players.length<2||replay.players.length>4||
  replay.players.some(p=>typeof p!=='string')||
  (replay.initialState&&(!replay.initialState.board?.known||replay.initialState.scenario!==replay.scenario||!Array.isArray(replay.initialState.players)))||
  !Array.isArray(replay.commands)||replay.commands.length>20000)throw Error('Invalid replay.');
 replayExpedition(replay as ExpeditionReplay);
 return replay as ExpeditionReplay;
}

export default function ExpeditionReplayViewer({replay,onClose}:{replay:ExpeditionReplay;onClose:()=>void}){
 const [initial]=useState(()=>replay.initialState?structuredClone(replay.initialState):createExplorationScenario(replay.scenario,replay.seed,replay.players,replay.sphericalWorld,replay.geographyConfig));
 const [state,setState]=useState<ExpeditionState>(initial),[frame,setFrame]=useState(0),[playing,setPlaying]=useState(false),[error,setError]=useState('');
 const {view,renderState,harborRotations}=usePreviewWorld(state,state.players[0]!);
 const seek=(next:number)=>{
  const index=Math.max(0,Math.min(replay.commands.length,next));
  try{
   if(index===frame+1){
    const result=dispatchExpedition(state,replay.commands[frame]!);
    if(!result.ok)throw Error(result.reason);
    setState(result.state);
   }else{
    let restored=initial;
    for(const command of replay.commands.slice(0,index)){
     const result=dispatchExpedition(restored,command);
     if(!result.ok)throw Error(result.reason);
     restored=result.state;
    }
    setState(restored);
   }
   setFrame(index);
  }catch{setPlaying(false);setError('This replay could not be reconstructed.');}
 };
 useEffect(()=>{
  if(!playing)return;
  if(frame>=replay.commands.length){setPlaying(false);return;}
  const timer=window.setTimeout(()=>seek(frame+1),350);
  return()=>window.clearTimeout(timer);
 },[playing,frame,state,replay]);
 const exportReplay=()=>{
  if(!window.confirm('Full replays include hidden game information. Only share with people you trust. Export this replay?'))return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(replay)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='hexland-expedition-replay.json';link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 return <main className="game-shell replay-viewer">
  <LazyWorldView state={renderState} mode="inspect" onPick={()=>{}} showCompass={false} showRobber={false} showPortIndicators={false}
   expeditionHarbors={harborRotations} expeditionShips={Object.values(view.ships)}
   expeditionMissions={Object.entries(view.sites).flatMap(([tileId,site])=>site.kind==='lair'&&site.resolved?[]:[{tileId,kind:site.kind}])}/>
  <section className="replay-controls" aria-label="Replay controls">
   <strong>Expedition replay{replay.partial?' · resumed recording':''}</strong><span>Command {frame} / {replay.commands.length} · Turn {state.turnNumber}</span>
   <input aria-label="Replay position" type="range" min={0} max={replay.commands.length} value={frame} onChange={event=>{setPlaying(false);seek(Number(event.target.value));}}/>
   <div><button onClick={()=>{setPlaying(false);seek(0);}}>Start</button><button disabled={!frame} onClick={()=>{setPlaying(false);seek(frame-1);}}>Previous</button>
    <button disabled={!replay.commands.length} onClick={()=>{if(frame===replay.commands.length)seek(0);setPlaying(!playing);}}>{playing?'Pause':'Play'}</button>
    <button disabled={frame===replay.commands.length} onClick={()=>{setPlaying(false);seek(frame+1);}}>Next</button>
    <button onClick={exportReplay}>Export</button><button onClick={onClose}>Close</button></div>
   {error&&<p role="alert">{error}</p>}
  </section>
 </main>;
}
