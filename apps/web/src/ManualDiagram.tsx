import * as React from 'react';

type DiagramKind='placement'|'shipping'|'development'|'logistics'|'expedition';
const hexPoints=(x:number,y:number,r:number)=>Array.from({length:6},(_,i)=>{
 const a=i*Math.PI/3;return `${x+Math.cos(a)*r},${y+Math.sin(a)*r}`;
}).join(' ');
function Hex({x,y,r=34,fill}:{x:number;y:number;r?:number;fill:string}){
 return <polygon points={hexPoints(x,y,r)} fill={fill} stroke="#806c4a" strokeWidth="1.5" strokeLinejoin="round"/>;
}
function House({x,y,scale=1}:{x:number;y:number;scale?:number}){
 return <g transform={`translate(${x} ${y}) scale(${scale})`} stroke="#62442e" strokeWidth="1.6" strokeLinejoin="round">
  <path d="M-12 0v-15L0-23l12 8V0L0 5Z" fill="#e1b77b"/>
  <path d="M0-23 12-15V0L0 5Z" fill="#bb8b54"/>
  <path d="m-15-14 15-13 15 12-3 3L0-21l-12 10Z" fill="#a95e43"/>
  <path d="M-5 2v-9l5-2v9" fill="#70523a"/>
 </g>;
}
function Ship({x,y}:{x:number;y:number}){
 return <g transform={`translate(${x} ${y})`} stroke="#634633" strokeWidth="1.6" strokeLinejoin="round">
  <path d="M-21 0Q0 9 21 0l-6 10Q0 16-15 9Z" fill="#9e633d"/>
  <path d="M0 1v-26M1-24Q16-16 14-4H1Z" fill="#f3dfad"/>
 </g>;
}
function Cargo({x,y}:{x:number;y:number}){
 return <g transform={`translate(${x} ${y})`} stroke="#795235" strokeWidth="1.5">
  <path d="M-10-8 0-13l10 5V4L0 9l-10-5Z" fill="#c7975e"/>
  <path d="M-10-8 0-3l10-5M0-3V9M-8-5l6 8" fill="none"/>
 </g>;
}
const captions:Record<DiagramKind,string>={
 placement:'Leave an empty intersection between settlements. Roads run along hex edges.',
 shipping:'Roads and ships use different edges. Your settlement or city can connect the two networks.',
 development:'Development levels belong to the player. Upgrading a track benefits all of that player’s cities.',
 logistics:'Follow connected routes to move cargo toward its matching delivery site.',
 expedition:'Load cargo at a harbor, sail along sea routes, and deliver or deploy at an eligible destination.'
};

/** Original schematic illustrations for the in-game manuals. */
export function ManualDiagram({kind}:{kind:DiagramKind}){
 const id=React.useId();
 return <figure className="manual-diagram">
  <svg viewBox="0 0 300 126" role="img" aria-labelledby={id}>
   <title id={id}>{captions[kind]}</title>
   {kind==='placement'&&<>
    <Hex x={71} y={64} fill="#b6c986"/><Hex x={122} y={35} fill="#e0bb75"/>
    <Hex x={122} y={93} fill="#a7bd83"/><Hex x={173} y={64} fill="#d0ad76"/>
    <path d="M88 35 105 64" stroke="#895536" strokeWidth="6" strokeLinecap="round"/>
    <House x={88} y={35} scale={.8}/>
    <circle cx="105" cy="64" r="8" fill="#c7604c" stroke="#fff2d0" strokeWidth="2"/>
    <path d="m101 60 8 8m0-8-8 8" stroke="#fff2d0" strokeWidth="2"/>
    <circle cx="139" cy="64" r="8" fill="#6f9951" stroke="#fff2d0" strokeWidth="2"/>
    <path d="m135 64 3 3 5-6" fill="none" stroke="#fff2d0" strokeWidth="2"/>
   </>}
   {kind==='shipping'&&<>
    <Hex x={91} y={65} fill="#b8c98a"/><Hex x={142} y={36} fill="#d9b975"/>
    <Hex x={142} y={94} fill="#87b5c4"/><Hex x={193} y={65} fill="#87b5c4"/>
    <path d="m108 36 17 29" stroke="#895536" strokeWidth="6" strokeLinecap="round"/>
    <House x={125} y={65} scale={.85}/><Ship x={176} y={88}/>
   </>}
   {kind==='development'&&<>
    {[0,1,2].map((n)=><g key={n} transform={`translate(${66+n*83} 0)`}>
     <path d="M-26 91H26" stroke="#a38960" strokeWidth="3" strokeLinecap="round"/>
     <House x={0} y={83} scale={.9+n*.2}/>
     {n>0&&<path d={n===1?'M-17 71V48h10v20M10 70V48h8v22':'M-20 71V40h11v28M9 68V36h12v35'} fill="#d4ad75" stroke="#62442e" strokeWidth="2"/>}
     <text y="110" textAnchor="middle" fontSize="11" fill="#614c36">Level {n+1}</text>
    </g>)}
   </>}
   {kind==='logistics'&&<>
    <Hex x={60} y={64} fill="#b6c986"/><Hex x={111} y={35} fill="#d2ae79"/><Hex x={162} y={64} fill="#b6c986"/><Hex x={213} y={35} fill="#d2ae79"/>
    <path d="m77 35 34 0 17 29 34 0 17-29 34 0" fill="none" stroke="#895536" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
    <g transform="translate(134 72)" stroke="#62442e" strokeWidth="2"><path d="M-19-12H18L14 0h-29Z" fill="#b47e4b"/>
     <circle cx="-12" cy="3" r="5" fill="#e2bc80"/><circle cx="11" cy="3" r="5" fill="#e2bc80"/></g>
    <Cargo x={132} y={54}/><House x={230} y={64}/>
   </>}
   {kind==='expedition'&&<>
    <Hex x={60} y={64} fill="#b6c986"/><Hex x={111} y={35} fill="#87b5c4"/><Hex x={162} y={64} fill="#87b5c4"/><Hex x={213} y={35} fill="#b6c986"/>
    <House x={76} y={35} scale={.75}/><Ship x={140} y={72}/><Cargo x={140} y={62}/>
    <path d="M99 92q39 15 79 0" fill="none" stroke="#f4e6bd" strokeWidth="2.5" strokeDasharray="5 4"/>
    <House x={196} y={35} scale={.75}/>
   </>}
  </svg>
  <figcaption>{captions[kind]}</figcaption>
 </figure>;
}
