import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {mkdirSync,copyFileSync,readFileSync} from 'node:fs';
const root=dirname(fileURLToPath(import.meta.url)),repo=resolve(root,'../..');
const data=JSON.parse(readFileSync(resolve(root,'results/scene.json'),'utf8'));
const target=resolve(root,'godot/generated');mkdirSync(target,{recursive:true});
copyFileSync(resolve(root,'results/scene.json'),resolve(target,'scene.json'));
for(const [key,path] of Object.entries(data.assets)){
 copyFileSync(resolve(repo,'apps/web/public'+path),resolve(target,key+'.glb'));
}
console.log('Prepared Godot input at',target);
