import * as THREE from 'three';
import grassUrl from './textures/grass.svg?url';
import soilUrl from './textures/soil.svg?url';
import stoneUrl from './textures/stone.svg?url';
import timberUrl from './textures/timber.svg?url';
import roofUrl from './textures/roof.svg?url';
import waterUrl from './textures/water-detail.svg?url';

export type MaterialCategory='terrain'|'vegetation'|'architecture'|'infrastructure'|'water';
export type MaterialId=
 |'terrain.gold-field'|'terrain.grass'|'terrain.forest-soil'|'terrain.exposed-dirt'|'terrain.agricultural-soil'|'terrain.clay'|'terrain.mountain-rock'|'terrain.gravel'|'terrain.shoreline-sand'|'terrain.desert-sand'
 |'vegetation.tree-bark'|'vegetation.conifer-foliage'|'vegetation.broadleaf-foliage'|'vegetation.bush-foliage'|'vegetation.grass-blades'|'vegetation.crops'
 |'architecture.timber'|'architecture.wood-planks'|'architecture.plaster'|'architecture.rough-stone'|'architecture.cut-stone'|'architecture.brick'|'architecture.roof-shingles'|'architecture.roof-tiles'|'architecture.painted-wood'|'architecture.metal'
 |'infrastructure.worn-dirt'|'infrastructure.compacted-soil'|'infrastructure.gravel-road'|'infrastructure.cobblestone'
 |'water.deep'|'water.shallow'|'water.shoreline'|'water.surface-detail';

export type MaterialPreviewShape='flat'|'sphere'|'cube'|'irregular-rock'|'terrain-hex'|'tree'|'cottage'|'roof'|'road'|'mixed-world';
export interface MaterialDefinition{
 id:MaterialId;name:string;category:MaterialCategory;texture?:string;baseColor:string;roughness:number;metalness:number;textureScale:number;textureInfluence:number;description:string;provenance:string;
}
export interface MaterialSettings{
 tint?:string;saturation?:number;brightness?:number;roughness?:number;metalness?:number;textureScale?:number;textureInfluence?:number;surfaceRelief?:number;textureRotation?:number;textureOffsetX?:number;textureOffsetY?:number;textureVisible?:boolean;
}
export type MaterialSettingsById=Partial<Record<MaterialId,MaterialSettings>>;
export type MaterialAliases=Partial<Record<MaterialId,MaterialId>>;
export interface MaterialRuntime{
 standard(id:MaterialId,settings?:MaterialSettings,parameters?:THREE.MeshStandardMaterialParameters):THREE.MeshStandardMaterial;
 texture(id:MaterialId,settings?:MaterialSettings):THREE.Texture|undefined;
 textureMemoryBytes():number;
 dispose():void;
}

const patternUrls={grass:grassUrl,soil:soilUrl,stone:stoneUrl,timber:timberUrl,roof:roofUrl,water:waterUrl};
const original='Original HexLand SVG material, authored for this project; no external asset license or attribution required.';
const def=(id:MaterialId,name:string,category:MaterialCategory,texture:keyof typeof patternUrls|undefined,baseColor:string,roughness:number,textureScale:number,description:string,metalness=0,textureInfluence=.58):MaterialDefinition=>({id,name,category,texture:texture?patternUrls[texture]:undefined,baseColor,roughness,metalness,textureScale,textureInfluence,description,provenance:original});

