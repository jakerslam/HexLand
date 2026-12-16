export type BuildingKind='road'|'settlement'|'city';
export function BuildingArt({kind,size=36}:{kind:BuildingKind;size?:number}){
 return <svg className={`building-art building-art-${kind}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
  {kind==='road'?<g stroke="currentColor" strokeLinejoin="round" strokeWidth="2"><path fill="#b98248" d="m6 28 27-15 9 5-27 16z"/><path fill="#815b3d" d="m15 34 27-16v6L15 40z"/><path fill="#d5a267" d="m6 28 9 6v6l-9-6z"/><path fill="none" stroke="#f5deb3" strokeLinecap="round" strokeWidth="2.5" d="m13 29 21-12m-16 16 21-12"/><path fill="none" stroke="#704c33" strokeLinecap="round" d="m18 24 5 3m2-7 5 3m-5 10 5 3m2-7 5 3"/></g>:<g stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"><path fill="#f1e4c6" d="M8 22 24 9l16 13v18H8z"/><path fill="currentColor" d="M5 23 24 7l19 16-3.5 4L24 13 8.5 27z"/><path fill="#fff1d4" d="M19 29h10v11H19z"/><path fill="#f2c758" d="M21 30h6v10h-6z"/>{kind==='city'&&<path fill="#d6ae59" d="M6 42h36v3H6zM13 19h7v7h-7zm15 0h7v7h-7z"/>}</g>}
 </svg>;
}
