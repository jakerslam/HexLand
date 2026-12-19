import {writeFileSync} from 'node:fs';
import {createWoodlandTree} from '../../packages/renderer/src/terrain/forest/woodlandModels';
import {TREE_DIMENSIONS,type TreeSpecies} from '../../packages/renderer/src/terrain/forest/vegetationPlacement';
const data=Object.fromEntries((['oak','pine','birch'] as TreeSpecies[]).map(species=>{
 const g=createWoodlandTree(species,'established','distance');
 return [species,{height:TREE_DIMENSIONS[species].established.height,
  positions:Array.from(g.getAttribute('position').array),normals:Array.from(g.getAttribute('normal').array),
  colors:Array.from(g.getAttribute('color').array)}];
}));
writeFileSync(new URL('./godot/woodland.json',import.meta.url),JSON.stringify(data));
