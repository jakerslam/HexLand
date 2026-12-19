import React from 'react';
import {WorldView} from '../../../packages/renderer/src/index';
import {dispatch,type GameCommand} from '../../../packages/engine/src/index';
import {makeInteractiveFixture} from './fixture';
import type {ForestRenderStats} from '../../../packages/renderer/src/index';

export function Production(props:{radius:number;light:string;weather:string;onStats:(s:ForestRenderStats)=>void}){
 return <Board key={props.radius} {...props}/>;
}
function Board({radius,light,weather,onStats}:{radius:number;light:string;weather:string;onStats:(s:ForestRenderStats)=>void}){
 const [state,setState]=React.useState(()=>makeInteractiveFixture(radius));
 const [mode,setMode]=React.useState<'inspect'|'road'|'settlement'|'upgrade'>('inspect');
 const [selection,setSelection]=React.useState(''),[message,setMessage]=React.useState('');
 const cameraControls=React.useCallback((controls:import('../../../packages/renderer/src/index').WorldCameraControls|null)=>{
  if(controls&&new URLSearchParams(location.search).has('hardware'))
   requestAnimationFrame(()=>controls.restore({x:0,y:0,zoom:17/(14*.73),rotation:.65,tilt:Math.PI/2-.78}));
 },[]);
 const onPick=(kind:'node'|'connection'|'tile',id:string)=>{
  setSelection(kind+' '+id);
  if(mode==='inspect')return;
  const playerId=state.players[0]!.id;
  let command:GameCommand|undefined;
  if(mode==='road'&&kind==='connection')command={type:'buildRoad',playerId,connectionId:id};
  if(mode==='settlement'&&kind==='node')command={type:'buildSettlement',playerId,nodeId:id};
  if(mode==='upgrade'&&kind==='node')command={type:'upgrade',playerId,nodeId:id};
  if(!command){setMessage('Select a matching target.');return;}
  const result=dispatch(state,command);
  if(result.ok){setState(result.state);setMessage('Placed '+mode+'.');}
  else setMessage(result.reason);
 };
 return <>
  <WorldView state={state} mode={mode} onPick={onPick} onCameraControls={cameraControls} showCompass={false}
   graphicsQuality="medium" worldLighting="fixed" onRenderStats={onStats}
   environmentOptions={{weatherMode:weather as 'clear'|'rainfall'|'rainstorm',lightingScene:light as 'midday'|'golden'|'night'}}
   environmentPaused={false} ambientOceanFish showPlacementOptions={mode!=='inspect'}/>
  <div className="lab-controls" style={{position:'absolute',right:10,bottom:10,zIndex:5,background:'#28363a',padding:8,borderRadius:8}}>
   <label>Interaction <select value={mode} onChange={e=>{setMode(e.target.value as typeof mode);setMessage('');}}>
    {['inspect','road','settlement','upgrade'].map(v=><option key={v}>{v}</option>)}
   </select></label>
   <div>{selection} {message}</div>
  </div>
 </>;
}
