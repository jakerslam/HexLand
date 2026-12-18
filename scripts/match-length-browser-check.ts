import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const out=process.env.HEX_EVIDENCE_DIR??'docs/evidence/match-length';
 mkdirSync(out,{recursive:true});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,music:false,soundEffects:false,graphicsQuality:'low'})));
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4188/');
   const ui=mobile&&await page.locator('#hexland-landscape-viewport').count()?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'New Game'}).click();
   const duration=ui.locator('.game-mode-duration');
   await duration.getByText(/AI tests/).waitFor();
   assert.match(await duration.innerText(),/3–5 minutes per round/);
   await page.screenshot({path:out+'/'+(mobile?'mobile':'desktop')+'.png'});
   for(const mode of ['Seafarers','Cities & Knights','Traders & Barbarians','Explorers & Pirates']){
    await ui.getByRole('button',{name:new RegExp('^'+mode)}).click();
    await duration.getByText(/AI tests/).waitFor();
    assert.match(await duration.innerText(),/min estimated/);
   }
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
