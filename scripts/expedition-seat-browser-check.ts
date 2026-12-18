import {chromium} from 'playwright';
import assert from 'node:assert/strict';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,soundEffects:false,music:false,graphicsQuality:'low'})));
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
  await page.getByRole('button',{name:'New Game'}).click();
  await page.getByRole('combobox',{name:'Game mode'}).click();
  await page.getByRole('option',{name:/^Explorers & Pirates/}).click();
  const second=page.getByRole('switch',{name:/Player 2:/});
  assert.equal(await second.getAttribute('aria-checked'),'false');
  await second.click();
  assert.equal(await second.getAttribute('aria-checked'),'true');
  await page.getByRole('button',{name:/Start Game/}).click();
  await page.getByRole('button',{name:'Choose location'}).click();
  const place=page.getByRole('button',{name:/^Place (settlement|harbor|ship|road)$/i});
  let sawSecond=false;
  for(let i=0;i<16;i++){
   await place.waitFor({timeout:60000});
   const state=await page.evaluate(()=>new Promise<any>((resolve,reject)=>{
    const request=indexedDB.open('hexlands-games',1);
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{const get=request.result.transaction('saves').objectStore('saves').getAll();
     get.onsuccess=()=>resolve(get.result[0]?.expedition);get.onerror=()=>reject(get.error);};
   }));
   if(state?.activePlayerId==='p2')sawSecond=true;
   await page.getByRole('combobox',{name:'Target'}).click();
   await page.getByRole('option').nth(1).click();
   await place.click();
   await page.waitForTimeout(450);
   if(await page.getByRole('button',{name:'Roll dice',exact:true}).isVisible())break;
  }
  assert.ok(sawSecond,'Second human should receive a setup turn');
  await page.getByRole('button',{name:'Save game',exact:true}).click();
  await page.getByText('Game saved.',{exact:true}).waitFor();
  const profile=await page.evaluate(()=>new Promise<any>((resolve,reject)=>{
   const request=indexedDB.open('hexlands-games',1);request.onerror=()=>reject(request.error);
   request.onsuccess=()=>{const get=request.result.transaction('saves').objectStore('saves').getAll();
    get.onsuccess=()=>resolve(get.result[0]?.expeditionProfiles);};
  }));
  assert.equal(profile[1].controller,'human');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
void main();
