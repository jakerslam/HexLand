import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import assert from 'node:assert/strict';

async function main(){
 const game=createGame({seed:8172,players:[{name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1100,height:760}});
  const requests:string[]=[],errors:string[]=[];
  page.on('request',r=>requests.push(new URL(r.url()).pathname));page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({game})=>{
   localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
   const request=indexedDB.open('hexlands-games',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('saves',{keyPath:'id'});
   request.onsuccess=()=>request.result.transaction('saves','readwrite').objectStore('saves').put({id:'lazy-world',name:'World check',updatedAt:1,game});
  },{game});
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4196/');
  await page.getByRole('button',{name:'Load Game',exact:true}).waitFor({timeout:90000});
  const menuProfile=await page.evaluate(()=>({timeMs:performance.now(),resources:performance.getEntriesByType('resource').map(entry=>({name:new URL(entry.name).pathname,bytes:(entry as PerformanceResourceTiming).transferSize}))}));
  if(process.env.HEX_PROFILE_LOADING==='1')console.log(JSON.stringify({staticMenu:menuProfile}));
  assert.equal(requests.some(path=>/\/bundles\/three-[^/]+\.js$/.test(path)),false,'Static menu must not load Three.js');
  await page.getByRole('button',{name:'Load Game',exact:true}).click();
  await page.getByRole('button',{name:'Load',exact:true}).click();
  await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:90000});
  assert.ok(requests.some(path=>/\/bundles\/three-[^/]+\.js$/.test(path)),'Gameplay must load Three.js');
  await page.getByRole('button',{name:'Build',exact:true}).click();
  await page.getByRole('button',{name:/Build Road/i}).waitFor({timeout:90000});
  assert.deepEqual(errors,[]);
  const animated=await browser.newPage({viewport:{width:1100,height:760}});
  await animated.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:false,graphicsQuality:'low',soundEffects:false,music:false})));
  await animated.goto(process.env.HEX_URL??'http://127.0.0.1:4196/');
  await animated.locator('.menu-showcase .world-view:not(.world-view--loading) canvas').waitFor({timeout:90000});
  await animated.getByRole('button',{name:'New Game',exact:true}).click();
  await animated.close();
 }finally{await browser.close();}
}
void main();
