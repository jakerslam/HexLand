import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const out='docs/assets/standard-browser-matches';mkdirSync(out,{recursive:true});
 const results=[];
 try{
  for(const ruleset of ['classic','seafarers','tradersBarbarians'] as const){
   const page=await browser.newPage({viewport:{width:960,height:720}});
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   const game=createGame({seed:50100,ruleset,players:['A','B','C'].map(name=>({name,controller:'ai',strategy:'strong'}))});
   await page.addInitScript(({game})=>{
    if(!localStorage.getItem('hexlands-save'))localStorage.setItem('hexlands-save',JSON.stringify(game));
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,aiTurnSpeed:'fast',graphicsQuality:'low',soundEffects:false,music:false,worldLighting:'fixed'}));
    const original=window.setTimeout.bind(window);
    window.setTimeout=((handler:TimerHandler,timeout?:number,...args:unknown[])=>original(handler,timeout===140?0:timeout,...args)) as typeof window.setTimeout;
   },{game});
   const start=Date.now();
   await page.goto('http://127.0.0.1:4173/');
   await page.getByRole('button',{name:'Load Game'}).click();
   await page.getByRole('button',{name:'Load',exact:true}).click();
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('hexlands-save')??'{}').phase==='finished',null,{timeout:900000,polling:2000});
   const final=await page.evaluate(()=>JSON.parse(localStorage.getItem('hexlands-save')!));
   assert.equal(final.phase,'finished');assert.ok(final.winnerId);assert.deepEqual(errors,[]);
   await page.screenshot({path:out+'/'+ruleset+'-victory.png'});
   results.push({ruleset,seed:final.seed,round:final.round,winner:final.winnerId,seconds:Math.round((Date.now()-start)/1000),errors});
   writeFileSync(out+'/results.json',JSON.stringify({method:'Desktop browser, all-AI saved games, AI delay accelerated; not a human playtest or performance benchmark',results},null,2)+'\n');
   await page.close();
  }
 }finally{await browser.close();}
}
void main();
