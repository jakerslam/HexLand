import type {GameState} from '@hexlands/engine';

export type Guidance={id:string;text:string;required:boolean};
/** One contextual instruction at a time, using the authoritative turn step. */
export function contextualGuidance(game:GameState,mode:string):Guidance|null{
 if(game.phase==='finished')return null;
 if(game.phase==='setup'){
  if(game.pendingSetupSettlementNodeId)return {id:'setup-route',required:true,text:game.expansion?'Place a road or ship touching your new settlement.':'Place a road touching your new settlement.'};
  return {id:'setup-settlement',required:true,text:'Choose an empty intersection for your settlement. Leave one intersection between buildings.'};
 }
 if(game.turnStep==='awaitRoll')return {id:'roll',required:true,text:'Roll the dice to produce resources for everyone.'};
 if(game.turnStep==='moveRobber')return {id:'robber',required:true,text:game.expansion?'Move the robber or pirate to a legal hex, then choose an eligible opponent.':'Move the robber to a different land hex, then choose an eligible opponent to steal from.'};
 if(game.turnStep==='chooseGold')return {id:'gold',required:true,text:'Choose an available resource from the supply.'};
 if(game.turnStep==='chooseFleetResource'||game.turnStep==='chooseFleetVictim')return {id:'fleet',required:true,text:'Resolve the pirate fleet choice to continue.'};
 if(game.turnStep==='discard')return {id:'discard',required:true,text:'Choose the cards you must discard before continuing.'};
 if(mode==='road')return {id:'place-road',required:false,text:'Choose a highlighted edge connected to your network to place a road.'};
 if(mode==='ship'||mode==='moveShip')return {id:'place-ship',required:false,text:'Choose a legal sea edge connected to your shipping route or building.'};
 if(mode==='settlement')return {id:'place-settlement',required:false,text:'Choose an open intersection connected to your route and spaced away from other buildings.'};
 if(mode==='upgrade')return {id:'upgrade',required:false,text:'Choose one of your settlements to upgrade it to a city.'};
 if(game.citiesKnights)return {id:'cities-actions',required:false,text:'Use the Cities & Knights panel for improvements, progress cards and knights. The manual explains each option.'};
 if(game.expansion)return {id:'sea-actions',required:false,text:'Build ships from your coast to explore islands. Select a port you control to trade at its rate.'};
 return {id:'classic-actions',required:false,text:'Use Build to spend resources or Trade to exchange them. Select Next when you are done.'};
}

/** Guidance uses public phase and scenario information only. */
export function expeditionGuidance(game:import('@hexlands/engine').ExpeditionState):Guidance|null {
 if(game.phase==='tradeBuild')return {id:'expedition-trade-build',required:false,text:'Trade or build at your harbors, then begin movement. Load cargo before sailing.'};
 if(game.phase==='movement'){
  const mission=game.scenario==='landHo'?'Carry settlers to new land.':
   game.scenario==='pirateLairs'?'Send crews to revealed pirate lairs.':
   game.scenario==='fish'?'Catch fish and deliver them to a Council dock.':
   game.scenario==='spices'?'Trade with spice villages and deliver the sacks.':'Choose between settlement, pirate, fishing and spice missions.';
  return {id:'expedition-movement-'+game.scenario,required:false,text:'Select a ship on the map to inspect its cargo, or open Voyage controls. '+mission};
 }
 return null;
}
