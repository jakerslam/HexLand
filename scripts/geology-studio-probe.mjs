import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.env.GEO_EVIDENCE??'/tmp/hex-geology-evidence';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const errors=[],checks=[];
try{
 const page=await browser.newPage({viewport:{width:1100,height:720}});
 await page.addInitScript(()=>{
  localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,music:false,graphicsQuality:'low'}));
  localStorage.setItem('hexlands-music-restored-v1','1');
  const raf=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=cb=>raf(t=>setTimeout(()=>cb(t),100));
 });
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:47862/',{waitUntil:'domcontentloaded'});
 await page.getByText('Studio & tools').click({timeout:90000});
 await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.getByRole('button',{name:'Terrain Studio',exact:true}).click();
 await page.locator('.terrain-studio aside select').first().waitFor({state:'attached',timeout:90000});
 const select=async(label,value)=>page.evaluate(({label,value})=>{
  const el=[...document.querySelectorAll('.terrain-studio aside label')].find(e=>e.firstChild?.textContent?.trim()===label)?.querySelector('select');
  if(!el)throw Error('Missing '+label);
  el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));
 },{label,value});
 const tilt=async value=>page.evaluate(value=>{
  const el=[...document.querySelectorAll('.terrain-studio aside label')].find(e=>e.textContent.startsWith('Camera tilt'))?.querySelector('input');
  if(!el)throw Error('Missing camera tilt');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(value));
  el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
 },value);
 const settle=async()=>{
  await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:240000});
  await page.waitForTimeout(4000);
 };
 const shot=async name=>{await settle();await page.locator('.terrain-stage').screenshot({path:out+'/'+name+'.png',timeout:180000});console.log(name);};
 for(const scene of ['Mountain range','Clay hills']){
  await select('Scene',scene);
  for(const mode of ['original','continuous','connected']){
   await select('Formation renderer',mode);
   await shot(scene.toLowerCase().replaceAll(' ','-')+'-'+mode+'-strategic');
  }
  await tilt(68);
  for(const mode of ['original','connected']){
   await select('Formation renderer',mode);
   await shot(scene.toLowerCase().replaceAll(' ','-')+'-'+mode+'-low-angle');
  }
  await tilt(48);
 }
 for(const scene of ['Single mountain hex','Two mountain hexes','Three mountain hexes','Mountain to clay','Classic board']){
  await select('Scene',scene);await settle();
  checks.push({scene,canvas:await page.locator('.world-view canvas').count()});console.log(scene);
 }
 writeFileSync(out+'/checks.json',JSON.stringify({checks,errors},null,2));
 if(errors.length)process.exitCode=1;
}finally{await browser.close();}
