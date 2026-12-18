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

/** Short original explanations for the HexLand card interface. */
export const PROGRESS_INFO:Record<ProgressCardId,string>={
 alchemy:'Choose both numbered dice before your roll. The event die still rolls.',
 crane:'Reduce one city improvement cost by one commodity.',
 engineering:'Place a city wall without paying brick.',
 inventor:'Exchange two eligible number tokens on the island.',
 irrigation:'Collect two wheat for each field beside one of your buildings.',
 medicine:'Upgrade a settlement for two ore and one wheat.',
 mining:'Collect two ore for each mountain beside one of your buildings.',
 roadBuilding:'Place up to two connected roads for free.',
 smithing:'Promote up to two eligible knights without paying.',
 printing:'Immediately gain one victory point.',
 commercialHarbor:'Offer a resource to an opponent in exchange for a commodity they choose.',
 guildDues:'Take up to two goods from a player with more victory points.',
 merchant:'Place the merchant beside a building. Its owner gains a point and a 2:1 resource exchange.',
 merchantFleet:'Choose one good to exchange at 2:1 for the rest of this turn.',
 resourceMonopoly:'Collect up to two cards of one resource from each opponent.',
 tradeMonopoly:'Collect one card of a chosen commodity from each opponent.',
 diplomacy:'Remove an open road. You may replace your own road for free.',
 encouragement:'Activate your inactive knights for free.',
 espionage:'Play this card to inspect one opponent’s progress cards and take one.',
 intrigue:'Displace an opposing knight connected to your road.',
 sabotage:'Opponents with at least your score return half their goods.',
 taxation:'Move the robber and collect one random good from each eligible opponent.',
 treason:'Have an opponent remove a knight, then place an eligible knight of your own.',
 constitution:'Immediately gain one victory point.',
 wedding:'Each higher-scoring opponent gives you up to two goods of their choice.',
};

/** Names printed on the improvement cards in the 2025 Cities & Knights rulebook. */
export const CITY_IMPROVEMENT_NAMES:Record<DevelopmentTrack,readonly string[]> = {
 trade:['Market','Trading House','Merchant Guild','Bank','Commercial Center'],
 politics:['Town Hall','Church','Fortress','Cathedral','Council of Catan'],
 science:['Abbey','Library','Aqueduct','Theater','University'],
};
/** Names printed on the 2025 English improvement boards. */
export const CITY_IMPROVEMENT_RULEBOOK_NAMES:Record<DevelopmentTrack,readonly string[]> = {
 trade:['Market','Trading House','Merchant Guild','Bank','Great Exchange'],
 politics:['Town Hall','Embassy','Fortress','Courthouse','High Assembly'],
 science:['School','Library','Aqueduct','Theater','University'],
};
export const CITY_ARCHITECTURE_IDS = [
 'city-walls','wall-straight','wall-short','wall-long','wall-gate','wall-corner','wall-inner-corner',
 'wall-angled','wall-curved','wall-endcap','wall-stairs','wall-tower','wall-foundation','wall-walkway','wall-parapet','wall-battlements',
 'metropolis-trade','metropolis-politics','metropolis-science',
 ...DEVELOPMENT_TRACKS.flatMap(track=>Array.from({length:5},(_,i)=>`${track}-${i+1}`)),
 'merchant-traveler','merchant-packhorse','barbarian-warrior','barbarian-guard','barbarian-veteran','barbarian-leader','barbarian-crew','merchant-camp','handcart','merchant-cart','covered-wagon','cargo-wagon','carriage',
 'barbarian-flagship','barbarian-longship','barbarian-escort','writing-desk','counting-table',
 'research-table','tailoring-table','bookshelf','loom','merchant-scales','telescope',
 'rider-tier-1','rider-tier-2','rider-tier-3','horse-batched',
 'manuscripts','parchment-rolls','printing-press','coin-press','paper-rack','textile-rack',
 'spinning-wheel','dye-vats','coin-chest','lockbox','council-table','throne','globe',
 'fountain','ceremonial-banner','botanical-planter',
] as const;
export const cityImprovementArt = (track:DevelopmentTrack,level:number) =>
 `/assets/cities-knights/thumbnails/${track}-${Math.max(1,Math.min(5,level))}.png`;
