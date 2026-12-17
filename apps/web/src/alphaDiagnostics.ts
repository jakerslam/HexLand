import type {GameState} from '@hexlands/engine';
import {BUILD_CHANNEL,BUILD_ID} from './buildInfo';

export type FeedbackCategory='bug'|'gameplay'|'visual'|'performance'|'usability';
export type BrowserIssue={kind:'error'|'rejection';message:string;at:string};
const issues:BrowserIssue[]=[];
function record(kind:BrowserIssue['kind'],value:unknown){
 const message=(value instanceof Error?value.message:typeof value==='string'?value:'Unspecified browser error').slice(0,400);
 issues.push({kind,message,at:new Date().toISOString()});
 if(issues.length>30)issues.shift();
}
/** Record only errors occurring in this session. No network requests are made. */
export function installIssueRecorder(){
 const onError=(event:ErrorEvent)=>record('error',event.message);
 const onRejection=(event:PromiseRejectionEvent)=>record('rejection',event.reason);
 window.addEventListener('error',onError);window.addEventListener('unhandledrejection',onRejection);
 return ()=>{window.removeEventListener('error',onError);window.removeEventListener('unhandledrejection',onRejection);};
}
export function createFeedbackReport(input:{
 category:FeedbackCategory;description:string;game:GameState|null;graphics:Record<string,unknown>;
 includeDiagnostics:boolean;includeSave:boolean;timings:Record<string,number>;screenshot?:string;
}){
 const {game}=input;
 return {
  format:'hexland-feedback-v1',createdAt:new Date().toISOString(),
  category:input.category,description:input.description.trim(),
  ...(input.includeDiagnostics?{diagnostics:{
   buildId:BUILD_ID,channel:BUILD_CHANNEL,mode:game?.rulesetId??null,seed:game?.seed??null,
   rulesetVersion:game?.rulesetVersion??null,expansion:game?.expansion?.modules??null,
   scenario:game?.expansion?.preset??null,round:game?.round??null,turn:game?.turnCount??null,
   phase:game?.phase??null,step:game?.turnStep??null,graphics:input.graphics,
   timings:input.timings,browser:navigator.userAgent.slice(0,250),viewport:{width:window.innerWidth,height:window.innerHeight,pixelRatio:window.devicePixelRatio},
   errors:[...issues]
  }}:{}),
  ...(input.includeSave&&game?{save:game}:{}),
  ...(input.screenshot?{screenshot:input.screenshot}:{})
 };
}
export function downloadFeedback(report:ReturnType<typeof createFeedbackReport>){
 const url=URL.createObjectURL(new Blob([JSON.stringify(report)],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download='hexland-feedback.json';link.click();
 window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
