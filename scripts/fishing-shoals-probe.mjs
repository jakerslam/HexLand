import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.FISH_EVIDENCE??'/tmp/hex-fish-evidence';mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const mobile=process.env.FISH_MOBILE==='1';
const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile,...(process.env.FISH_VIDEO==='1'?{recordVideo:{dir:out,size:{width:960,height:600}}}:{})});
const page=await context.newPage();
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,music:false,soundEffects:false,graphicsQuality:'low'})));
try{
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:47851/');
 await page.getByRole('button',{name:'New Game'}).click({timeout:90000});
 await page.getByRole('button',{name:/^Traders & Barbarians/}).click();
 await page.getByLabel('Traders & Barbarians scenario').click();
 await page.getByRole('option',{name:'The Fishermen of Catan'}).click();
 const started=Date.now();
 await page.getByRole('button',{name:/Start Game/}).click();
 await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:90000});
 await page.locator('.cloud-transition').waitFor({state:'detached',timeout:90000});
 const readyMs=Date.now()-started;
 const frames=await page.evaluate(()=>new Promise(resolve=>{
  const times=[];let previous=0,first=0;
  function sample(t){if(!first)first=t;if(previous)times.push(t-previous);previous=t;
   if(t-first>=3000)resolve(times);else requestAnimationFrame(sample);}
  requestAnimationFrame(sample);
 }));
 const sorted=frames.sort((a,b)=>a-b),p95=sorted[Math.floor(sorted.length*.95)];
 if(process.env.FISH_NO_IMAGES!=='1')await page.screenshot({path:out+'/fishing.png'});
 await page.waitForTimeout(3000);
 if(process.env.FISH_NO_IMAGES!=='1')await page.screenshot({path:out+'/fishing-later.png'});
 writeFileSync(out+'/report.json',JSON.stringify({errors,ready:true,mobile,readyMs,frames:frames.length,p95FrameMs:p95},null,2));
 if(errors.length)process.exitCode=1;
}finally{await context.close();await browser.close();}
