import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';

const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const results=[],errors=[];
try{
 for(const [mode,label] of [['clear','Clear'],['slightlyCloudy','Slightly cloudy'],['overcast','Overcast'],['rainstorm','Rainstorm']]){
  const page=await browser.newPage({viewport:{width:1100,height:760}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  const game=createGame({seed:42851,players:[{name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
  await page.addInitScript(({mode,game})=>{
   localStorage.setItem('hexlands-save',JSON.stringify(game));
   localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',music:false,soundEffects:true,ambienceEnabled:true,environment:{weatherMode:mode}}));
  },{mode,game});
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4188/');
  await page.getByRole('button',{name:'Load Game'}).click({timeout:90000});
  await page.getByRole('button',{name:'Load',exact:true}).click({timeout:90000});
  await page.locator('.world-view canvas').waitFor({timeout:120000});
  await page.locator('.world-view--loading').waitFor({state:'hidden',timeout:120000});
  assert.equal(await page.locator('.weather-readout').textContent(),label);
  await page.waitForTimeout(1500);
  results.push(mode);await page.close();
 }
 assert.deepEqual(errors,[]);
} catch(error){errors.push(String(error));process.exitCode=1;}
finally{
 const out='docs/assets/weather-validation';mkdirSync(out,{recursive:true});
 writeFileSync(out+'/browser.json',JSON.stringify({results,errors},null,2)+'\n');
 await browser.close();
}
