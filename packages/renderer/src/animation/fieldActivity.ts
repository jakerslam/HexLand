/** Decorative field activity follows public board state without producing resources. */
export function fieldActivityTarget(blocked:boolean,slot:number,commuting:boolean,concealed:boolean){
 if(concealed)return 0;
 if(!blocked||commuting)return 1;
 // Leave one stationary worker watching the field while production is blocked.
 return slot===0?1:0;
}

export function advanceFieldActivity(current:number,target:number,delta:number,instant:boolean){
 if(instant)return target;
 return target+(current-target)*Math.exp(-Math.max(0,delta)*5);
}
