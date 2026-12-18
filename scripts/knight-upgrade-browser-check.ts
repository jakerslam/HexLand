import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import assert from 'node:assert/strict';

async function main(){
 const game=createGame({seed:50123,ruleset:'citiesKnights',players:[{name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 game.phase='playing';game.turnStep='actions';game.activePlayerIndex=0;
 const node=Object.values(game.world.nodes).find(n=>n.buildable)!;
 game.citiesKnights!.knights.test={id:'test',ownerId:'p1',nodeId:node.id,strength:1,active:false,createdTurn:0};
 game.players[0]!.resources.wheat=1;game.players[0]!.resources.ore=0;game.players[0]!.resources.wool=0;
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1200,height:800},isMobile:mobile,hasTouch:mobile});
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({game})=>{
    localStorage.setItem('hexlands-save',JSON.stringify(game));
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
   },{game});
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
   const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Load Game'}).click();await ui.getByRole('button',{name:'Load',exact:true}).click();
   await ui.getByRole('button',{name:'Build',exact:true}).click();
   const card=ui.getByRole('button',{name:/^Knights/});
   await card.getByText('Activate knight').waitFor();await card.click();
   const dialog=ui.getByRole('dialog',{name:'Knights'});
   await dialog.waitFor();
   assert.equal(await dialog.getByRole('button',{name:'Activate knight'}).isEnabled(),true);
   await dialog.getByRole('button',{name:'Activate knight'}).click();
   await dialog.waitFor({state:'hidden'});
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close();}
}
void main();
