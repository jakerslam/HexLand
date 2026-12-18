export type Mission='pirateLairs'|'fish'|'spices';
export type SpiceAdvantage='swiftVoyage'|'pirateBonus4'|'pirateBonus5'|'fastGold';
export type ExplorationSite =
 | {kind:'lair';number:number;crews:string[];capturedTurn?:number;resolved?:boolean}
 | {kind:'fish';number:number;haul:boolean}
 | {kind:'spice';advantage:SpiceAdvantage;remaining:number;friendId?:string};
export interface MissionMarker {steps:number;arrival:number}
export interface MissionTrack {markers:Record<string,MissionMarker>;sequence:number}
/** Markers sharing a space are ordered by arrival. The bottom marker holds
 * the special victory card. The starting space never awards that card. */
export function createMissionTrack(players:string[]):MissionTrack{
 return {markers:Object.fromEntries(players.map(p=>[p,{steps:0,arrival:0}])),sequence:0};
}
export function advanceMission(track:MissionTrack,playerId:string,steps=1):MissionTrack{
 if(!track.markers[playerId]||!Number.isInteger(steps)||steps<1)throw Error('Invalid mission progress.');
 const next=structuredClone(track);
 for(let i=0;i<steps;i++)next.markers[playerId]={steps:next.markers[playerId]!.steps+1,arrival:++next.sequence};
 return next;
}
export function missionLeader(track:MissionTrack):string|undefined{
 return Object.entries(track.markers).filter(([,m])=>m.steps>0)
  .sort((a,b)=>b[1].steps-a[1].steps||a[1].arrival-b[1].arrival)[0]?.[0];
}
/** Printed mission-track VP values, beginning with the starting space. */
export function missionPoints(track:MissionTrack,playerId:string):number{
 const steps=track.markers[playerId]?.steps??0;
 return [0,1,1,2,2,2,3,3][Math.min(steps,7)]!+(missionLeader(track)===playerId?1:0);
}
export function spiceAdvantages(sites:Record<string,ExplorationSite>,playerId:string){
 const result:Record<SpiceAdvantage,number>={swiftVoyage:0,pirateBonus4:0,pirateBonus5:0,fastGold:0};
 for(const site of Object.values(sites))if(site.kind==='spice'&&site.friendId===playerId)result[site.advantage]++;
 return result;
}
export function placeFishHaul(sites:Record<string,ExplorationSite>,roll:number,pirateTileId?:string):Record<string,ExplorationSite>{
 if(!Number.isInteger(roll)||roll<1||roll>6)throw Error('Invalid die roll.');
 const next=structuredClone(sites);
 const site=Object.entries(next).find(([id,s])=>s.kind==='fish'&&s.number===roll&&id!==pirateTileId&&!s.haul);
 if(site&&site[1].kind==='fish')site[1].haul=true;
 return next;
}
/** Resolve a completed lair using supplied dice. Only tied players reroll.
 * The caller supplies the deterministic random source. */
export function lairHero(crews:string[],roll:()=>number):string{
 if(crews.length!==3)throw Error('A captured lair requires three crews.');
 const counts=new Map<string,number>();for(const id of crews)counts.set(id,(counts.get(id)??0)+1);
 let candidates=[...counts.keys()];
 if(candidates.length===1)return candidates[0]!;
 for(let attempt=0;attempt<1024;attempt++){
  const scores=candidates.map(id=>{const die=roll();if(!Number.isInteger(die)||die<1||die>6)throw Error('Invalid die roll.');
   return {id,total:die+counts.get(id)!,count:counts.get(id)!};});
  scores.sort((a,b)=>b.total-a.total||b.count-a.count);
  candidates=scores.filter(s=>s.total===scores[0]!.total&&s.count===scores[0]!.count).map(s=>s.id);
  if(candidates.length===1)return candidates[0]!;
 }
 throw Error('Unable to resolve the tied dice.');
}
