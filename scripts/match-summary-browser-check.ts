import {chromium} from 'playwright';
import {createGame,victoryTargetForPlayer} from '@hexlands/engine';
import assert from 'node:assert/strict';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const mobile of [false,true]){
   const game=createGame({seed:82,ruleset:'citiesKnights',players:[{name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
   // Synthetic end-of-match fixture for inspecting the results interface.
   game.phase='playing';game.turnStep='actions';game.activePlayerIndex=0;
   game.players[0]!.victoryPoints=victoryTargetForPlayer(game,'p1');
   game.citiesKnights!.improvements.p1={trade:4,politics:2,science:3};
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
   await ui.getByRole('button',{name:'Next',exact:true}).click();
   const summary=ui.getByRole('region',{name:'Winner statistics'});
   await summary.waitFor();
   assert.equal(await summary.getByText('Level 4',{exact:true}).count(),1);
   assert.equal(await summary.getByText('Level 3',{exact:true}).count(),1);
   assert.equal(await summary.getByText('Largest army',{exact:true}).count(),0);
   await page.close();
  }
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
