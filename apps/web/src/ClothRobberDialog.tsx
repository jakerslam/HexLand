import {legalActions,type GameCommand,type GameState} from '@hexlands/engine';

const terrainColors:Record<string,string>={forest:'#64875b',farmland:'#d2aa58',pasture:'#9ebc73',clay:'#b77b56',mountain:'#8995a0',desert:'#d6bf8b',lake:'#73a9be'};

export function ClothRobberDialog({game,onCommand}:{game:GameState;onCommand:(command:GameCommand)=>void}){
 const choices=legalActions(game).filter(c=>c.type==='chooseClothRobber');
 const tiles=Object.values(game.world.tiles);
 const position=(q:number,r:number)=>({x:1.5*q,y:-Math.sqrt(3)*(r+q/2)});
 const centers=tiles.filter(t=>t.terrainId!=='lake').map(t=>position(t.q,t.r));
 const left=Math.min(...centers.map(p=>p.x))-1.1,top=Math.min(...centers.map(p=>p.y))-1.1;
 const width=Math.max(...centers.map(p=>p.x))-left+1.1,height=Math.max(...centers.map(p=>p.y))-top+1.1;
 return <div className="overlay"><section className="building-upgrade-popup cloth-robber-popup" role="dialog" aria-modal="true" aria-label="Place the robber">
  <header className="popup-topbar"><h2>Place the robber</h2></header>
  <div className="dialog-scroll-body ck-popup-details">
   <p>Choose one of the highlighted mainland 12 hexes.</p>
   <svg className="wagon-vote-map cloth-robber-map" viewBox={`${left} ${top} ${width} ${height}`} role="group" aria-label="Choose the robber's starting hex">
    {tiles.map(t=>{
     const {x,y}=position(t.q,t.r),choice=choices.find(c=>c.tileId===t.id);
     const points=Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return `${x+Math.cos(a)},${y+Math.sin(a)}`;}).join(' ');
     return <g key={t.id} {...(choice?{role:'button',tabIndex:0,'aria-label':`Choose ${t.terrainId} hex ${t.id}`,onClick:()=>onCommand(choice),onKeyDown:(e:React.KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onCommand(choice);}}}:{})}>
      <polygon points={points} fill={terrainColors[t.terrainId]??'#b4aa88'} stroke={choice?'#ffe16a':'#54717c'} strokeWidth={choice?'.15':'.035'}/>
      {choice&&<text x={x} y={y} dominantBaseline="central" textAnchor="middle" fontSize=".65" fontWeight="bold" fill="#25231a">12</text>}
     </g>;
    })}
   </svg>
   <div className="cloth-robber-choices">{choices.map((choice,i)=>{
    const tile=game.world.tiles[choice.tileId]!;
    return <button key={choice.tileId} onClick={()=>onCommand(choice)}>12 · {tile.terrainId} · Option {i+1}</button>;
   })}</div>
  </div>
 </section></div>;
}
