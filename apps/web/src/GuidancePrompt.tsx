import type {Guidance} from './contextualGuidance';

export function GuidancePrompt({guidance,onDismiss}:{guidance:Guidance;onDismiss:(id:string)=>void}){
 return <div className="turn-action-prompt" role="status"><span>{guidance.text}</span>
  {!guidance.required&&<button onClick={()=>onDismiss(guidance.id)} aria-label="Dismiss guidance">×</button>}
 </div>;
}
