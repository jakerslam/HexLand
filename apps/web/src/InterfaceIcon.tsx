import type {ReactNode} from 'react';

export type InterfaceIconKind='inventory'|'hammer'|'settings'|'manual'|'cards'|'trade';
const gearOutline=Array.from({length:48},(_,index)=>{
 const angle=index*Math.PI/24-Math.PI/2,radius=[27,27,22,22,27,27][index%6];
 return `${index?'L':'M'}${(32+Math.cos(angle)*radius).toFixed(2)} ${(32+Math.sin(angle)*radius).toFixed(2)}`;
}).join(' ')+'Z';

/** Original illustrated vector controls. Labels belong to the surrounding buttons. */
const artwork:Record<InterfaceIconKind,ReactNode>={
 inventory:<>
  <path d="M13 26 Q6 4 30 5 Q51 5 53 28" fill="none" stroke="#41291f" strokeWidth="6"/>
  <path d="M13 26 Q8 7 30 7 Q49 7 52 28" fill="none" stroke="#ac7950" strokeWidth="2.5"/>
  <path d="m12 23 40 -3 4 32 Q56 58 49 59 L14 59 Q8 58 8 52Z" fill="#7d482d" stroke="#37271e" strokeWidth="2"/>
  <path d="m12 26 37 -3 2 31 -37 2Z" fill="#a26a40"/>
  <path d="m45 22 7 -2 4 32 q0 6 -7 7 l-4 -7Z" fill="#593723"/>
  <path d="M10 21 Q29 15 52 20 L51 35 Q32 46 10 36Z" fill="#b48150" stroke="#533522" strokeWidth="1.8"/>
  <path d="M12 23 Q31 18 50 22 L49 26 Q30 22 12 28Z" fill="#d3a06a"/>
  <path d="M13 30 V35 Q31 42 48 34 V27 M14 48 V53 H44" fill="none" stroke="#e0b783" strokeWidth=".9" strokeDasharray="2 2"/>
  <path d="M28 24 h9 v27 l-5 4 -4 -4Z" fill="#65442d" stroke="#4c3021" strokeWidth="1.2"/>
  <path d="M28 34 h10 v11 H28Z" fill="#d9b463" stroke="#4f3723" strokeWidth="1.6"/>
  <path d="M30 36 h6 v7 h-6Z" fill="#694a2d"/><path d="M33 35 v7" stroke="#f2d890" strokeWidth="1.3"/>
  <path d="m15 43 5 -1 m20 10 4 -1" stroke="#d09a60" strokeWidth="1.2"/>
 </>,
 hammer:<>
  <g transform="rotate(39 32 32)">
   <path d="M27 24 H37 L38 57 Q32 63 26 57Z" fill="#86532f" stroke="#302b27" strokeWidth="2"/>
   <path d="m29 28 -1 27 3 2 2 -29Z" fill="#cc9555"/>
   <path d="m35 29 1 26 -3 3V29Z" fill="#68432b"/>
   <path d="m28 43 8 2 m-8 3 8 2 m-8 3 8 2" stroke="#70482d" strokeWidth="1.2"/>
   <path d="M9 9 50 7 54 12 53 25 12 28 8 24Z" fill="#7e929b" stroke="#293a42" strokeWidth="2"/>
   <path d="m9 9 41 -2 4 5 -42 3Z" fill="#d7e1df"/>
   <path d="m12 15 42 -3 -1 13 -41 3Z" fill="#92a5ab"/>
   <path d="m12 15 5 -1v13l-5 1 -4 -4 1 -15Z" fill="#596b75"/>
   <path d="m47 13 7 -1 -1 13 -7 1Z" fill="#c4d1d2"/>
   <path d="m20 17 20 -1 m-18 4 10 -1" stroke="#b8c7ca" strokeWidth="1.5"/>
  </g>
 </>,
 settings:<>
  <path d={gearOutline} transform="translate(0 2)" fill="#47585f" stroke="#25333a" strokeWidth="2"/>
  <path d={gearOutline} fill="#99a9ad" stroke="#394b54" strokeWidth="1.6"/>
  <path d="M17 18 Q32 5 47 18" fill="none" stroke="#e2e7de" strokeWidth="2.5"/>
  <circle cx="32" cy="32" r="17.5" fill="#c2cbca" stroke="#6d8189" strokeWidth="1.5"/>
  <circle cx="32" cy="33" r="11" fill="#3a4a52" stroke="#dce0d5" strokeWidth="1.5"/>
  <path d="M24 37 Q24 25 36 26" fill="none" stroke="#202f37" strokeWidth="3"/>
  <path d="M23 45 Q33 51 43 43" fill="none" stroke="#e8e9dc" strokeWidth="1.2"/>
 </>,
 manual:<>
  <path d="m12 11 35 -5 8 6 v44 l-35 5 -9 -5Z" fill="#4c3024" stroke="#33271f" strokeWidth="2"/>
  <path d="m18 13 33 -4v43l-33 5Z" fill="#f0dcac" stroke="#705136" strokeWidth="1.4"/>
  <path d="m21 17 30 -4 m-30 8 30 -4 m-30 8 30 -4 m-30 8 30 -4 m-30 8 30 -4 m-30 8 30 -4 m-30 8 30 -4" stroke="#d1b785" strokeWidth="1"/>
  <path d="m12 9 34 -5 6 4v44l-34 5 -6 -5Z" fill="#8a5332" stroke="#432e22" strokeWidth="1.8"/>
  <path d="m18 14 30 -4v37l-30 5Z" fill="#aa7445"/>
  <path d="M12 10v42l6 5V14Z" fill="#69412c"/>
  <path d="m22 18 21 -3 v28l-21 3Z" fill="none" stroke="#d6b26d" strokeWidth="1.4"/>
  <path d="m32 21 -6 12 6 -3 6 1Z" fill="#ecd39a"/><path d="M32 29v9m-4 1 8 -1" stroke="#e8cb8b" strokeWidth="1.6"/>
  <path d="m14 19 3 1 m-3 24 3 1" stroke="#d3ab6c" strokeWidth="2"/>
  <path d="m40 52 5 -1 v11l-3 -3 -2 3Z" fill="#b24c38"/>
 </>,
 cards:<>
  <g transform="rotate(-20 32 35)"><rect x="9" y="10" width="29" height="44" rx="3" fill="#5e7e94" stroke="#2c3c49" strokeWidth="1.8"/><rect x="12" y="13" width="23" height="38" rx="1" fill="none" stroke="#d0cba0" strokeWidth="1.2"/></g>
  <g transform="rotate(17 35 35)"><rect x="28" y="11" width="28" height="44" rx="3" fill="#55796b" stroke="#293f39" strokeWidth="1.8"/><rect x="31" y="14" width="22" height="38" rx="1" fill="none" stroke="#d6d2a6" strokeWidth="1.2"/></g>
  <rect x="20" y="15" width="29" height="45" rx="3" fill="#f0dfb5" stroke="#5d4830" strokeWidth="1.8"/>
  <rect x="23" y="18" width="23" height="39" rx="1" fill="#dfc996" stroke="#b59760" strokeWidth="1"/>
  <path d="M24 19h21v5H24Z" fill="#fff1cd"/>
  <path d="m34 26 3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1Z" fill="#a66c38" stroke="#764c2b" strokeWidth="1.1"/>
  <path d="m34 28 2 6 5 1 -7 3Z" fill="#e7b965"/>
  <path d="M27 50h15m-12 3h9" stroke="#9a7a49" strokeWidth="1.1"/>
 </>,
 trade:<>
  <path d="M9 24 Q14 8 36 10 V5 L55 18 36 28 v-6 Q21 20 15 29Z" fill="#c99b49" stroke="#5a452e" strokeWidth="1.8"/>
  <path d="M12 22 Q20 11 37 13V9l12 9 -12 -2 Q22 13 16 25Z" fill="#f2d18b"/>
  <path d="M55 40 Q50 56 28 54v5L9 46 28 36v6 Q43 44 49 35Z" fill="#769e94" stroke="#304f4b" strokeWidth="1.8"/>
  <path d="M51 42 Q43 52 28 51v4L15 46 28 47 Q42 50 47 40Z" fill="#b4d0b8"/>
  <ellipse cx="32" cy="33" rx="10" ry="9" fill="#ae783d" stroke="#5a452e" strokeWidth="1.3"/>
  <ellipse cx="32" cy="31" rx="10" ry="9" fill="#e2b65e" stroke="#70502d" strokeWidth="1.3"/>
  <ellipse cx="32" cy="31" rx="7" ry="6" fill="none" stroke="#f7d989" strokeWidth="1.2"/>
  <path d="m32 27 3 4 -3 4 -3 -4Z" fill="#996a34"/>
 </>,
};
export function InterfaceIcon({kind,className='',size=28}:{kind:InterfaceIconKind;className?:string;size?:number}){
 return <svg className={`interface-icon ${className}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false"><g fill="none" stroke="none" strokeLinecap="round" strokeLinejoin="round">{artwork[kind]}</g></svg>;
}
