import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const output='docs/evidence/council-anchors';
 await mkdir(output,{recursive:true});
 try{
  for(const [name,viewport,mobile] of [
   ['desktop',{width:1280,height:800},false],['mobile',{width:844,height:390},true]
  ] as const){
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
   await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,soundEffects:false,music:false,graphicsQuality:'low'})));
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4195/');
   const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'New Game'}).click();
   await ui.getByRole('combobox',{name:'Game mode'}).click();
   await ui.getByRole('option',{name:/^Explorers & Pirates/}).click();
   await ui.getByRole('combobox',{name:'Explorers & Pirates scenario'}).click();
   await ui.getByRole('option',{name:'Fish for Catan'}).click();
   await ui.getByRole('button',{name:/Start Game/}).click();
   const anchors=ui.getByRole('img',{name:'Council delivery anchor'});
   await anchors.first().waitFor({state:'attached',timeout:60000});
   assert.equal(await anchors.count(),2);
   await page.waitForTimeout(1500);
   await page.screenshot({path:output+'/'+name+'.png'});
   await page.close();
  }
 }finally{await browser.close();}
}
void main();
