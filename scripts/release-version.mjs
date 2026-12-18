import {execFileSync} from 'node:child_process';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const repositoryRoot=fileURLToPath(new URL('../',import.meta.url));
const stableVersion=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
function git(root,args){
 return execFileSync('git',['-C',root,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
}

/** A release baseline plus the number of subsequent commits gives a stable patch version. */
export function resolveReleaseVersion({root=repositoryRoot,override=process.env.HEX_RELEASE_VERSION}={}){
 if(override){
  if(!stableVersion.test(override))throw Error('HEX_RELEASE_VERSION must be a stable semantic version');
  return override;
 }
 const config=JSON.parse(readFileSync(resolve(root,'release-version.json'),'utf8'));
 const match=stableVersion.exec(config.baseVersion);
 if(!match||!/^([a-f0-9]{40})$/.test(config.baseCommit))throw Error('Invalid release version baseline');
 let top;
 try{top=git(root,['rev-parse','--show-toplevel']);}catch{throw Error('Git history unavailable. Set HEX_RELEASE_VERSION for source archives.');}
 if(realpathSync(top)!==realpathSync(root))throw Error('Git history unavailable. Set HEX_RELEASE_VERSION for source archives.');
 try{git(root,['merge-base','--is-ancestor',config.baseCommit,'HEAD']);}
 catch{throw Error('Release baseline unavailable. Fetch full Git history or set HEX_RELEASE_VERSION for source archives.');}
 const count=Number(git(root,['rev-list','--count',config.baseCommit+'..HEAD']));
 const patch=Number(match[3])+count;
 if(!Number.isSafeInteger(patch))throw Error('Invalid release patch number');
 return `${match[1]}.${match[2]}.${patch}`;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 console.log(resolveReleaseVersion());
}
