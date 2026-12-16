export const WOODLAND_SETTINGS_DEFAULTS={
 oakWeight:1,pineWeight:1,birchWeight:1,youngWeight:1,establishedWeight:1,matureWeight:1,
 heightVariation:1,widthVariation:1,rotationVariation:1,colorVariation:1,
 clusterStrength:1,clusterScale:1,clearingFrequency:1,clearingSize:1,boundaryWidth:.46,
 minimumSeparation:1,canopyOverlap:.48,groundVariation:1,soilCoverage:1,grassCoverage:1,mossCoverage:1,leafLitter:1,fernDensity:1,bushDensity:1,mushroomDensity:1,logFrequency:1,rockDensity:1,flowerDensity:1,grassDensity:1,contactShadow:1,barkTexture:1,foliageTexture:1,canopyShading:1,normalIntensity:.35,foliageRoughness:.94,windStrength:1,windDirection:28,
 roadClearance:.075,villageClearance:1,cityClearance:1
} as const;
export type WoodlandSettings={-readonly [K in keyof typeof WOODLAND_SETTINGS_DEFAULTS]:number};
export type WoodlandSettingKey=keyof WoodlandSettings;
export const WOODLAND_SETTING_LIMITS:Record<WoodlandSettingKey,readonly [number,number]>={
 oakWeight:[0,2],pineWeight:[0,2],birchWeight:[0,2],youngWeight:[0,2],establishedWeight:[0,2],matureWeight:[0,2],
 heightVariation:[0,2],widthVariation:[0,2],rotationVariation:[0,1],colorVariation:[0,2],
 clusterStrength:[0,2],clusterScale:[.25,3],clearingFrequency:[0,2],clearingSize:[.4,2],boundaryWidth:[.1,1],
 minimumSeparation:[.5,2],canopyOverlap:[0,.8],groundVariation:[0,2],soilCoverage:[0,2],grassCoverage:[0,2],mossCoverage:[0,2],leafLitter:[0,2],fernDensity:[0,2],bushDensity:[0,2],mushroomDensity:[0,2],logFrequency:[0,2],rockDensity:[0,2],flowerDensity:[0,2],grassDensity:[0,2],contactShadow:[0,2],barkTexture:[0,1],foliageTexture:[0,1],canopyShading:[0,1],normalIntensity:[0,1],foliageRoughness:[.5,1],windStrength:[0,2],windDirection:[0,360],
 roadClearance:[.03,.25],villageClearance:[.75,2],cityClearance:[.75,2]
};
/** Accept saved presets from older versions and clamp imported values. */
export function normalizeWoodlandSettings(input:unknown):WoodlandSettings{
 const values={...WOODLAND_SETTINGS_DEFAULTS} as WoodlandSettings;
 if(!input||typeof input!=='object')return values;
 for(const key of Object.keys(values) as WoodlandSettingKey[]){
  const value=(input as Record<string,unknown>)[key], [min,max]=WOODLAND_SETTING_LIMITS[key];
  if(typeof value==='number'&&Number.isFinite(value))values[key]=Math.max(min,Math.min(max,value));
 }
 return values;
}
