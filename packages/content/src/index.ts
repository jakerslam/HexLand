import type {ResourceId} from '@hexlands/world';
import foundational from '../rulesets/foundational-v0.2.json';

export const RESOURCE_IDS:ResourceId[]=['wood','brick','ore','wheat','wool','water'];
export const RESOURCE_INFO:Record<ResourceId,{label:string;icon:string;color:string}>={wood:{label:'Wood',icon:'♣',color:'#527949'},brick:{label:'Brick',icon:'◆',color:'#ad6848'},ore:{label:'Ore',icon:'⬟',color:'#77818c'},wheat:{label:'Wheat',icon:'✳',color:'#c99e3f'},wool:{label:'Wool',icon:'●',color:'#8daa61'},water:{label:'Water',icon:'≈',color:'#5497b6'}};
export const TERRAIN_INFO={forest:{label:'Forest',color:'#699653'},farmland:{label:'Farmland',color:'#d9b45d'},mountain:{label:'Mountain',color:'#939ba4'},clay:{label:'Clay hills',color:'#bd805c'},pasture:{label:'Pasture',color:'#a6bc72'},lake:{label:'Lake',color:'#69a9c6'}} as const;
// The JSON ruleset is the sole source for configurable construction/economy rules.
export const RULESET=foundational;

export function validateRuleset(value:unknown):asserts value is typeof foundational {
 const rules=value as typeof foundational;
 if(!rules||typeof rules!=='object'||!rules.id||!rules.version)throw new Error('Ruleset must include an id and version.');
 if(!Number.isInteger(rules.world.defaultRadius)||rules.world.defaultRadius<1)throw new Error('Ruleset world radius must be a positive integer.');
 for(const key of ['allowCenterSettlements','allowVertexSettlements','allowInteriorRoads','allowPerimeterRoads'] as const)if(typeof rules.world[key]!=='boolean')throw new Error(`Ruleset world.${key} must be boolean.`);
 if(!Number.isInteger(rules.world.minimumSettlementGraphDistance)||rules.world.minimumSettlementGraphDistance<1)throw new Error('Settlement graph distance must be a positive integer.');
 const terrainCounts=Object.values(rules.generation.terrainCounts),weights=Object.values(rules.generation.productivityWeights);
 if(!terrainCounts.length||terrainCounts.some(count=>!Number.isFinite(count)||count<0)||terrainCounts.every(count=>count===0))throw new Error('Ruleset must contain positive terrain-generation counts.');
 if(!weights.length||weights.some(weight=>!Number.isFinite(weight)||weight<0)||weights.every(weight=>weight===0))throw new Error('Ruleset must contain positive productivity weights.');
 for(const ratio of [rules.economy.productionCreditThreshold,rules.economy.bankTradeRatio,rules.victory.requiredPoints,rules.victory.maximumRounds])if(!Number.isFinite(ratio)||ratio<=0)throw new Error('Ruleset economy and victory values must be positive.');
 const costGroups=[rules.construction.road,rules.construction.settlement,rules.construction.city];
 for(const costs of costGroups)for(const [resource,count] of Object.entries(costs))if(!isResource(resource)||!Number.isInteger(count)||count<0)throw new Error('Construction costs must use known resources and nonnegative integer amounts.');
}
validateRuleset(RULESET);
function isResource(value:string):value is ResourceId{return(RESOURCE_IDS as string[]).includes(value);}