export const MATERIAL_DEFINITIONS:Record<MaterialId,MaterialDefinition>={
 'terrain.gold-field':def('terrain.gold-field','Gold field','terrain','soil','#c99b45',.91,1.1,'Ochre mineral soil with golden seams and warm exposed stone.',.04,.4),
 'terrain.grass':def('terrain.grass','Meadow grass','terrain','grass','#a1c565',.96,1.2,'Fresh green fields with painted grass tufts, moss and sparse exposed earth.',0,.42),
 'terrain.forest-soil':def('terrain.forest-soil','Forest floor','terrain','soil','#6f984e',.99,1.15,'Lush woodland ground with warm soil, leaf litter and soft moss.',0,.34),
 'terrain.exposed-dirt':def('terrain.exposed-dirt','Exposed dirt','terrain','soil','#bb8a59',.98,1.2,'Warm packed earth with low-contrast clods and small mineral flecks.'),
 'terrain.agricultural-soil':def('terrain.agricultural-soil','Cultivated soil','terrain','soil','#d4aa47',.99,1.25,'Warm golden earth visible between abundant wheat rows.',0,.34),
 'terrain.clay':def('terrain.clay','Terracotta clay','terrain','soil','#c98556',.98,1.08,'Warm terracotta hills with soft sediment variation.',0,.42),
 'terrain.mountain-rock':def('terrain.mountain-rock','Mountain stone','terrain','stone','#a3adb5',.96,.95,'Cool mineral facets, layered weathering and soft edge lights.',0,.46),
 'terrain.gravel':def('terrain.gravel','Gravel','terrain','stone','#999c96',.96,1.5,'Small broken stone variation over a quiet gray earth base.'),
 'terrain.shoreline-sand':def('terrain.shoreline-sand','Shoreline sand','terrain','grass','#e1cf9f',.9,1.05,'Warm pale sand with sparse pebble and grass transitions.'),
 'terrain.desert-sand':def('terrain.desert-sand','Desert sand','terrain','soil','#dfc582',.99,1.35,'Warm dry sand with soft ochre variation and no vegetation.',0,.3),
 'vegetation.tree-bark':def('vegetation.tree-bark','Tree bark','vegetation','timber','#a8794c',.93,1.1,'Exaggerated vertical grain, soft knots and warm trunk color.'),
 'vegetation.conifer-foliage':def('vegetation.conifer-foliage','Conifer foliage','vegetation','grass','#79a850',.9,1.1,'Layered evergreen greens with subtle painted light variation.',0,.38),
 'vegetation.broadleaf-foliage':def('vegetation.broadleaf-foliage','Broadleaf foliage','vegetation','grass','#7aa853',.91,1.05,'Soft canopy highlights and darker inner foliage.',0,.38),
 'vegetation.bush-foliage':def('vegetation.bush-foliage','Bush foliage','vegetation','grass','#83ad57',.94,1.1,'Mossy leaf clusters with gentle tonal separation.'),
 'vegetation.grass-blades':def('vegetation.grass-blades','Grass blades','vegetation','grass','#9fc36a',.94,1.1,'Fine blades remain subordinate to the broader painted grass field.'),
 'vegetation.crops':def('vegetation.crops','Golden crops','vegetation','timber','#ecc55a',.88,1.35,'Warm grain heads with soft straw highlights and restrained contrast.',0,.32),
 'architecture.timber':def('architecture.timber','Warm timber','architecture','timber','#a7794d',.89,.8,'Distinct grain, knots and warm hand-built wood tones.',0,.4),
 'architecture.wood-planks':def('architecture.wood-planks','Wood planks','architecture','timber','#b18b5c',.91,.72,'Readable board-by-board grain with warm natural variation.'),
 'architecture.plaster':def('architecture.plaster','Cream plaster','architecture','soil','#f0e3c8',.96,.68,'Gentle chalky variation and soft weathering without visible noise.',0,.28),
 'architecture.rough-stone':def('architecture.rough-stone','Rough masonry','architecture','stone','#b4b0a5',.97,.78,'Irregular mineral blocks, mortar-like seams and mild weathering.',0,.42),
 'architecture.cut-stone':def('architecture.cut-stone','Cut stone','architecture','stone','#d0c6b3',.91,.72,'Clean dressed blocks with softened edges.',0,.42),
 'architecture.brick':def('architecture.brick','Brick','architecture','roof','#c77751',.92,.82,'Warm fired-earth surfaces with subtle joints.',0,.36),
 'architecture.roof-shingles':def('architecture.roof-shingles','Wood roof shingles','architecture','timber','#a8784d',.9,.82,'Overlapping, slightly varied wood shingles.',0,.32),
 'architecture.roof-tiles':def('architecture.roof-tiles','Terracotta roof tiles','architecture','roof','#bb6948',.87,.8,'Layered small roof tiles with shaded overlaps and hand-painted highlights.',0,.32),
 'architecture.painted-wood':def('architecture.painted-wood','Painted wood','architecture','timber','#b88a55',.88,.75,'Warm painted boards with visible grain beneath ownership tint.'),
 'architecture.metal':def('architecture.metal','Forged metal','architecture','stone','#858d8e',.43,.75,'Muted metal fittings with restrained soft highlights.',.18),
 'infrastructure.worn-dirt':def('infrastructure.worn-dirt','Worn dirt path','infrastructure','soil','#a58055',.98,1.2,'Compacted path with quiet wheel wear, grit and softened edges.'),
 'infrastructure.compacted-soil':def('infrastructure.compacted-soil','Compacted soil','infrastructure','soil','#9d7c52',.99,1.18,'Warm firm earth for traveled ground.'),
 'infrastructure.gravel-road':def('infrastructure.gravel-road','Gravel road','infrastructure','stone','#a39d8b',.95,1.45,'Small stone aggregate with natural color variation.'),
 'infrastructure.cobblestone':def('infrastructure.cobblestone','Cobblestone','infrastructure','stone','#a09a88',.92,.7,'Rounded, irregular paving stones with softened joints.'),
 'water.deep':def('water.deep','Deep water','water','water','#367fa8',.6,.72,'Clear blue depth with soft broad reflections.',0,.42),
 'water.shallow':def('water.shallow','Shallow water','water','water','#56acc8',.58,.82,'Lighter blue-green shallows near the shore.',0,.42),
 'water.shoreline':def('water.shoreline','Shore water','water','water','#8cd2dd',.62,.82,'Pale edge tones fading into the lake.',0,.42),
 'water.surface-detail':def('water.surface-detail','Water surface detail','water','water','#ffffff',.38,.72,'Irregular low-contrast ripple marks for use over the lake base.',0,.34)
};

