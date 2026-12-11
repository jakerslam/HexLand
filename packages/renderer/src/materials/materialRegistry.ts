import * as THREE from 'three';
import grassUrl from './textures/grass.svg?url';
import soilUrl from './textures/soil.svg?url';
import stoneUrl from './textures/stone.svg?url';
import timberUrl from './textures/timber.svg?url';
import roofUrl from './textures/roof.svg?url';
import waterUrl from './textures/water-detail.svg?url';

export type MaterialCategory='terrain'|'vegetation'|'architecture'|'infrastructure'|'water';
export type MaterialId=
 |'terrain.grass'|'terrain.forest-soil'|'terrain.exposed-dirt'|'terrain.agricultural-soil'|'terrain.clay'|'terrain.mountain-rock'|'terrain.gravel'|'terrain.shoreline-sand'
 |'vegetation.tree-bark'|'vegetation.conifer-foliage'|'vegetation.broadleaf-foliage'|'vegetation.bush-foliage'|'vegetation.grass-blades'|'vegetation.crops'
 |'architecture.timber'|'architecture.wood-planks'|'architecture.plaster'|'architecture.rough-stone'|'architecture.cut-stone'|'architecture.brick'|'architecture.roof-shingles'|'architecture.roof-tiles'|'architecture.painted-wood'|'architecture.metal'
 |'infrastructure.worn-dirt'|'infrastructure.compacted-soil'|'infrastructure.gravel-road'|'infrastructure.cobblestone'
 |'water.deep'|'water.shallow'|'water.shoreline'|'water.surface-detail';

export type MaterialPreviewShape='flat'|'sphere'|'cube'|'irregular-rock'|'terrain-hex'|'tree'|'cottage'|'roof'|'road'|'mixed-world';
export interface MaterialDefinition{
 id:MaterialId;name:string;category:MaterialCategory;texture?:string;baseColor:string;roughness:number;metalness:number;textureScale:number;description:string;provenance:string;
}
export interface MaterialSettings{
 tint?:string;roughness?:number;metalness?:number;textureScale?:number;textureRotation?:number;textureOffsetX?:number;textureOffsetY?:number;textureVisible?:boolean;
}
export type MaterialSettingsById=Partial<Record<MaterialId,MaterialSettings>>;
export type MaterialAliases=Partial<Record<MaterialId,MaterialId>>;
export interface MaterialRuntime{
 standard(id:MaterialId,settings?:MaterialSettings,parameters?:THREE.MeshStandardMaterialParameters):THREE.MeshStandardMaterial;
 texture(id:MaterialId,settings?:MaterialSettings):THREE.Texture|undefined;
 dispose():void;
}

const patternUrls={grass:grassUrl,soil:soilUrl,stone:stoneUrl,timber:timberUrl,roof:roofUrl,water:waterUrl};
const original='Original HexLand SVG material, authored for this project; no external asset license or attribution required.';
const def=(id:MaterialId,name:string,category:MaterialCategory,texture:keyof typeof patternUrls|undefined,baseColor:string,roughness:number,textureScale:number,description:string,metalness=0):MaterialDefinition=>({id,name,category,texture:texture?patternUrls[texture]:undefined,baseColor,roughness,metalness,textureScale,description,provenance:original});

