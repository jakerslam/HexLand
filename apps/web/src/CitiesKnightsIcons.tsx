import {useId} from 'react';
import type {CommodityId} from '@hexlands/content';
import './cities-knights.css';
const title=(s:string)=>s.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase());
export function CommodityIcon({good,size=26}:{good:CommodityId;size?:number}){
 const id=useId();
 return <svg width={size} height={size} style={{flex:'none'}} viewBox="0 0 64 64" role="img" aria-label={good==='coin'?'Gold coins':title(good)} className="ck-icon">
  <g strokeLinejoin="round" strokeLinecap="round">
   {good==='paper'?<PaperArtwork id={id}/>:good==='cloth'?<ClothArtwork id={id}/>:<CoinArtwork/>}
  </g>
 </svg>;
}

function PaperArtwork({id}:{id:string}){
 return <>
  <defs>
   <linearGradient id={id+'-page'} x1=".1" y1=".2" x2=".88" y2=".82">
    <stop stopColor="#e2c99b"/>
    <stop offset=".42" stopColor="#fff5d9"/>
    <stop offset=".72" stopColor="#fff0cc"/>
    <stop offset="1" stopColor="#e7cf9f"/>
   </linearGradient>
  </defs>
  <path d="M6 46c4-7 35-11 49-7 6 2 5 7-1 11L36 61c-5 1-23-7-28-10-3-2-3-3-2-5Z" fill="#38251a" opacity=".22"/>
  <g stroke="#705037" strokeWidth="1.45">
   <path d="M5 46 27 12l30 12c-4 6-10 17-16 25l-4 9-8 1-6-4-6-1-6-4-5-1Z" fill="#b48a58"/>
   <path d="M7 44 27 9l30 12c-7 9-13 22-21 34l-6 1-6-4-5-1-8-4-4-1Z" fill="#ead8ae"/>
   <path d="M6 40c4-4 8-12 11-17l12-16 31 14c-4 4-8 9-11 15l-12 17-7-1-4-4-6-1-4-3-9-2Z" fill="#c8a773"/>
   <path d="M7 38c7-8 10-16 17-24l6-9 8 4 8 2 6 4 7 2c-9 10-15 22-20 29l-4 5-7-2-6-4-4-1-6-4Z" fill={`url(#${id}-page)`}/>
  </g>
  <path d="m9 38 6-8 6-12 10-11 6 4 8 2 9 5-8-2-4 2-7-3-5 2-4-1-9 10-2 7Z" fill="#f0dbb5" opacity=".74"/>
  <path d="M23 22c3-3 5-7 7-10l7 2-5 2-3 6-4 2Zm-5 14 6-7 2 2-2 5 2 6-6-3Z" fill="#c9a370" opacity=".21"/>
  <path d="M12 37c3-3 5-7 7-11m6-9 6-8 7 3m8 3 7 4M10 45l8 3 5 1 6 4 6 1m-21-3 5 3 5 1 5 3 6-1" fill="none" stroke="#fff3d3" strokeWidth="1.2"/>
  <path d="M35 51c2-3 3-6 5-8l5 1-6 6Z" fill="#f8e8bf" stroke="#97764d" strokeWidth="1.05"/>
 </>;
}

function ClothArtwork({id}:{id:string}){
 return <>
  <defs>
   <linearGradient id={id+'-bolt'} x1=".18" y1="0" x2=".62" y2="1">
    <stop stopColor="#8d629a"/><stop offset=".27" stopColor="#d9b4dd"/>
    <stop offset=".54" stopColor="#ae7aba"/><stop offset=".85" stopColor="#6a427e"/>
    <stop offset="1" stopColor="#57366b"/>
   </linearGradient>
   <linearGradient id={id+'-fold'} x1=".18" y1="0" x2=".8" y2=".97">
    <stop stopColor="#83578f"/><stop offset=".4" stopColor="#b682bb"/>
    <stop offset=".64" stopColor="#dbb5d8"/><stop offset="1" stopColor="#805491"/>
   </linearGradient>
   <linearGradient id={id+'-spiral'} x1="0" y1="0" x2=".87" y2=".95">
    <stop stopColor="#dfc0e3"/><stop offset=".44" stopColor="#b488bf"/><stop offset="1" stopColor="#684070"/>
   </linearGradient>
  </defs>
  <path d="M5 47c4-5 34-14 49-13 8 0 9 5 4 10-8 7-31 15-46 15-8 0-10-7-7-12Z" fill="#2e2037" opacity=".24"/>
  <g stroke="#46304e" strokeWidth="1.55">
   <path d="M20 24 49 13c7-1 11 2 12 8 2 6 0 12-4 15L32 48 6 44c5-7 10-14 14-20Z" fill="#6d4579"/>
   <path d="M18 28 50 17c5 6 1 11 1 16 0 4 5 7 10 10l-28 14c-5 2-8 1-12-2L4 44c7-3 12-8 14-16Z" fill={`url(#${id}-fold)`}/>
   <path d="M12 42c5 4 8 8 17 11 3 1 8-1 11-2m-18-16c-2 7 2 11 9 16m11-19c-3 5-2 9 2 14" fill="none" stroke="#794c87" strokeWidth="1.05"/>
   <path d="M9 42c7 3 14 12 22 12l26-13" fill="none" stroke="#f0d7db" strokeWidth="1.6"/>
   <path d="M8 46c6 4 13 10 20 11m7-1 24-12" fill="none" stroke="#f1d9d4" strokeWidth="1.12" strokeDasharray="1.15 2.25"/>
   <path d="m37 49 2-4 4 1-2 4-4-1Zm8-4 2-4 4 1-2 4-4-1Z" fill="#e8b98f" stroke="none" opacity=".86"/>
   <path d="M11 17 40 6c8-3 15 2 18 10 2 6 0 12-5 14L23 43 11 17Z" fill={`url(#${id}-bolt)`}/>
   <path d="M17 18 44 8m-22 11 18-7m-9 17 22-9m-23 13 21-9" fill="none" stroke="#e8cae7" strokeWidth=".95" opacity=".63"/>
   <path d="M13 17c6-3 13 2 16 9 3 8 2 14-4 17-6 3-13-2-16-9-3-7-2-14 4-17Z" fill={`url(#${id}-spiral)`}/>
   <path d="M13 22c4-4 10 0 12 6 3 6 1 11-3 12-4 1-9-2-11-7-2-5-1-8 2-9 3-2 7 2 8 5 2 4 0 6-2 6-2-1-3-3-3-5" fill="none" stroke="#5d3b69" strokeWidth="1.6"/>
   <path d="M11 21c-2 4-1 8 1 12m5-13c3 1 5 3 7 6m-1 14c-2 1-4 0-6-1" fill="none" stroke="#eed4e9" strokeWidth="1.2"/>
  </g>
 </>;
}

