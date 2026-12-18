import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolveReleaseVersion} from './release-version.mjs';

test('release patches advance with commits and remain stable for the same revision',()=>{
 const root=mkdtempSync(join(tmpdir(),'hex-release-'));
 const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 try{
  git('init');git('config','user.name','Test');git('config','user.email','test@example.invalid');
  writeFileSync(join(root,'file'),'one');git('add','.');git('commit','-m','baseline');
  const baseCommit=git('rev-parse','HEAD');
  writeFileSync(join(root,'release-version.json'),JSON.stringify({baseVersion:'0.1.0',baseCommit}));
  assert.equal(resolveReleaseVersion({root,override:''}),'0.1.0');
  git('add','.');git('commit','-m','first');
  assert.equal(resolveReleaseVersion({root,override:''}),'0.1.1');
  assert.equal(resolveReleaseVersion({root,override:''}),'0.1.1');
  assert.equal(resolveReleaseVersion({root,override:'2.3.4'}),'2.3.4');
  assert.throws(()=>resolveReleaseVersion({root,override:'bad'}));
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('a shallow hosted checkout uses the exact revision comparison',()=>{
 const directory=mkdtempSync(join(tmpdir(),'hex-shallow-release-'));
 const root=join(directory,'source'),shallow=join(directory,'shallow');
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 try{
  git('init',root);git('-C',root,'config','user.name','Test');git('-C',root,'config','user.email','test@example.invalid');
  writeFileSync(join(root,'file'),'one');git('-C',root,'add','.');git('-C',root,'commit','-m','baseline');
  const base=git('-C',root,'rev-parse','HEAD');
  writeFileSync(join(root,'release-version.json'),JSON.stringify({baseVersion:'0.1.0',baseCommit:base}));
  git('-C',root,'add','.');git('-C',root,'commit','-m','next');
  const head=git('-C',root,'rev-parse','HEAD');
  git('clone','--depth','1',pathToFileURL(root).href,shallow);
  const env={VERCEL:'1',VERCEL_GIT_COMMIT_SHA:head};
  assert.equal(resolveReleaseVersion({root:shallow,override:'',env,compare:(b,h)=>{
   assert.equal(b,base);assert.equal(h,head);return 1;
  }}),'0.1.1');
  assert.throws(()=>resolveReleaseVersion({root:shallow,override:'',env:{...env,VERCEL_GIT_COMMIT_SHA:base},compare:()=>1}),/baseline unavailable/);
  assert.throws(()=>resolveReleaseVersion({root:shallow,override:'',env,compare:()=>undefined}),/baseline unavailable/);
 }finally{rmSync(directory,{recursive:true,force:true});}
});
