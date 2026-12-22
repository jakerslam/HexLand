import type {MaterialSettingsById} from './materials/materialRegistry';
import type {WoodlandSettings} from './terrain/forest/woodlandSettings';
import type {OceanSettings} from './water/oceanSurface';

export const PAINTOVER_MATERIALS:MaterialSettingsById={
 'terrain.grass':{tint:'#91b94b',textureInfluence:.48},
 'terrain.forest-soil':{tint:'#678746',textureInfluence:.46},
 'terrain.agricultural-soil':{tint:'#bc8b43',textureInfluence:.4},
 'terrain.desert-sand':{tint:'#e5bb73',textureInfluence:.44},
 'terrain.clay':{tint:'#f4bd94',brightness:1.17,textureInfluence:.37},
 'terrain.mountain-rock':{tint:'#c9d5df',brightness:1.35,textureInfluence:.43},
 'vegetation.crops':{brightness:1.22},
 'vegetation.grass-blades':{brightness:1.12,textureInfluence:.45},
};

export const PAINTOVER_WOODLAND:Partial<WoodlandSettings>={
 pineWeight:1.22,matureWeight:1.22,heightVariation:1.25,widthVariation:1.16,
 fernDensity:1.2,bushDensity:1.17,flowerDensity:1.25,contactShadow:1.3,
};

export const PAINTOVER_OCEAN:Partial<OceanSettings>={
 deepColor:'#084b59',shallowColor:'#36b9a7',shallowDistance:1.9,
 skyIntensity:.55,fresnel:.74,reflectionIntensity:.66,normalStrength:1.12,
 transparency:.77,caustics:.067,foam:.83,foamWidth:.18,surfLace:.76,
};
