import lengths from './matchLengths.generated.json';

const measurements:Record<string,Record<string,{rounds:number;games:number}>>=lengths;

/** Planning estimate using a full-table pace assumption. The rounds come
 * from seeded AI simulations; human playing time has not been measured. */
export function matchLength(mode:string,scenario?:string){
 const key=mode==='seafarers'&&scenario==='integrated'?'default':scenario??'default';
 const measurement=measurements[mode]?.[key];
 if(!measurement)return undefined;
 const {rounds,games}=measurement;
 const low=Math.max(5,Math.floor(rounds*3/5)*5);
 const high=Math.max(low+5,Math.ceil(rounds*5/5)*5);
 return {rounds,games,minutes:[low,high] as const,
  label:'~'+low+'–'+high+' min',
  explanation:'Based on '+games+' AI games, averaging '+rounds.toFixed(1)+' full-table rounds. Assumes 3–5 minutes per round for human play.'};
}
