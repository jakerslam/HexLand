import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
const out=process.env.GEO_EVIDENCE??'/tmp/hex-geology-evidence';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
 const page=await browser.newPage({viewport:{width:1100,height:720}});
 await page.addInitScript(()=>{
  localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,music:false,graphicsQuality:'low'}));
  localStorage.setItem('hexlands-music-restored-v1','1');
  const raf=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=cb=>raf(t=>setTimeout(()=>cb(t),100));
 });
 page.on('pageerror',e=>console.error(e.message));
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:47862/',{waitUntil:'domcontentloaded'});
 await page.getByText('Studio & tools').click({timeout:90000});
 await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.getByRole('button',{name:'Terrain Studio',exact:true}).click();
 await page.locator('.terrain-studio aside select').first().waitFor({state:'attached',timeout:90000});
 const scene=async name=>page.evaluate(n=>{
  const s=document.querySelector('.terrain-studio aside select');s.value=n;s.dispatchEvent(new Event('change',{bubbles:true}));
 },name);
 const settle=async()=>{await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:180000});await page.waitForTimeout(5000);};
 const shot=async name=>{await settle();await page.locator('.terrain-stage').screenshot({path:out+'/'+name+'.png',timeout:120000});console.log(name);};
 const connected=async value=>page.evaluate(v=>{
  const box=[...document.querySelectorAll('.terrain-studio label')].find(e=>e.textContent.includes('Connected formations')).querySelector('input');
  if(box.checked!==v)box.click();
  [...document.querySelectorAll('.terrain-studio button')].find(e=>e.textContent==='Apply').click();
 },value);
 for(const name of ['Mountain range','Clay hills','Mountain to clay','Mountain valley with settlements']){
  await scene(name);await shot(name.toLowerCase().replaceAll(' ','-')+'-connected');
  if(name==='Mountain range'||name==='Clay hills'){
   await connected(false);await shot(name.toLowerCase().replaceAll(' ','-')+'-legacy');await connected(true);
  }
 }
}finally{await browser.close();}