export const MATERIAL_IDS=Object.keys(MATERIAL_DEFINITIONS) as MaterialId[];
export function getMaterialDefinition(id:MaterialId){return MATERIAL_DEFINITIONS[id];}

export function createMaterialRuntime(settingsById:MaterialSettingsById={},aliases:MaterialAliases={}):MaterialRuntime{
 const textures=new Map<string,THREE.Texture>();
 const getTexture=(id:MaterialId,settings:MaterialSettings={})=>{
  const definition=MATERIAL_DEFINITIONS[id];if(!definition.texture||settings.textureVisible===false)return undefined;
  const scale=THREE.MathUtils.clamp(settings.textureScale??definition.textureScale,.2,8),rotation=THREE.MathUtils.degToRad(settings.textureRotation??0),offsetX=THREE.MathUtils.clamp(settings.textureOffsetX??0,-1,1),offsetY=THREE.MathUtils.clamp(settings.textureOffsetY??0,-1,1),key=`${definition.texture}:${scale.toFixed(3)}:${rotation.toFixed(3)}:${offsetX.toFixed(3)}:${offsetY.toFixed(3)}`;
  let texture=textures.get(key);if(!texture){texture=new THREE.TextureLoader().load(definition.texture);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(scale,scale);texture.offset.set(offsetX,offsetY);texture.center.set(.5,.5);texture.rotation=rotation;texture.anisotropy=8;textures.set(key,texture);}return texture;
 };
 return{
  texture:getTexture,
  standard(id,settings={},parameters={}){const materialId=aliases[id]??id,definition=MATERIAL_DEFINITIONS[materialId],overrides=settingsById[materialId]??settingsById[id]??{},merged={...settings,...overrides},hasMap=Object.prototype.hasOwnProperty.call(parameters,'map'),map=hasMap?parameters.map:getTexture(materialId,merged),color=new THREE.Color(merged.tint??parameters.color??definition.baseColor),saturation=THREE.MathUtils.clamp(merged.saturation??1,0,2),brightness=THREE.MathUtils.clamp(merged.brightness??1,.5,1.5);if(saturation!==1){const hsl=color.getHSL({h:0,s:0,l:0});color.setHSL(hsl.h,THREE.MathUtils.clamp(hsl.s*saturation,0,1),hsl.l);}color.multiplyScalar(brightness);const surfaceRelief=THREE.MathUtils.clamp(merged.surfaceRelief??0,0,.12),material=new THREE.MeshStandardMaterial({...parameters,color,map:map as THREE.Texture|undefined,bumpMap:surfaceRelief>0?map as THREE.Texture|undefined:parameters.bumpMap,bumpScale:surfaceRelief>0?surfaceRelief:parameters.bumpScale,roughness:merged.roughness??parameters.roughness??definition.roughness,metalness:merged.metalness??parameters.metalness??definition.metalness}),textureInfluence=THREE.MathUtils.clamp(merged.textureInfluence??definition.textureInfluence,0,1);if(map&&textureInfluence<.999){material.onBeforeCompile=shader=>{shader.uniforms.hexlandTextureInfluence={value:textureInfluence};shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float hexlandTextureInfluence;').replace('#include <map_fragment>','vec3 hexlandBaseDiffuseColor = diffuseColor.rgb;\n#include <map_fragment>\ndiffuseColor.rgb = mix(hexlandBaseDiffuseColor, diffuseColor.rgb, hexlandTextureInfluence);');};material.customProgramCacheKey=()=>`hexland-texture-influence`;}return material;},
  textureMemoryBytes(){let total=0;for(const texture of textures.values()){const image=texture.image as {width?:number;height?:number}|undefined;total+=(image?.width??256)*(image?.height??256)*4;}return total;},
  dispose(){for(const texture of textures.values())texture.dispose();textures.clear();}
 };
}

export function materialIdsForCategory(category:MaterialCategory){return MATERIAL_IDS.filter(id=>MATERIAL_DEFINITIONS[id].category===category);}
