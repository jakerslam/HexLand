import {useState} from 'react';
import {useDialogAccessibility} from './useDialogAccessibility';
import type {GameState,ExpeditionState} from '@hexlands/engine';
import {createFeedbackReport,downloadFeedback,type FeedbackCategory} from './alphaDiagnostics';

export function FeedbackDialog({game,expedition,graphics,timings,capture,onClose}:{game:GameState|null;expedition?:ExpeditionState;graphics:Record<string,unknown>;timings:Record<string,number>;capture?:()=>string;onClose:()=>void}){
 const dialogRef=useDialogAccessibility(true,onClose);
 const [category,setCategory]=useState<FeedbackCategory>('bug'),[description,setDescription]=useState('');
 const [diagnostics,setDiagnostics]=useState(true),[save,setSave]=useState(false),[image,setImage]=useState(false),[error,setError]=useState('');
 const submit=()=>{
  try{
   const screenshot=image?capture?.():undefined;
   if(image&&!screenshot){setError('The board screenshot is unavailable. Uncheck it and try again.');return;}
   downloadFeedback(createFeedbackReport({category,description,game,expedition,graphics,timings,includeDiagnostics:diagnostics,includeSave:save,screenshot}));
   onClose();
  }catch{setError('The report could not be exported. Please try again.');}
 };
 return <div className="overlay" onClick={onClose}><section ref={dialogRef} tabIndex={-1} className="feedback-dialog" role="dialog" aria-modal="true" aria-labelledby="feedback-title" onClick={event=>event.stopPropagation()}>
  <header className="popup-topbar"><h2 id="feedback-title">Alpha feedback</h2><button onClick={onClose} aria-label="Close feedback">×</button></header>
  <div className="dialog-scroll-body feedback-body">
   <p>Export a report to share with the developer. Nothing is uploaded automatically.</p>
   <label>Category<select value={category} onChange={event=>setCategory(event.target.value as FeedbackCategory)}>
    <option value="bug">Bug report</option><option value="gameplay">Gameplay</option><option value="visual">Visuals</option><option value="performance">Performance</option><option value="usability">Usability</option>
   </select></label>
   <label>What happened?<textarea maxLength={4000} value={description} onChange={event=>setDescription(event.target.value)} placeholder="Steps to reproduce and what you expected"/></label>
   <label><input type="checkbox" checked={diagnostics} onChange={event=>setDiagnostics(event.target.checked)}/> Include build, settings, seed and recent browser errors</label>
   {(game||expedition)&&<><label><input type="checkbox" checked={save} onChange={event=>setSave(event.target.checked)}/> Include full save (contains all players’ hidden cards)</label>
   {capture&&<label><input type="checkbox" checked={image} onChange={event=>setImage(event.target.checked)}/> Include board screenshot</label>}</>}
   {error&&<p role="alert">{error}</p>}
  </div>
  <footer className="dialog-footer"><button onClick={onClose}>Cancel</button><button className="primary" disabled={!description.trim()} onClick={submit}>Export report</button></footer>
 </section></div>;
}
