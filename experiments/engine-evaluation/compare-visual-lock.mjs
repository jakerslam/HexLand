import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';

const files=process.argv.slice(2);
if(files.length!==2)throw Error('Usage: node compare-visual-lock.mjs before.png after.png');
const hash=b=>createHash('sha256').update(b).digest('hex');
const manifests=files.map(file=>{
 const path=resolve(file),bytes=readFileSync(path),m=JSON.parse(readFileSync(path+'.json','utf8'));
 if(hash(bytes)!==m.imageSha256)throw Error('Image hash mismatch: '+file);
 return m;
});
for(const key of ['seed','scenario','mode','renderer','viewport','projection','environment','worldConfiguration','stateSha256','camera']){
 if(manifests[0][key]===undefined||!isDeepStrictEqual(manifests[0][key],manifests[1][key]))
  throw Error('Capture lock mismatch: '+key);
}
if(!manifests[0].camera?.actualTransform)throw Error('Actual camera transform required');
const args=m=>m.graphics.arguments.filter(a=>a!=='-HexReferenceWheat');
if(!isDeepStrictEqual(args(manifests[0]),args(manifests[1])))throw Error('Renderer arguments differ');
console.log('Capture lock and image hashes verified');
