export type BuildingKind='road'|'settlement'|'city';
export function BuildingArt({kind,size=36}:{kind:BuildingKind;size?:number}){
 return <svg className={`building-art building-art-${kind}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
  {kind==='road'?<g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 34h24l8-20"/><path d="M8 39h24l8-20" stroke="#f0dcad" strokeWidth="2"/></g>:<g stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"><path fill="#f1e4c6" d="M8 22 24 9l16 13v18H8z"/><path fill="currentColor" d="M5 23 24 7l19 16-3.5 4L24 13 8.5 27z"/><path fill="#fff1d4" d="M19 29h10v11H19z"/><path fill="#f2c758" d="M21 30h6v10h-6z"/>{kind==='city'&&<path fill="#d6ae59" d="M6 42h36v3H6zM13 19h7v7h-7zm15 0h7v7h-7z"/>}</g>}
 </svg>;
}
