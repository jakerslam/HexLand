export function HudNavigationIcon({kind}:{kind:'home'|'history'}){
 return <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
  {kind==='home'?<><path d="M3 15 16 4l13 11M7 13v15h18V13"/><path d="M13 28V18h6v10"/></>:<><path d="M5 13a12 12 0 1 1 1 10M5 6v7h7"/><path d="M17 9v8l5 3"/></>}
 </svg>;
}
