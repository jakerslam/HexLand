import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';

const [image,metadata]=process.argv.slice(2);
if(!image||!metadata)throw Error('Usage: node visual-manifest.mjs image.png metadata.json');
const details=JSON.parse(readFileSync(metadata,'utf8'));
for(const key of ['seed','scenario','renderer','viewport','projection','environment','graphics','camera'])
 if(details[key]===undefined)throw Error('Missing '+key);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const bytes=readFileSync(image);
if(bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Expected PNG');
const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
if(width!==details.viewport[0]||height!==details.viewport[1])throw Error('Viewport differs from PNG dimensions');
const commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const dirty=execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim().length>0;
const manifest={schema:'hexland-visual-v1',...details,commit,dirty,imageSha256:hash(bytes)};
if(details.stateFile){
 const stateBytes=readFileSync(details.stateFile);
 manifest.stateSha256=hash(stateBytes);
 const saved=JSON.parse(stateBytes.toString('utf8'));
 if(saved.map?.options){
  manifest.worldConfiguration=saved.map.options;
  manifest.requestedScenario=manifest.scenario;
  manifest.scenario=saved.map.options.scenario??manifest.scenario;
 }
 delete manifest.stateFile;
}
writeFileSync(resolve(image)+'.json',JSON.stringify(manifest,null,2)+'\n');
