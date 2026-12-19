import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {mkdirSync,copyFileSync,readFileSync,existsSync} from 'node:fs';
const root=dirname(fileURLToPath(import.meta.url)),repo=resolve(root,'../..');
const data=JSON.parse(readFileSync(resolve(root,'results/scene.json'),'utf8'));
const target=resolve(root,'godot/generated');mkdirSync(target,{recursive:true});
for(const [key,path] of Object.entries(data.assets)){
 const source=resolve(repo,'apps/web/public'+path),dest=resolve(target,key+'.glb');
 if(!existsSync(dest)||!readFileSync(source).equals(readFileSync(dest)))copyFileSync(source,dest);
}
for(const name of ['gold-waterfall.ogg','birds.ogg','rainstorm.mp3','wood-hammer-hit.ogg','gulls-distant.ogg']){
 const source=resolve(repo,'apps/web/public/audio',name),dest=resolve(target,name);
 if(!existsSync(dest)||!readFileSync(source).equals(readFileSync(dest)))copyFileSync(source,dest);
}
console.log('Prepared Godot runtime models and audio at',target);
