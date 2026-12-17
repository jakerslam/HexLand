import {readdir,readFile,stat,writeFile,mkdir} from 'node:fs/promises';
import {join,relative,extname} from 'node:path';
import {createHash} from 'node:crypto';

async function walk(root){
 const files=[];
 async function visit(dir){
  for(const entry of await readdir(dir,{withFileTypes:true})){
   const path=join(dir,entry.name);
   if(entry.isDirectory())await visit(path);
   else if(entry.isFile())files.push({path:relative(root,path),bytes:(await stat(path)).size,hash:createHash('sha256').update(await readFile(path)).digest('hex')});
  }
 }
 await visit(root);return files.sort((a,b)=>a.path.localeCompare(b.path));
}
const files=await walk('apps/web/public'),types={},hashes=new Map();
for(const file of files){
 const ext=extname(file.path)||'(none)',entry=types[ext]??={count:0,bytes:0};entry.count++;entry.bytes+=file.bytes;
 const group=hashes.get(file.hash)??[];group.push(file);hashes.set(file.hash,group);
}
const duplicates=[...hashes.values()].filter(group=>group.length>1).map(group=>({bytes:group[0].bytes,paths:group.map(f=>f.path)}));
const report={publicFiles:files.length,publicBytes:files.reduce((n,f)=>n+f.bytes,0),byExtension:types,
 duplicateBytes:duplicates.reduce((n,g)=>n+g.bytes*(g.paths.length-1),0),duplicates,
 largest:files.toSorted((a,b)=>b.bytes-a.bytes).slice(0,15).map(({path,bytes})=>({path,bytes}))};
await mkdir('docs/visuals/alpha',{recursive:true});
await writeFile('docs/visuals/alpha/asset-audit.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({files:report.publicFiles,bytes:report.publicBytes,duplicateBytes:report.duplicateBytes}));
