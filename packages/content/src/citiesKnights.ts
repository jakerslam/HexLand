/** Cities & Knights rules data. Commodity cards are distinct from Seafarers cloth tokens. */
export const COMMODITY_IDS = ['paper','cloth','coin'] as const;
export type CommodityId = typeof COMMODITY_IDS[number];
export const DEVELOPMENT_TRACKS = ['trade','politics','science'] as const;
export type DevelopmentTrack = typeof DEVELOPMENT_TRACKS[number];
export const TRACK_COMMODITY:Record<DevelopmentTrack,CommodityId> = {trade:'cloth',politics:'coin',science:'paper'};
export const COMMODITY_TERRAIN = {forest:'paper',pasture:'cloth',mountain:'coin'} as const;
export const CITIES_KNIGHTS = {
 id:'hexland-cities-knights',version:'1.0.0',commodityBank:12,requiredPoints:13,
 improvementCosts:[1,2,3,4,5],abilityLevel:3,barbarianTrackLength:7,
} as const;
export const TRACK_INFO:Record<DevelopmentTrack,{label:string;ability:string}> = {
 trade:{label:'Trade',ability:'Exchange two identical commodities for one other good.'},
 politics:{label:'Politics',ability:'Promote strong knights to mighty knights.'},
 science:{label:'Science',ability:'Receive one resource after production yields nothing, except on a 7.'},
};

/** Card counts from the 2025 Cities & Knights rulebook. */
export const PROGRESS_DECKS = {
 science:{alchemy:2,crane:2,engineering:1,inventor:2,irrigation:2,medicine:2,mining:2,roadBuilding:2,smithing:2,printing:1},
 trade:{commercialHarbor:2,guildDues:2,merchant:6,merchantFleet:2,resourceMonopoly:4,tradeMonopoly:2},
 politics:{diplomacy:2,encouragement:2,espionage:3,intrigue:2,sabotage:2,taxation:2,treason:2,constitution:1,wedding:2},
} as const;
export type ProgressCardId = {[T in DevelopmentTrack]:keyof typeof PROGRESS_DECKS[T]}[DevelopmentTrack];
export const PROGRESS_VICTORY:readonly ProgressCardId[]=['printing','constitution'];
