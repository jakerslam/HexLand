import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {join,relative} from 'node:path';
const root=process.cwd(),pub=join(root,'apps/web/public'),blender=join(root,'assets/blender');
function files(dir,ext){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name),ext):e.name.endsWith(ext)?[join(dir,e.name)]:[]);}
const glbs=files(pub,'.glb').map(path=>{
 const b=readFileSync(path);let doc={};
 if(b.readUInt32LE(0)===0x46546c67&&b.readUInt32LE(16)===0x4e4f534a)doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString().trim());
 return {path:relative(root,path),bytes:b.length,meshes:doc.meshes?.length??0,materials:doc.materials?.length??0,images:doc.images?.length??0,skins:doc.skins?.length??0,animations:doc.animations?.map(a=>a.name??'unnamed')??[]};
});
const sources=files(blender,'.blend').map(path=>({path:relative(root,path),bytes:statSync(path).size}));
writeFileSync('experiments/engine-evaluation/results/asset-inventory.json',JSON.stringify({glbs,sources},null,2));
console.log(glbs.length+' GLBs, '+sources.length+' Blender sources');
