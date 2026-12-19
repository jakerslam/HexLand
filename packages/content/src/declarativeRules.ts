import classic from '../rulesets/catan-classic-v1.json';

/** Capabilities are implemented by the engine. Definitions can only select supported parameters. */
export const CLASSIC_CAPABILITIES=['production','construction','trade','robber','developmentCards','awards'] as const;
export type ClassicCapability=typeof CLASSIC_CAPABILITIES[number];
export interface ClassicRuleDefinition {
 schemaVersion:1;
 id:string;
 version:string;
 base:'catan-classic';
 capabilities:ClassicCapability[];
 victory:{requiredPoints:number};
}
export const EXTENDED_CLASSIC:ClassicRuleDefinition={
 schemaVersion:1,id:'hexland-classic-extended',version:'1.0.0',base:'catan-classic',
 capabilities:[...CLASSIC_CAPABILITIES],victory:{requiredPoints:12}
};
/** Reject unknown fields and unsupported mechanics before a definition reaches the engine. */
export function validateClassicDefinition(value:unknown):asserts value is ClassicRuleDefinition{
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Invalid rule definition.');
 const v=value as Record<string,unknown>;
 if(Object.keys(v).some(k=>!['schemaVersion','id','version','base','capabilities','victory'].includes(k))||
  v.schemaVersion!==1||v.base!==classic.id||typeof v.id!=='string'||!/^hexland-[a-z0-9-]+$/.test(v.id)||
  typeof v.version!=='string'||!/^\d+\.\d+\.\d+$/.test(v.version))throw new Error('Unsupported rule definition.');
 if(!Array.isArray(v.capabilities)||v.capabilities.length!==CLASSIC_CAPABILITIES.length||
  new Set(v.capabilities).size!==CLASSIC_CAPABILITIES.length||!CLASSIC_CAPABILITIES.every(c=>(v.capabilities as unknown[]).includes(c)))
  throw new Error('Classic variants require all implemented classic capabilities.');
 if(!v.victory||typeof v.victory!=='object'||Array.isArray(v.victory))throw new Error('Invalid victory definition.');
 const victory=v.victory as Record<string,unknown>;
 if(Object.keys(victory).some(k=>k!=='requiredPoints')||!Number.isInteger(victory.requiredPoints)||
  (victory.requiredPoints as number)<6||(victory.requiredPoints as number)>30)throw new Error('Victory points must be an integer from 6 to 30.');
}
