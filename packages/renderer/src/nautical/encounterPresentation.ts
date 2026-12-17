/** Presentation timing for rules that resolve an encounter immediately. */
export type EncounterPhase='resolution'|'withdrawal'|'aftermath'|'complete';
export interface EncounterPresentation {
 id:string;
 participantIds:readonly string[];
 locationId:string;
 startedAt:number;
 seed:number;
}
export const ENCOUNTER_TIMING={resolution:650,withdrawal:1950,aftermath:5400} as const;

export function sampleEncounter(presentation:EncounterPresentation,now:number,skip=false){
 const elapsed=skip?ENCOUNTER_TIMING.resolution+ENCOUNTER_TIMING.withdrawal+ENCOUNTER_TIMING.aftermath:Math.max(0,now-presentation.startedAt);
 const withdrawalStart=ENCOUNTER_TIMING.resolution;
 const aftermathStart=withdrawalStart+ENCOUNTER_TIMING.withdrawal;
 const end=aftermathStart+ENCOUNTER_TIMING.aftermath;
 const phase:EncounterPhase=elapsed<withdrawalStart?'resolution':elapsed<aftermathStart?'withdrawal':elapsed<end?'aftermath':'complete';
 return {elapsed,phase,sinkingProgress:Math.max(0,Math.min(1,(elapsed-withdrawalStart)/ENCOUNTER_TIMING.withdrawal)),aftermathProgress:Math.max(0,Math.min(1,(elapsed-aftermathStart)/ENCOUNTER_TIMING.aftermath))};
}

/** Retains separate clocks when several outcomes arrive in one render frame. */
export function createEncounterPresentations(){
 const active=new Map<string,EncounterPresentation>();
 return {
  begin(presentation:EncounterPresentation){active.set(presentation.id,presentation);return presentation;},
  sample(id:string,now:number,skip=false){const item=active.get(id);return item?sampleEncounter(item,now,skip):undefined;},
  prune(now:number,skip=false){for(const [id,item] of active)if(sampleEncounter(item,now,skip).phase==='complete')active.delete(id);},
  clear(){active.clear();}
 };
}
