import {chromium} from 'playwright';
import assert from 'node:assert/strict';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
   await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,soundEffects:false,music:false,graphicsQuality:'low'})));
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4188/');
   const ui=mobile&&await page.locator('#hexland-landscape-viewport').count()?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'New Game'}).click();
   await ui.getByRole('button',{name:/^Explorers & Pirates/}).click();
   await ui.getByRole('button',{name:/Start Game/}).click();
   await ui.getByRole('button',{name:'Choose location'}).click({timeout:60000});
   await ui.getByRole('combobox',{name:'Target'}).click();
   await ui.getByRole('option').nth(1).click();
   // A page lifecycle event can arrive before the autosave debounce expires.
   await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
   if(mobile&&await page.locator('#hexland-landscape-viewport').count())
    await page.frameLocator('#hexland-landscape-viewport').locator('body').evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
   const read=()=>page.evaluate(()=>new Promise<number>((resolve,reject)=>{
    const open=indexedDB.open('hexlands-games',1);
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
     const db=open.result,tx=db.transaction('saves','readonly'),get=tx.objectStore('saves').getAll();
     get.onsuccess=()=>resolve(Math.max(-1,...get.result.map((s:{expeditionReplay?:{commands:unknown[]}})=>s.expeditionReplay?.commands.length??-1)));
     get.onerror=()=>reject(get.error);
    };
   }));
   await page.waitForFunction(async()=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('hexlands-games',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    return new Promise<boolean>(resolve=>{const r=db.transaction('saves').objectStore('saves').getAll();r.onsuccess=()=>resolve(r.result.some(s=>(s.expeditionReplay?.commands.length??0)>0));});
   },{},{timeout:10000});
   assert.ok(await read()>0);
   await page.reload();
   await ui.getByRole('button',{name:'Load Game',exact:true}).click();
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   await ui.locator('.topbar').waitFor({timeout:60000});
   await page.close();
  }
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
