import {useState} from 'react';
import {wagonDecisionPlayer,wagonDestinations,type GameState,type GameCommand} from '@hexlands/engine';
import {ResourceIcon} from './ResourceIcon';

export function WagonVoteDialog({game,onCommand}:{game:GameState;onCommand:(c:GameCommand)=>void}){
 const ballot=game.merchantTrains!.ballot!,voter=wagonDecisionPlayer(game)!;
 const camel=game.merchantTrains!.variant==='caravans',piece=camel?'camel':'wagon';
 const destinations=wagonDestinations(game.world,game.merchantTrains!);
 const [wheat,setWheat]=useState(0),[wool,setWool]=useState(0),[edge,setEdge]=useState('');
 const selected=destinations.some(d=>d.edgeId===edge)?edge:destinations[0]?.edgeId;
 if(voter.controller!=='human')return null;
 return <div className="overlay"><section className="building-upgrade-popup" role="dialog" aria-modal="true" aria-label={camel?"Caravan vote":"Merchant wagon vote"}>
  <header className="popup-topbar"><h2>{ballot.chooserId?'Place '+piece:ballot.allocating?'Assign votes':camel?'Caravan vote':'Merchant wagon vote'}</h2></header>
  <div className="dialog-scroll-body ck-popup-details">
   <p><b>{voter.name}</b> · {ballot.chooserId?'Choose a location.':ballot.allocating?'After negotiating, assign your whole bid to one location.':'Bid wheat or wool. Each card is one vote. Locations are chosen after all bids.'}</p>
   {!ballot.chooserId&&<>
    {ballot.votes.map(v=><p key={v.playerId}>{game.players.find(p=>p.id===v.playerId)?.name} · {v.wheat+v.wool} votes{v.edgeId&&` · Location ${destinations.findIndex(d=>d.edgeId===v.edgeId)+1}`}</p>)}
    {!ballot.allocating&&(['wheat','wool'] as const).map(resource=>{const value=resource==='wheat'?wheat:wool,set=resource==='wheat'?setWheat:setWool;return <p key={resource}><ResourceIcon resource={resource}/><button onClick={()=>set(Math.max(0,value-1))}>−</button><b>{value}</b><button disabled={value>=voter.resources[resource]} onClick={()=>set(value+1)}>+</button></p>;})}
   </>}
   {(ballot.chooserId||ballot.allocating)&&<>
   <p><b>Choose a highlighted edge</b></p>
   <svg className="wagon-vote-map" viewBox="-5 -5 10 10" role="group" aria-label={camel?"Camel locations":"Wagon locations"}>
    {Object.values(game.world.tiles).map(t=>{
     const x=1.5*t.q,y=-Math.sqrt(3)*(t.r+t.q/2);
     const points=Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return `${x+Math.cos(a)},${y+Math.sin(a)}`;}).join(' ');
     return <polygon key={t.id} points={points} fill={t.id===game.merchantTrains!.wateringHoleId?'#79aeb2':'#d7c294'} stroke="#9f8a64" strokeWidth=".035"/>;
    })}
    {Object.values(game.merchantTrains!.wagons).map(w=>{const a=game.world.nodes[w.tail]!,b=game.world.nodes[w.head]!;return <line key={w.edgeId} x1={a.x} y1={-a.y} x2={b.x} y2={-b.y} stroke="#81552e" strokeWidth=".15" strokeLinecap="round"/>;})}
    {destinations.map((d,i)=>{const a=game.world.nodes[d.tail]!,b=game.world.nodes[d.head]!;return <g key={d.edgeId} role="button" tabIndex={0} aria-label={`${camel?"Camel":"Wagon"} location ${i+1}`} aria-pressed={selected===d.edgeId} onClick={()=>setEdge(d.edgeId)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setEdge(d.edgeId);}}}>
     <line x1={a.x} y1={-a.y} x2={b.x} y2={-b.y} stroke="transparent" strokeWidth=".46"/>
     <line x1={a.x} y1={-a.y} x2={b.x} y2={-b.y} stroke={selected===d.edgeId?'#b66b20':'#f8e277'} strokeWidth=".18" strokeLinecap="round"/>
    </g>;})}
   </svg>
   <p>Location {Math.max(1,destinations.findIndex(d=>d.edgeId===selected)+1)} of {destinations.length}
    <button aria-label="Previous location" onClick={()=>{const i=destinations.findIndex(d=>d.edgeId===selected);setEdge(destinations[(i+destinations.length-1)%destinations.length]!.edgeId);}}>‹</button>
    <button aria-label="Next location" onClick={()=>{const i=destinations.findIndex(d=>d.edgeId===selected);setEdge(destinations[(i+1)%destinations.length]!.edgeId);}}>›</button>
   </p></>}
  </div>
  <footer className="dialog-footer"><button className="primary" disabled={!!(ballot.chooserId||ballot.allocating)&&!selected} onClick={()=>{
   if(ballot.chooserId&&selected)onCommand({type:'placeWagon',playerId:voter.id,edgeId:selected});
   else if(ballot.allocating&&selected)onCommand({type:'assignWagonVote',playerId:voter.id,edgeId:selected});
   else if(!ballot.allocating&&!ballot.chooserId)onCommand({type:'voteWagon',playerId:voter.id,wheat,wool});
  }}>{ballot.chooserId?'Place '+piece:ballot.allocating?'Assign votes':'Submit bid'}</button></footer>
 </section></div>;
}
