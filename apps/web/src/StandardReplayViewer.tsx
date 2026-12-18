import {useEffect,useState} from 'react';
import {dispatch,replayCommands,type GameState} from '@hexlands/engine';
import {LazyWorldView} from './LazyPresentation';
import {downloadStandardReplay,type StandardReplay} from './standardReplay';

export default function StandardReplayViewer({replay,onClose}:{replay:StandardReplay;onClose:()=>void}) {
 const [frame,setFrame]=useState(0),[playing,setPlaying]=useState(false);
 const [state,setState]=useState<GameState>(replay.initial);
 const [error,setError]=useState('');
 const seek=(next:number)=>{
  const index=Math.max(0,Math.min(replay.commands.length,next));
  try{
   const result=index===frame+1?dispatch(state,replay.commands[frame]!):null;
   if(result&&!result.ok)throw new Error(result.reason);
   setState(result?.ok?result.state:replayCommands(replay.initial,replay.commands.slice(0,index)).state);
   setFrame(index);
  }catch{setPlaying(false);setError('This replay could not be reconstructed.');}
 };
 useEffect(()=>{
  if(!playing)return;
  if(frame>=replay.commands.length){setPlaying(false);return;}
  const timer=window.setTimeout(()=>seek(frame+1),350);
  return()=>window.clearTimeout(timer);
 },[playing,frame,replay,state]);
 return <main className="game-shell replay-viewer">
  <LazyWorldView state={state} mode="inspect" onPick={()=>{}} showCompass={false} showRobber={!state.citiesKnights||state.citiesKnights.firstInvasion}/>
  <section className="replay-controls" aria-label="Replay controls">
   <strong>Match replay{replay.partial?' · resumed recording':''}</strong>
   <span>Command {frame} / {replay.commands.length} · Round {state.round}</span>
   <input aria-label="Replay position" type="range" min={0} max={replay.commands.length} value={frame} onChange={event=>{setPlaying(false);seek(Number(event.target.value));}}/>
   <div><button onClick={()=>{setPlaying(false);seek(0);}}>Start</button><button disabled={!frame} onClick={()=>{setPlaying(false);seek(frame-1);}}>Previous</button>
    <button disabled={!replay.commands.length} onClick={()=>{if(frame===replay.commands.length)seek(0);setPlaying(!playing);}}>{playing?'Pause':'Play'}</button>
    <button disabled={frame===replay.commands.length} onClick={()=>{setPlaying(false);seek(frame+1);}}>Next</button>
    <button onClick={()=>downloadStandardReplay(replay)}>Export</button><button onClick={onClose}>Close</button></div>
   {error&&<p role="alert">{error}</p>}
  </section>
 </main>;
}
