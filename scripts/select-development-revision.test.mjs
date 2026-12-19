import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';

test('deployment selection retries only the latest validated, undeployed revision',()=>{
 const dir=mkdtempSync(join(tmpdir(),'hexland-deploy-'));
 try{
  writeFileSync(join(dir,'gh'),`#!/usr/bin/env node
const path=process.argv[3];
if(path.includes('/git/ref/'))console.log('latest');
else if(path.includes('validate.yml'))console.log(process.env.VALIDATED_COUNT);
else if(path.includes('deploy-development.yml'))console.log(process.env.PRIOR_RUN||'');
else if(path.includes('/jobs'))console.log(process.env.DEPLOYED_COUNT||'0');
else process.exit(1);
`,{mode:0o755});
  const output=join(dir,'output');
  const run=(overrides={})=>{
   writeFileSync(output,'');
   const r=spawnSync('bash',['scripts/select-development-revision.sh'],{encoding:'utf8',env:{...process.env,PATH:dir+':'+process.env.PATH,EVENT:'schedule',REPOSITORY:'example/repo',GITHUB_OUTPUT:output,VALIDATED_COUNT:'1',...overrides}});
   assert.equal(r.status,0,r.stderr);
   return readFileSync(output,'utf8');
  };
  assert.equal(run(),'sha=latest\n');
  assert.equal(run({VALIDATED_COUNT:'0'}),'');
  assert.equal(run({PRIOR_RUN:'123',DEPLOYED_COUNT:'1'}),'');
  assert.equal(run({PRIOR_RUN:'123',DEPLOYED_COUNT:'0'}),'sha=latest\n');
  assert.equal(run({EVENT:'workflow_run',VALIDATED_SHA:'old',VALIDATION_RESULT:'success',VALIDATION_EVENT:'push'}),'');
  assert.equal(run({EVENT:'workflow_run',VALIDATED_SHA:'latest',VALIDATION_RESULT:'failure',VALIDATION_EVENT:'push'}),'');
  assert.equal(run({EVENT:'workflow_run',VALIDATED_SHA:'latest',VALIDATION_RESULT:'success',VALIDATION_EVENT:'push'}),'sha=latest\n');
 }finally{rmSync(dir,{recursive:true,force:true});}
});
