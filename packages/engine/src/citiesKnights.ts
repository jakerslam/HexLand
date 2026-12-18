import {COMMODITY_IDS,COMMODITY_TERRAIN,DEVELOPMENT_TRACKS,TRACK_COMMODITY,CITIES_KNIGHTS,PROGRESS_DECKS,type ProgressCardId,type CommodityId,type DevelopmentTrack} from '@hexlands/content';
import type {ResourceId,HexTile} from '@hexlands/world';

export type GoodId = Exclude<ResourceId,'water'> | CommodityId;
export type GoodsBundle = Partial<Record<GoodId,number>>;
export type CommodityInventory = Record<CommodityId,number>;
export type EventFace = 'barbarian' | DevelopmentTrack;
export interface ProgressCard {id:string;type:ProgressCardId;track:DevelopmentTrack}
export interface Knight {id:string;ownerId:string;nodeId:string;strength:1|2|3;active:boolean;activatedTurn?:number;promotedTurn?:number;createdTurn:number}
export type CitiesDecision =
 | {kind:'guildDues';playerId:string;targetPlayerId:string;amount:number}
 | {kind:'espionage';playerId:string;targetPlayerId:string}
 | {kind:'retreat';playerId:string;knight:Knight;destinations:string[]}
 | {kind:'pillage';playerId:string;nodes:string[]}
 | {kind:'reward';playerId:string;tracks:DevelopmentTrack[]}
 | {kind:'progressDiscard';playerId:string}
 | {kind:'giveGoods';playerId:string;recipientId:string;amount:number;toBank:boolean}
 | {kind:'harbor';playerId:string;recipientId:string;offered:GoodId}
 | {kind:'treason';playerId:string;recipientId:string}
 | {kind:'treasonPlace';playerId:string;strength:1|2|3;active:boolean;nodes:string[]};
export interface CitiesKnightsState {
 knights:Record<string,Knight>;
 nextKnightId:number;
 decks:Record<DevelopmentTrack,ProgressCard[]>;
 hands:Record<string,ProgressCard[]>;
 victoryCards:Record<string,number>;
 defenderPoints:Record<string,number>;
 walls:string[];
 metropolises:Partial<Record<DevelopmentTrack,{ownerId:string;nodeId:string}>>;
 decisions:CitiesDecision[];
 pendingRoll?:number;
 forcedDice?:[number,number];
 merchant?:{ownerId:string;tileId:string};
 commercialHarbor?:{playerId:string;turn:number;offeredTo:string[]};
 merchantFleet?:{playerId:string;good:GoodId;goods?:GoodId[];turn:number};
 commodityBank:CommodityInventory;
 commodities:Record<string,CommodityInventory>;
 improvements:Record<string,Record<DevelopmentTrack,number>>;
 barbarianPosition:number;
 firstInvasion:boolean;
 lastEvent?:EventFace;
 lastRedDie?:number;
}
export const GOODS_IDS:readonly GoodId[]=['wood','brick','ore','wheat','wool',...COMMODITY_IDS];
const emptyCommodities=():CommodityInventory=>({paper:0,cloth:0,coin:0});
export function createCitiesKnightsState(playerIds:string[],seed=1):CitiesKnightsState {
 let random=seed>>>0;
 const decks={} as Record<DevelopmentTrack,ProgressCard[]>;
 for(const track of DEVELOPMENT_TRACKS){
  const deck=Object.entries(PROGRESS_DECKS[track]).flatMap(([type,count])=>Array.from({length:count},(_,i)=>({id:`progress:${track}:${type}:${i}`,type:type as ProgressCardId,track})));
  for(let i=deck.length-1;i>0;i--){
   random=(random+0x6d2b79f5)>>>0;let v=random;v=Math.imul(v^(v>>>15),v|1);v^=v+Math.imul(v^(v>>>7),v|61);
   const j=Math.floor(((v^(v>>>14))>>>0)/4294967296*(i+1));[deck[i],deck[j]]=[deck[j]!,deck[i]!];
  }
  decks[track]=deck;
 }
 return {knights:{},nextKnightId:1,decks,hands:Object.fromEntries(playerIds.map(id=>[id,[]])),victoryCards:Object.fromEntries(playerIds.map(id=>[id,0])),defenderPoints:Object.fromEntries(playerIds.map(id=>[id,0])),walls:[],metropolises:{},decisions:[],commodityBank:{paper:12,cloth:12,coin:12},
  commodities:Object.fromEntries(playerIds.map(id=>[id,emptyCommodities()])),
  improvements:Object.fromEntries(playerIds.map(id=>[id,{trade:0,politics:0,science:0}])),
  barbarianPosition:0,firstInvasion:false};
}
export function isCommodity(id:string):id is CommodityId {return (COMMODITY_IDS as readonly string[]).includes(id);}
export function cityCommodity(tile:HexTile):CommodityId|undefined {
 return COMMODITY_TERRAIN[tile.terrainId as keyof typeof COMMODITY_TERRAIN];
}
/** Each city produces one ordinary card and one commodity on commodity terrain. */
export function cityProduction(tile:HexTile,level:1|2):GoodsBundle {
 const resource=tile.deposits[0]?.resourceId;
 if(!resource||resource==='water'||tile.goldField)return {};
 const commodity=level===2?cityCommodity(tile):undefined;
 return commodity?{[resource]:1,[commodity]:1}:{[resource]:level};
}
export function improvementCost(track:DevelopmentTrack,currentLevel:number):{commodity:CommodityId;amount:number}|undefined {
 if(!DEVELOPMENT_TRACKS.includes(track)||!Number.isInteger(currentLevel)||currentLevel<0||currentLevel>=5)return;
 return {commodity:TRACK_COMMODITY[track],amount:currentLevel+1};
}
export function eventFace(die:number):EventFace {
 if(!Number.isInteger(die)||die<1||die>6)throw new Error('Event die must be 1–6.');
 return die<=3?'barbarian':DEVELOPMENT_TRACKS[die-4]!;
}
export function progressEligible(level:number,redDie:number):boolean {
 return Number.isInteger(level)&&level>=1&&level<=5&&Number.isInteger(redDie)&&redDie>=1&&redDie<=6&&redDie<=level+1;
}
export function goodsBankRatio(state:CitiesKnightsState,playerId:string,good:GoodId,ordinaryRatio:number):number {
 return isCommodity(good)?Math.min(ordinaryRatio,state.improvements[playerId]?.trade>=3?2:ordinaryRatio):ordinaryRatio;
}
export function validGoodsBundle(bundle:GoodsBundle):boolean {
 return !!bundle&&Object.entries(bundle).every(([id,n])=>(GOODS_IDS as readonly string[]).includes(id)&&Number.isSafeInteger(n)&&n!>=0&&n!<=19)&&Object.values(bundle).some(n=>n!>0);
}
export {CITIES_KNIGHTS};
