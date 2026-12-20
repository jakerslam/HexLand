import React from 'react';
import '../../apps/web/src/style.css';
import {createRoot} from 'react-dom/client';
import {WorldView,type WorldCameraControls} from '../../packages/renderer/src/index';
import {usePreviewWorld} from '../../apps/web/src/expeditionPreviewWorld';
import {createStandardMap,standardWorld,standardStructures,type StandardMode,type StandardMap} from './unreal/standardMaps';

async function start(){
const query=new URLSearchParams(location.search);
const mode=(query.get('mode')??'classic') as StandardMode;
const defaults:Record<StandardMode,string>={classic:'standard',seafarers:'newShores',citiesKnights:'standard',tradersBarbarians:'merchantTrains',explorersPirates:'landHo'};
const interactive=query.get('setup')==='interactive';
const map:StandardMap=query.get('fixture')==='profile'
 ? (await (await fetch('/unreal/Saved/HexLandSessions/profile-fixture.json')).json() as {map:StandardMap}).map
 : createStandardMap({mode,scenario:query.get('scenario')??defaults[mode],seed:Number(query.get('seed')??123),radius:3,geography:'legacy',binding:'flat'},!interactive,interactive);
const onPick=()=>{};
const labWindow=window as Window & {__hexCamera?:()=>unknown;__hexStats?:unknown};
const reportStats=(stats:unknown)=>{labWindow.__hexStats=stats;};
const camera=(controls:WorldCameraControls|null)=>{
 if(!controls)return;
 labWindow.__hexCamera=controls.capture;
 if(query.get('view')==='ground'){
  const world=standardWorld(map);
  const node=standardStructures(map).map(s=>world.nodes[s.nodeId]!).filter(Boolean)
   .sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y))[0];
  if(node)requestAnimationFrame(()=>controls.restore({x:node.x,y:node.y,zoom:5,rotation:Math.PI/2,tilt:Math.PI/3}));
 }else requestAnimationFrame(()=>{controls.restore({x:query.get('camera')==='matched'?.3:0,y:0,zoom:query.get('camera')==='matched'?1:1.45,rotation:query.get('camera')==='matched'?-Math.PI/2:-Math.PI,tilt:Math.PI/2-55*Math.PI/180});});
};
function ExpeditionPreview(){
 if(map.kind!=='expedition')return null;
 const {renderState,harborRotations}=usePreviewWorld(map.state,map.state.players[0]!);
 return <WorldView state={renderState} mode="inspect" onPick={onPick} onCameraControls={camera}
  expeditionHarbors={harborRotations} expeditionShips={Object.values(map.state.ships)} showCompass={false}/>;
}
function Preview(){
 return map.kind==='game'?<WorldView state={map.state} mode="inspect" onPick={onPick} onCameraControls={camera} onRenderStats={reportStats} showCompass={false}/>:<ExpeditionPreview/>;
}
createRoot(document.getElementById('root')!).render(<Preview/>);
}
void start().catch(error=>{console.error(error);document.body.textContent='Preview failed to load';});