export const MATERIAL_DEFINITIONS:Record<MaterialId,MaterialDefinition>={
 'terrain.grass':def('terrain.grass','Meadow grass','terrain','grass','#91a85c',.96,1.2,'Layered green patches, painted grass tufts, moss and sparse exposed earth.'),
 'terrain.forest-soil':def('terrain.forest-soil','Forest floor','terrain','soil','#6c7049',.99,1.15,'Dark rich soil with restrained moss, leaf litter and fine earth grain.'),
 'terrain.exposed-dirt':def('terrain.exposed-dirt','Exposed dirt','terrain','soil','#a17d56',.98,1.2,'Warm packed earth with low-contrast clods and small mineral flecks.'),
 'terrain.agricultural-soil':def('terrain.agricultural-soil','Cultivated soil','terrain','soil','#765b3a',.99,1.25,'Dark worked soil with shallow furrow and grit accents.'),
 'terrain.clay':def('terrain.clay','Terracotta clay','terrain','soil','#a65d3b',.98,1.08,'Earthy terracotta variation and subtle sediment bands.'),
 'terrain.mountain-rock':def('terrain.mountain-rock','Mountain stone','terrain','stone','#96958a',.96,.95,'Cool mineral facets, layered weathering and soft edge lights.'),
 'terrain.gravel':def('terrain.gravel','Gravel','terrain','stone','#8d8b7e',.96,1.5,'Small broken stone variation over a quiet gray earth base.'),
 'terrain.shoreline-sand':def('terrain.shoreline-sand','Shoreline sand','terrain','grass','#d0bb87',.9,1.05,'Warm pale sand with sparse pebble and grass transitions.'),
 'vegetation.tree-bark':def('vegetation.tree-bark','Tree bark','vegetation','timber','#a8794c',.93,1.1,'Exaggerated vertical grain, soft knots and warm trunk color.'),
 'vegetation.conifer-foliage':def('vegetation.conifer-foliage','Conifer foliage','vegetation','grass','#678f49',.9,1.1,'Layered evergreen greens with subtle painted light variation.'),
 'vegetation.broadleaf-foliage':def('vegetation.broadleaf-foliage','Broadleaf foliage','vegetation','grass','#71964e',.91,1.05,'Soft canopy highlights and darker inner foliage.'),
 'vegetation.bush-foliage':def('vegetation.bush-foliage','Bush foliage','vegetation','grass','#68894b',.94,1.1,'Mossy leaf clusters with gentle tonal separation.'),
 'vegetation.grass-blades':def('vegetation.grass-blades','Grass blades','vegetation','grass','#8fa95b',.94,1.1,'Fine blades remain subordinate to the broader painted grass field.'),
 'vegetation.crops':def('vegetation.crops','Golden crops','vegetation','timber','#d4b550',.88,1.35,'Warm grain heads with soft straw highlights and restrained contrast.'),
 'architecture.timber':def('architecture.timber','Warm timber','architecture','timber','#9a7048',.89,.8,'Distinct grain, knots and warm hand-built wood tones.'),
 'architecture.wood-planks':def('architecture.wood-planks','Wood planks','architecture','timber','#a17a50',.91,.72,'Readable board-by-board grain with warm natural variation.'),
 'architecture.plaster':def('architecture.plaster','Cream plaster','architecture','soil','#e9dfc8',.96,.68,'Gentle chalky variation and soft weathering without visible noise.'),
 'architecture.rough-stone':def('architecture.rough-stone','Rough masonry','architecture','stone','#969184',.97,.78,'Irregular mineral blocks, mortar-like seams and mild weathering.'),
 'architecture.cut-stone':def('architecture.cut-stone','Cut stone','architecture','stone','#aaa493',.91,.72,'Clean dressed blocks with softened edges.'),
 'architecture.brick':def('architecture.brick','Brick','architecture','roof','#ad6346',.92,.82,'Warm fired-earth surfaces with subtle joints.'),
 'architecture.roof-shingles':def('architecture.roof-shingles','Wood roof shingles','architecture','timber','#895d3e',.9,.82,'Overlapping, slightly varied wood shingles.'),
 'architecture.roof-tiles':def('architecture.roof-tiles','Terracotta roof tiles','architecture','roof','#a75e43',.87,.8,'Layered small roof tiles with shaded overlaps and hand-painted highlights.'),
 'architecture.painted-wood':def('architecture.painted-wood','Painted wood','architecture','timber','#a67f52',.88,.75,'Warm painted boards with visible grain beneath ownership tint.'),
 'architecture.metal':def('architecture.metal','Forged metal','architecture','stone','#727b7c',.43,.75,'Muted metal fittings with restrained soft highlights.',.18),
 'infrastructure.worn-dirt':def('infrastructure.worn-dirt','Worn dirt path','infrastructure','soil','#8c6946',.98,1.2,'Compacted path with quiet wheel wear, grit and softened edges.'),
 'infrastructure.compacted-soil':def('infrastructure.compacted-soil','Compacted soil','infrastructure','soil','#765c42',.99,1.18,'Darker firm earth for traveled ground.'),
 'infrastructure.gravel-road':def('infrastructure.gravel-road','Gravel road','infrastructure','stone','#888578',.95,1.45,'Small stone aggregate with natural color variation.'),
 'infrastructure.cobblestone':def('infrastructure.cobblestone','Cobblestone','infrastructure','stone','#87867c',.92,.7,'Rounded, irregular paving stones with softened joints.'),
 'water.deep':def('water.deep','Deep water','water','water','#82bdcc',.58,.72,'Cool depth gradient and soft broad reflections.',0),
 'water.shallow':def('water.shallow','Shallow water','water','water','#9bd8d2',.58,.82,'Lighter translucent shallows near the shore.'),
 'water.shoreline':def('water.shoreline','Shore water','water','water','#d9ede5',.62,.82,'Pale edge tones fading into the lake.'),
 'water.surface-detail':def('water.surface-detail','Water surface detail','water','water','#ffffff',.38,.72,'Irregular low-contrast ripple marks for use over the lake base.')
};

