import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const out=process.env.HEX_EVIDENCE_DIR??'docs/evidence';mkdirSync(out,{recursive:true});
 const game=createGame({seed:50123,ruleset:'citiesKnights',players:[{name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 game.phase='playing';game.turnStep='actions';game.activePlayerIndex=0;
 const node=Object.values(game.world.nodes).find(n=>n.type==='vertex'&&n.buildable)!;
 game.structures[node.id]={id:'s:'+node.id,nodeId:node.id,ownerId:'p1',level:2};
 game.citiesKnights!.commodities.p1!.cloth=5;game.citiesKnights!.commodityBank.cloth-=5;
 try{
  for(const [name,viewport,mobile] of [['desktop',{width:1280,height:800},false],['mobile',{width:844,height:390},true]] as const){
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({game})=>{
    localStorage.setItem('hexlands-save',JSON.stringify(game));
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false,worldLighting:'fixed'}));
   },{game});
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
   const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Load Game'}).click();
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   await ui.getByRole('button',{name:'Build',exact:true}).click();
   await ui.getByRole('button',{name:'Trade development'}).waitFor();
   await ui.getByRole('button',{name:'Trade development'}).scrollIntoViewIfNeeded();
   await page.screenshot({path:out+'/ck-build-'+name+'.png'});
   await ui.getByRole('button',{name:'Trade development'}).click();
   await ui.getByRole('dialog',{name:'Trade development'}).waitFor();
   assert.equal(await ui.getByText('Current benefits').count(),1);
   assert.equal(await ui.getByText('After upgrade').count(),1);
   const size=await (mobile?page.frames()[1]!:page).evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);assert.equal(size[0],size[1]);
   await page.screenshot({path:out+'/ck-upgrade-'+name+'.png'});
   await ui.getByRole('button',{name:'Upgrade to Market'}).click();
   await ui.getByRole('button',{name:'Build',exact:true}).click();
   const trade=ui.getByRole('button',{name:'Trade development'});
   await trade.waitFor();
   assert.match(await trade.innerText(),/Market[\s\S]*Lv 1[\s\S]*Trading House/);
   await trade.click();
   await ui.getByRole('button',{name:'Upgrade to Trading House'}).waitFor();
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
}
void main();
