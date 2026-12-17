import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const out='docs/assets/cities-knights-validation';mkdirSync(out,{recursive:true});
 const errors:string[]=[],started=Date.now();
 try{
  const page=await browser.newPage({viewport:{width:960,height:720}});
  page.on('pageerror',e=>errors.push(e.message));
  const game=createGame({seed:50000,ruleset:'citiesKnights',players:['A','B','C'].map(name=>({name,controller:'ai',strategy:'strong'}))});
  await page.addInitScript(({game})=>{
   localStorage.setItem('hexlands-save',JSON.stringify(game));
   localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,aiTurnSpeed:'fast',graphicsQuality:'low',soundEffects:false,music:false,worldLighting:'fixed'}));
  },{game});
  await page.goto('http://127.0.0.1:4173/');
  await page.getByRole('button',{name:'Load Game'}).click({noWaitAfter:true});
  await page.getByRole('button',{name:'Load',exact:true}).click({noWaitAfter:true});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('hexlands-save')??'{}').phase==='finished',null,{timeout:900000,polling:2000});
  const final=await page.evaluate(()=>JSON.parse(localStorage.getItem('hexlands-save')!));
  assert.equal(final.phase,'finished');assert.deepEqual(errors,[]);
  await page.screenshot({path:out+'/browser-victory.png'});
  writeFileSync(out+'/browser-match.json',JSON.stringify({seed:final.seed,round:final.round,winner:final.winnerId,seconds:Math.round((Date.now()-started)/1000),errors},null,2)+'\n');
 }finally{await browser.close();}
}
void main();
