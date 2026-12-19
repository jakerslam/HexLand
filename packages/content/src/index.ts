import type {ResourceId} from '@hexlands/world';
import classic from '../rulesets/catan-classic-v1.json';
export * from './seafarers';

export const RESOURCE_IDS:(Exclude<ResourceId,'water'>)[]=['wood','brick','ore','wheat','wool'];
export const RESOURCE_INFO:Record<ResourceId,{label:string;icon:string;color:string}>={wood:{label:'Wood',icon:'♣',color:'#527949'},brick:{label:'Brick',icon:'◆',color:'#ad6848'},ore:{label:'Ore',icon:'⬟',color:'#77818c'},wheat:{label:'Wheat',icon:'✳',color:'#c99e3f'},wool:{label:'Wool',icon:'●',color:'#8daa61'},water:{label:'Water',icon:'≈',color:'#5497b6'}};
export const TERRAIN_INFO={forest:{label:'Forest',color:'#699653'},farmland:{label:'Farmland',color:'#d9b45d'},mountain:{label:'Mountain',color:'#939ba4'},clay:{label:'Clay hills',color:'#bd805c'},pasture:{label:'Pasture',color:'#a6bc72'},lake:{label:'Lake',color:'#69a9c6'},desert:{label:'Desert',color:'#d2ad70'}} as const;
// The JSON ruleset is the sole source for configurable construction/economy rules.
export const RULESET=classic;

export function validateRuleset(value:unknown):asserts value is typeof classic {
 const rules=value as typeof classic;
 if(!rules||typeof rules!=='object'||!rules.id||!rules.version)throw new Error('Ruleset must include an id and version.');
 if(!Number.isInteger(rules.world.defaultRadius)||rules.world.defaultRadius<1)throw new Error('Ruleset world radius must be a positive integer.');
 for(const key of ['allowCenterSettlements','allowVertexSettlements','allowInteriorRoads','allowPerimeterRoads'] as const)if(typeof rules.world[key]!=='boolean')throw new Error(`Ruleset world.${key} must be boolean.`);
 if(!Number.isInteger(rules.world.minimumSettlementGraphDistance)||rules.world.minimumSettlementGraphDistance<1)throw new Error('Settlement graph distance must be a positive integer.');
 const terrainCounts=Object.values(rules.generation.terrainCounts),weights=Object.values(rules.generation.productivityWeights);
 if(!terrainCounts.length||terrainCounts.some(count=>!Number.isFinite(count)||count<0)||terrainCounts.every(count=>count===0))throw new Error('Ruleset must contain positive terrain-generation counts.');
 if(terrainCounts.reduce((sum,count)=>sum+count,0)!==1+3*rules.world.defaultRadius*(rules.world.defaultRadius+1))throw new Error('Terrain counts must match the generated hex count.');
 if(!weights.length||weights.some(weight=>!Number.isFinite(weight)||weight<0)||weights.every(weight=>weight===0))throw new Error('Ruleset must contain positive productivity weights.');
 for(const ratio of [rules.economy.bankTradeRatio,rules.economy.resourceCardsPerType,rules.economy.robberDiscardThreshold,rules.economy.diceSides,rules.victory.requiredPoints,rules.victory.longestRoadLength,rules.victory.largestArmySize])if(!Number.isFinite(ratio)||ratio<=0)throw new Error('Ruleset economy and victory values must be positive.');
 if(rules.generation.productivityTokens?.length&&rules.generation.productivityTokens.some(token=>!Number.isInteger(token)||token<2||token>12||token===7))throw new Error('Catan number tokens must be valid integer rolls from 2 to 12, excluding 7.');
 if(rules.generation.productivityTokens&&rules.generation.productivityTokens.length!==terrainCounts.reduce((sum,count)=>sum+count,0)-(rules.generation.terrainCounts.desert??0))throw new Error('Productivity token count must match the number of resource-producing hexes.');
 for(const key of ['rollBeforeBuilding','knightMayBePlayedBeforeRoll','developmentCardMayBePlayedSameTurn','oneActionDevelopmentCardPerTurn','grantResourcesAtSecondSettlement','robberBlocksProduction','discardHalfWhenSevenRolled','settlementsRequireOwnedRoad','opponentSettlementBlocksRoad','bankShortageCancelsResourceType','victoryCardsAreHidden'] as const)if(typeof rules.mechanics[key]!=='boolean')throw new Error(`Ruleset mechanics.${key} must be boolean.`);
 if(!Number.isInteger(rules.mechanics.setupSettlementsPerPlayer)||rules.mechanics.setupSettlementsPerPlayer<1)throw new Error('Setup settlement count must be a positive integer.');
 const costGroups=[rules.construction.road,rules.construction.settlement,rules.construction.city,rules.construction.developmentCard];
 for(const costs of costGroups)for(const [resource,count] of Object.entries(costs))if(!isResource(resource)||!Number.isInteger(count)||count<0)throw new Error('Construction costs must use known resources and nonnegative integer amounts.');
}
validateRuleset(RULESET);
function isResource(value:string):value is ResourceId{return(RESOURCE_IDS as string[]).includes(value);}

export * from './citiesKnights';

export * from './characters';

export * from './declarativeRules';
