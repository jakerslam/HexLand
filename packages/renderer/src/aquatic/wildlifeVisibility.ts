/** Briefly crossing the screen edge does not restart a sighting. */
export const WILDLIFE_REFIT_DELAY=.85;

export function timeWithoutWildlife(previous:number,visible:boolean,delta:number){
 return visible?0:previous+Math.max(0,delta);
}
