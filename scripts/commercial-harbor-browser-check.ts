import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import assert from 'node:assert/strict';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const game=createGame({seed:12,ruleset:'citiesKnights',players:[{name:'You',controller:'human'},{name:'Other',controller:'human'},{name:'Third',controller:'ai'}]});
 game.phase='playing';game.turnStep='actions';
 const ck=game.citiesKnights!,deck=ck.decks.trade;
 const card=deck.splice(deck.findIndex(c=>c.type==='commercialHarbor'),1)[0]!;
 ck.hands.p1!.push(card);ck.commodities.p2!.paper=1;ck.commodityBank.paper--;
 game.players[0]!.resources.wood=2;
 try{
  for(const [viewport,mobile] of [[{width:1280,height:800},false],[{width:844,height:390},true]] as const){
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({game})=>{
    localStorage.setItem('hexlands-save',JSON.stringify(game));
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false,worldLighting:'fixed'}));
   },{game});
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4188/');
   const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Load Game'}).click();
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   await ui.getByRole('button',{name:'Open commodities and city development'}).click();
   await ui.getByRole('button',{name:'Cards',exact:true}).click();
   await ui.getByRole('button',{name:/Commercial Harbor/}).click();
   await ui.getByRole('combobox').selectOption({label:'Activate for this turn'});
   await ui.getByRole('button',{name:'Play card'}).click();
   await ui.getByText('Offer one resource to each opponent, once per opponent this turn.').waitFor();
   await ui.getByLabel('Commercial Harbor player',{exact:true}).selectOption('p2');
   await ui.getByRole('button',{name:'Offer resource'}).click();
   await ui.getByRole('button',{name:'Paper',exact:true}).waitFor();
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
}
void main();
