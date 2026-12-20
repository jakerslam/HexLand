import {mkdirSync,writeFileSync} from 'node:fs';
import {createWoodlandTree} from '../../packages/renderer/src/terrain/forest/woodlandModels';
import {TREE_DIMENSIONS} from '../../packages/renderer/src/terrain/forest/vegetationPlacement';

const directory=new URL('./unreal/generated-fbx/woodland-parity/',import.meta.url);
mkdirSync(directory,{recursive:true});
for(const detail of ['full','distance'] as const){
 const data=Object.fromEntries((['oak','pine','birch'] as const).map(species=>{
  const geometry=createWoodlandTree(species,'established',detail);
  const result={height:TREE_DIMENSIONS[species].established.height,
   positions:Array.from(geometry.getAttribute('position').array),
   normals:Array.from(geometry.getAttribute('normal').array),
   colors:Array.from(geometry.getAttribute('color').array)};
  geometry.dispose();
  return [species,result];
 }));
 writeFileSync(new URL('source-'+detail+'.json',directory),JSON.stringify(data));
}
