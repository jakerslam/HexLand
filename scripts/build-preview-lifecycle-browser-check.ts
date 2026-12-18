import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import assert from 'node:assert/strict';

async function main(){
 const game=createGame({seed:50123,ruleset:'citiesKnights',players:[
  {name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}
 ]});
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
   await page.addInitScript(({game})=>{
    localStorage.setItem('hexlands-save',JSON.stringify(game));
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
   },{game});
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4195/');
   const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Load Game'}).click();
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   const previews=ui.locator('.build-drawer .model-viewport, .build-drawer .building-model-preview-road');
   assert.equal(await previews.count(),0);
   for(let i=0;i<3;i++){
    await ui.getByRole('button',{name:'Build',exact:true}).click();
    await ui.getByRole('button',{name:'Trade development'}).waitFor();
    assert.ok(await previews.count()>=3);
    await ui.getByRole('button',{name:'Close build menu'}).last().click();
    assert.equal(await previews.count(),0);
   }
   await page.close();
  }
 }finally{await browser.close();}
}
void main();
