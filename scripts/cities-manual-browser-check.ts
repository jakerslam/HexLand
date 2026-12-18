import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import {DEVELOPMENT_TRACKS,PROGRESS_DECKS,TRACK_INFO} from '@hexlands/content';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const game=createGame({seed:50123,ruleset:'citiesKnights',players:[{name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
   await page.addInitScript(({game})=>{
    localStorage.setItem('hexlands-save',JSON.stringify(game));
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
   },{game});
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4188/');
   const ui=mobile&&await page.locator('#hexland-landscape-viewport').count()?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Load Game'}).click();
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   await ui.locator('.cloud-transition').waitFor({state:'hidden',timeout:15000});
   await ui.getByRole('button',{name:'Open game manual'}).click();
   const dialog=ui.getByRole('dialog',{name:'Cities and Knights manual'});
   await dialog.waitFor();
   for(const track of DEVELOPMENT_TRACKS){
    const details=dialog.locator('details').filter({has:ui.getByText(TRACK_INFO[track].label+' cards',{exact:true})});
    const buildings=dialog.locator('details').filter({has:ui.getByText(TRACK_INFO[track].label+' buildings',{exact:true})});
    await buildings.locator('summary').click();
    assert.equal(await buildings.locator('li').count(),5);
    await details.locator('summary').click();
    if(track==='trade'&&process.env.HEX_MANUAL_EVIDENCE){
     const dir='docs/evidence/cities-manual';mkdirSync(dir,{recursive:true});
     await buildings.locator('summary').scrollIntoViewIfNeeded();
     await page.screenshot({path:dir+'/'+(mobile?'mobile':'desktop')+'.png'});
    }
    assert.equal(await details.locator('dt').count(),Object.keys(PROGRESS_DECKS[track]).length);
   }
   const close=dialog.getByRole('button',{name:'Close manual'});
   const closeBox=await close.boundingBox();
   assert.ok(closeBox && closeBox.y>=0,'Manual close remains visible after scrolling');
   const width=await dialog.evaluate(el=>[el.clientWidth,el.scrollWidth]);
   assert.equal(width[0],width[1]);
   await page.close();
  }
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