export const MATERIAL_IDS=Object.keys(MATERIAL_DEFINITIONS) as MaterialId[];
export function getMaterialDefinition(id:MaterialId){return MATERIAL_DEFINITIONS[id];}

export function createMaterialRuntime(settingsById:MaterialSettingsById={},aliases:MaterialAliases={}):MaterialRuntime{
 const textures=new Map<string,THREE.Texture>();
 const getTexture=(id:MaterialId,settings:MaterialSettings={})=>{
  const definition=MATERIAL_DEFINITIONS[id];if(!definition.texture||settings.textureVisible===false)return undefined;
  const scale=THREE.MathUtils.clamp(settings.textureScale??definition.textureScale,.2,8),rotation=THREE.MathUtils.degToRad(settings.textureRotation??0),offsetX=THREE.MathUtils.clamp(settings.textureOffsetX??0,-1,1),offsetY=THREE.MathUtils.clamp(settings.textureOffsetY??0,-1,1),key=`${definition.texture}:${scale.toFixed(3)}:${rotation.toFixed(3)}:${offsetX.toFixed(3)}:${offsetY.toFixed(3)}`;
  let texture=textures.get(key);if(!texture){texture=new THREE.TextureLoader().load(definition.texture);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(scale,scale);texture.offset.set(offsetX,offsetY);texture.center.set(.5,.5);texture.rotation=rotation;texture.anisotropy=4;texture.needsUpdate=true;textures.set(key,texture);}return texture;
 };
 return{
  texture:getTexture,
  standard(id,settings={},parameters={}){const materialId=aliases[id]??id,definition=MATERIAL_DEFINITIONS[materialId],overrides=settingsById[materialId]??settingsById[id]??{},merged={...settings,...overrides},hasMap=Object.prototype.hasOwnProperty.call(parameters,'map'),map=hasMap?parameters.map:getTexture(materialId,merged);return new THREE.MeshStandardMaterial({...parameters,color:merged.tint??parameters.color??definition.baseColor,map:map as THREE.Texture|undefined,roughness:merged.roughness??parameters.roughness??definition.roughness,metalness:merged.metalness??parameters.metalness??definition.metalness});},
  dispose(){for(const texture of textures.values())texture.dispose();textures.clear();}
 };
}

export function materialIdsForCategory(category:MaterialCategory){return MATERIAL_IDS.filter(id=>MATERIAL_DEFINITIONS[id].category===category);}
