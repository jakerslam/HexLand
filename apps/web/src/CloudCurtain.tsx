import {useEffect,useRef,type ReactNode} from 'react';

type CloudPhase = 'closing' | 'covered' | 'opening';

export function CloudCurtain({phase,onMotionEnd,recovery}:{phase:CloudPhase;onMotionEnd:()=>void;recovery?:ReactNode}){
 const finishRef=useRef(onMotionEnd),finished=useRef(false);
 finishRef.current=onMotionEnd;
 const finish=()=>{if(!finished.current){finished.current=true;finishRef.current();}};
 useEffect(()=>{
  finished.current=false;
  if(phase==='covered')return;
  // Some mobile browsers suspend or omit animationend when the viewport changes.
  const timeout=window.setTimeout(finish,phase==='closing'?850:1050);
  return()=>window.clearTimeout(timeout);
 },[phase]);
 return <div className={`cloud-transition cloud-transition-${phase}`} aria-busy={phase!=='opening'}>
  {(['left','right'] as const).map(side=>
   <div key={side} className={`cloud-sprite-bank cloud-sprite-bank-${side}`} aria-hidden="true"
    onAnimationEnd={side==='left'?event=>{if(event.target===event.currentTarget&&phase!=='covered')finish();}:undefined}>
    <svg className="cloud-bank-backing" viewBox="0 0 1000 1000" preserveAspectRatio="none">
     <path d="M0 0H1000V35C910 65 930 100 1000 125V150C905 182 935 224 1000 250V275C910 312 940 350 1000 375V400C910 435 935 480 1000 500V525C910 560 940 600 1000 625V650C905 685 940 730 1000 750V775C910 810 935 850 1000 875V900C910 935 945 970 1000 985V1000H0Z"/>
    </svg>
    {Array.from({length:6},(_,i)=><i key={i} className={`cloud-puff cloud-puff-${i+1}`}/>)}
   </div>
  )}
  {phase==='covered'&&(recovery??<div className="cloud-loading-text" role="status" aria-live="polite">Preparing your world…</div>)}
 </div>;
}
