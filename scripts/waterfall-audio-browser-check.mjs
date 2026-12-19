import {chromium} from 'playwright';
import assert from 'node:assert/strict';

// Run against the Vite development server. The check uses the production
// audio module with a synthetic camera sample and a real media element.
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,music:false,ambienceEnabled:false}));
  const Original=window.Audio;window.__waterfallTracks=[];
  window.Audio=class extends Original{constructor(...args){super(...args);window.__waterfallTracks.push(this);}};
 });
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4197/',{waitUntil:'domcontentloaded',timeout:120000});
 await page.mouse.click(10,10);
 await page.evaluate(async()=>{
  const audio=await import('/src/environmentAudio.ts');
  audio.setEnvironmentAudio({enabled:true,volume:.5,active:true,mix:{woodland:0,coast:0,settlement:0,night:0}});
  audio.setAudioPerspective({woodland:0,coast:0,settlement:0,river:0,waterfall:1,pans:{woodland:0,coast:0,settlement:0,river:0,waterfall:.5}});
  window.__stopWaterfall=()=>audio.setEnvironmentAudio({enabled:false,volume:0,active:false,mix:{woodland:0,coast:0,settlement:0,night:0}});
 });
 await page.waitForFunction(()=>window.__waterfallTracks.some(t=>t.src.includes('gold-waterfall')&&!t.paused&&t.currentTime>0),null,{timeout:30000});
 const playing=await page.evaluate(()=>window.__waterfallTracks.filter(t=>t.src.includes('gold-waterfall')).length);
 assert.equal(playing,1);
 await page.evaluate(()=>window.__stopWaterfall());
 assert.equal(await page.evaluate(()=>window.__waterfallTracks.find(t=>t.src.includes('gold-waterfall')).paused),true);
 assert.deepEqual(errors,[]);
 console.log('Waterfall playback and shutdown verified');
}finally{await browser.close();}
