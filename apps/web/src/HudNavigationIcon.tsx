export function HudNavigationIcon({kind}:{kind:'home'|'history'}){
 return (
  <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true" focusable="false" strokeLinecap="round" strokeLinejoin="round">
   {kind==='home'?(
    <g stroke="#412c1e" strokeWidth="1.45">
     <path d="M6.5 14.5 16 8l9.5 6.5V27H6.5Z" fill="#eed8a9"/>
     <path d="M21 6h4v8l-4-3Z" fill="#a97149"/>
     <path d="M3 15.5 15 4.6a1.5 1.5 0 0 1 2 0l12 10.9-2.7 2.8L16 8.8 5.7 18.3Z" fill="#b96b45"/>
     <path d="m5.8 15.2 9.5-8.6a1 1 0 0 1 1.4 0l9.6 8.6" fill="none" stroke="#efa773" strokeWidth="1.1"/>
     <path d="M9.3 20h3.8v3.8H9.3Z" fill="#839da2"/>
     <path d="M16.4 27v-7a2.8 2.8 0 0 1 5.6 0v7Z" fill="#895533"/>
     <path d="M20.3 23h.1" stroke="#f6d68b" strokeWidth="1.4"/>
     <path d="M6 27h20" stroke="#573a28" strokeWidth="2"/>
    </g>
   ):(
    <g stroke="#493323" strokeWidth="1.45">
     <path d="M7 4.5h13l4.5 4.6V26a1.5 1.5 0 0 1-1.5 1.5H7A2.5 2.5 0 0 1 4.5 25V7A2.5 2.5 0 0 1 7 4.5Z" fill="#e9cc93"/>
     <path d="M7.2 7.2v17.5" stroke="#fff0c7" strokeWidth="1.2"/>
     <path d="M20 4.5v4.6h4.5" fill="#b98952"/>
     <path d="M10 11h7.6m-7.6 4h4.4m-4.4 4h2.5" fill="none" stroke="#91643e" strokeWidth="1.45"/>
     <circle cx="22.2" cy="21.8" r="7.1" fill="#c58d47"/>
     <circle cx="22.2" cy="21.8" r="5.25" fill="#fff0c9" stroke="#966135" strokeWidth="1"/>
     <path d="M22.2 18.7v3.2l2 1.3" fill="none" stroke="#533a29" strokeWidth="1.5"/>
    </g>
   )}
  </svg>
 );
}
