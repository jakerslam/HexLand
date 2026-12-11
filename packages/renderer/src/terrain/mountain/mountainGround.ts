export function mountainGroundSvg(){
 const scree=Array.from({length:75},(_,index)=>{
  const x=(index*67%241)+7,y=(index*113%239)+8,r=1.1+(index*7%9)/10,color=index%4===0?'#d4d4c8':'#4f5e66',opacity=index%3===0?.18:.1;
  return `<path d="M${x-r} ${y}l${r} ${-r*.58} ${r*1.35} ${r*.62} ${-r*.28} ${r*.9}z" fill="${color}" opacity="${opacity}"/>`;
 }).join('');
 const strata=`<path d="M31 81q22-13 47-4m-18 9 23 5m91 13q21-12 42-3m-69 12 17 5M43 174q19-10 41-4m78 26q22-11 43-2" fill="none" stroke="#e0e0d4" stroke-width="3" stroke-linecap="round" opacity=".15"/><path d="m23 95 18 5m108 23 19 5M66 190l22 4m84-105 18 4" fill="none" stroke="#4c5961" stroke-width="4" stroke-linecap="round" opacity=".13"/>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><defs><linearGradient id="stone" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#a5abad"/><stop offset=".5" stop-color="#899397"/><stop offset="1" stop-color="#717c82"/></linearGradient><pattern id="mineral" width="31" height="27" patternUnits="userSpaceOnUse"><circle cx="5" cy="8" r="1.4" fill="#e1e0d5" opacity=".24"/><circle cx="20" cy="18" r="1" fill="#414f57" opacity=".25"/><path d="m13 3 2 2m9 11 2 2M2 21l2-1" stroke="#ece8d9" stroke-width="1" opacity=".17"/></pattern></defs><rect width="256" height="256" fill="url(#stone)"/><rect width="256" height="256" fill="url(#mineral)"/>${strata}${scree}<path d="M8 16q92-14 240 0" fill="none" stroke="#f4f0e2" stroke-width="3" opacity=".2"/></svg>`;
}