function CoinArtwork(){
 return <g stroke="#785020" strokeWidth="1.6">
  {/* Stacks have individual milled edges, recessed rims and an original mint mark. */}
  {[0,1,2].map(level=><g key={level} transform={`translate(0 ${-level*6})`}>
   <path d="M31 32v6c0 4 28 4 28-1v-6Z" fill="#b77a24"/>
   <path d="m36 35 0 5m5-4v5m6-5v5m6-6v5" fill="none" stroke="#e6b74e" strokeWidth="1"/>
   <ellipse cx="45" cy="31" rx="14" ry="6" fill="#f4cf69"/>
   <ellipse cx="45" cy="31" rx="10.5" ry="3.6" fill="#e2ad3d" stroke="#fff0a4" strokeWidth="1"/>
   <path d="m40 31 5-2 5 2-5 2Z" fill="#fff0a4" stroke="#bb8730" strokeWidth=".8"/>
  </g>)}
  {[0,1].map(level=><g key={level} transform={`translate(0 ${-level*6})`}>
   <path d="M5 43v6c0 8 29 8 29 0v-6Z" fill="#b77a24"/>
   <path d="m9 47 0 6m5-5v6m6-5v6m6-7v6m5-9v5" fill="none" stroke="#e7b549" strokeWidth="1"/>
   <ellipse cx="19.5" cy="43" rx="14.5" ry="6.5" fill="#f4cf69"/>
   <ellipse cx="19.5" cy="43" rx="11" ry="4" fill="#e2ad3d" stroke="#ffefa1" strokeWidth="1"/>
   <path d="m14 43 5-2 6 2-6 2Z" fill="#fff0a4" stroke="#bb8730" strokeWidth=".8"/>
  </g>)}
  <g transform="rotate(23 44 45)">
   <ellipse cx="46" cy="46" rx="11" ry="14" fill="#b57a26"/>
   <ellipse cx="43" cy="45" rx="11" ry="14" fill="#f2c859"/>
   <ellipse cx="43" cy="45" rx="8" ry="10.5" fill="#dba139" stroke="#fff1a6" strokeWidth="1.2"/>
   <path d="m43 38 4 3v6l-4 4-4-4v-6Z" fill="#ffdf80" stroke="#a87529" strokeWidth="1.1"/>
   <path d="m43 41 0 6m-2-3h4" fill="none" stroke="#b27e2c" strokeWidth="1"/>
   <path d="M37 39q-2 4-1 7m4-13 4-1" fill="none" stroke="#fff5bd" strokeWidth="1.5"/>
  </g>
  <path d="m35 16 5-2m-30 25 5-1" fill="none" stroke="#fff4b4" strokeWidth="1.4"/>
 </g>;
}

export function EventDieIcon({face}:{face:'barbarian'|'trade'|'politics'|'science'}){
 return <svg className="ck-event-icon" width="27" height="27" viewBox="0 0 32 32" role="img" aria-label={title(face)+' event'}>
 <rect x="1" y="1" width="30" height="30" rx="6" fill={{barbarian:'#805144',trade:'#a27a32',politics:'#70578b',science:'#427663'}[face]} stroke="#e6cc96" strokeWidth="2"/>
 <g fill="#ffebba" stroke="#ffebba" strokeWidth="1.5" strokeLinejoin="round">
 {face==='barbarian'?<><path d="m5 22 22 0-4 5H10Z"/><path d="M16 5v15m-2-13-7 12h7Z"/></>:
 face==='trade'?<><path d="M6 12h20l-3-6H9Z"/><path d="M8 16h16v10H8Z"/><path d="M13 17v9m6-9v9" stroke="#a27a32"/></>:
 face==='politics'?<><path d="m5 12 11-7 11 7Z"/><path d="M8 15v9m8-9v9m8-9v9" fill="none" strokeWidth="3"/><path d="M5 26h22"/></>:
 <><path d="M12 6h8m-6 0v8L7 25h18l-7-11V6" fill="none" strokeWidth="2"/><path d="m11 20-3 5h16l-4-5Z"/></>}
 </g></svg>;
}
