import type {CommodityId} from '@hexlands/content';
import './cities-knights.css';
const title=(s:string)=>s.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase());
export function CommodityIcon({good,size=26}:{good:CommodityId;size?:number}){
 return <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={good} className="ck-icon">
 <g stroke="#59432b" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
 {good==='paper'?<><path d="M9 12 32 8 40 16 37 38 12 40 7 33Z" fill="#c19b60"/><path d="M12 8 32 6 39 13 35 34 12 36 8 29Z" fill="#f4d995"/><path d="m32 6-1 9 8-2M15 18l14-2m-15 7 16-2m-15 7 12-2" fill="none" stroke="#a67c43"/></>:
 good==='cloth'?<><path d="m7 24 19-9 16 7-2 13-20 8-14-8Z" fill="#7954a0"/><path d="m7 24 19-9 16 7-21 10Z" fill="#b994ce"/><path d="m21 32-1 11m-9-15 10 7 17-8m-27 5 9 5" fill="none" stroke="#583c7a"/><path d="m15 23 12-6 9 4" fill="none" stroke="#e0bde5"/></>:
 <><path d="M8 31v6c0 7 27 7 29 0v-6" fill="#a66e1d"/><ellipse cx="22.5" cy="30" rx="14.5" ry="6" fill="#e9b746"/><path d="M13 22v6c0 6 27 6 28 0v-6" fill="#bc8422"/><ellipse cx="27" cy="21" rx="14" ry="6" fill="#ffda73"/><path d="m22 21 5-3 6 3-6 3Z" fill="#d99b2c"/></>}
 </g></svg>;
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
