import {execFileSync} from 'node:child_process';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const repositoryRoot=fileURLToPath(new URL('../',import.meta.url));
const stableVersion=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
function git(root,args){
 return execFileSync('git',['-C',root,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
}

// Vercel may clone only the current revision. GitHub's comparison supplies
// the same ahead-commit count without changing the checkout or the version.
function githubReleaseCount(base,head,env){
 const owner=env.VERCEL_GIT_REPO_OWNER,repo=env.VERCEL_GIT_REPO_SLUG;
 if(env.VERCEL!=='1'||!/^[-\w]+$/.test(owner??'')||!/^[-.\w]+$/.test(repo??'')||!/^([a-f0-9]{40})$/.test(head))return;
 const script=`
  const [owner,repo,base,head]=process.argv.slice(1);
  const response=await fetch('https://api.github.com/repos/'+owner+'/'+repo+'/compare/'+base+'...'+head+'?per_page=1',{
   headers:{Accept:'application/vnd.github+json',...(process.env.GITHUB_TOKEN?{Authorization:'Bearer '+process.env.GITHUB_TOKEN}:{})},
   signal:AbortSignal.timeout(15000)
  });
  if(!response.ok)throw Error('GitHub comparison unavailable');
  const result=await response.json();
  if(!['ahead','identical'].includes(result.status)||!Number.isSafeInteger(result.total_commits)||result.total_commits<0)throw Error('Invalid GitHub comparison');
  process.stdout.write(String(result.total_commits));
 `;
 try{
  const count=Number(execFileSync(process.execPath,['--input-type=module','-e',script,owner,repo,base,head],{
   encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:20000,env
  }).trim());
  return Number.isSafeInteger(count)&&count>=0?count:undefined;
 }catch{return;}
}

/** A release baseline plus the number of subsequent commits gives a stable patch version. */
export function resolveReleaseVersion({root=repositoryRoot,override=process.env.HEX_RELEASE_VERSION,env=process.env,compare=githubReleaseCount}={}){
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
 let count;
 try{
  git(root,['merge-base','--is-ancestor',config.baseCommit,'HEAD']);
  count=Number(git(root,['rev-list','--count',config.baseCommit+'..HEAD']));
 }catch{
  // A shallow checkout can contain the baseline object but still lack the
  // ancestry needed to establish the count. Only trust the hosted comparison
  // for the exact checked-out commit.
  try{
   const head=git(root,['rev-parse','HEAD']);
   if(git(root,['rev-parse','--is-shallow-repository'])==='true'&&env.VERCEL_GIT_COMMIT_SHA===head)
    count=compare(config.baseCommit,head,env);
  }catch{}
  if(!Number.isSafeInteger(count)||count<0)throw Error('Release baseline unavailable. Fetch full Git history or set HEX_RELEASE_VERSION for source archives.');
 }
 const patch=Number(match[3])+count;
 if(!Number.isSafeInteger(patch))throw Error('Invalid release patch number');
 return `${match[1]}.${match[2]}.${patch}`;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 console.log(resolveReleaseVersion());
}
