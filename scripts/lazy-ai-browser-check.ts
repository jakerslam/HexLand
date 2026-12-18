import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import assert from 'node:assert/strict';

async function main(){
 const game=createGame({seed:8172,players:['A','B','C'].map(name=>({name,controller:'ai' as const}))});
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1100,height:760}});
  const errors:string[]=[],requests:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(new URL(r.url()).pathname));
  await page.addInitScript(({game})=>{
   localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false,aiTurnSpeed:'fast'}));
   const request=indexedDB.open('hexlands-games',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('saves',{keyPath:'id'});
   request.onsuccess=()=>request.result.transaction('saves','readwrite').objectStore('saves').put({id:'lazy-ai',name:'AI check',updatedAt:1,game});
  },{game});
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4189/');
  await page.getByRole('button',{name:'Load Game',exact:true}).waitFor({timeout:90000});
  assert.equal(requests.some(path=>/\/bundles\/src-[^/]+\.js$/.test(path)),false,'AI should stay unloaded at the menu');
  await page.getByRole('button',{name:'Load Game',exact:true}).click();
  await page.getByRole('button',{name:'Load',exact:true}).click();
  const step=page.getByRole('button',{name:'Step action',exact:true});
  await step.waitFor({timeout:90000});
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await step.waitFor();assert.equal(await step.isEnabled(),true);
  await step.click();
  await page.waitForFunction(()=>{try{return JSON.parse(localStorage.getItem('hexlands-save')??'{}').events?.some((e:{type:string})=>e.type==='SettlementConstructed');}catch{return false;}},null,{timeout:60000});
  assert.ok(requests.some(path=>/\/bundles\/src-[^/]+\.js$/.test(path)),'AI chunk should load for gameplay');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
void main();
