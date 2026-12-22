/** Declarative dice sets used by the shared gameplay HUD. Add or remove entries here. */
export type EventDieFace='barbarian'|'trade'|'politics'|'science';
export type NumberDieConfiguration={id:string;kind:'number';rollIndex:number};
export type EventDieConfiguration={id:string;kind:'event';eventSet:'cities-knights'};
export type DieConfiguration=NumberDieConfiguration|EventDieConfiguration;

export const DICE_CONFIGURATIONS:Record<'standard'|'citiesKnights',readonly DieConfiguration[]>={
 standard:[
  {id:'production-die-1',kind:'number',rollIndex:0},
  {id:'production-die-2',kind:'number',rollIndex:1},
 ],
 citiesKnights:[
  {id:'production-die-1',kind:'number',rollIndex:0},
  {id:'production-die-2',kind:'number',rollIndex:1},
  {id:'event-die',kind:'event',eventSet:'cities-knights'},
 ],
};

export function diceConfigurationFor(citiesKnights:boolean):readonly DieConfiguration[]{
 return citiesKnights?DICE_CONFIGURATIONS.citiesKnights:DICE_CONFIGURATIONS.standard;
}
