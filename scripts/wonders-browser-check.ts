import {chromium} from 'playwright';
import {createGame,WONDER_SITES} from '@hexlands/engine';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const game=createGame({seed:42,ruleset:'seafarers',seafarersPreset:'officialWonders',players:[{name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 game.phase='playing';game.turnStep='actions';game.activePlayerIndex=0;
 const node=WONDER_SITES.greatWall[0];
 game.structures[node]={id:'s:'+node,nodeId:node,ownerId:'p1',level:1};
 const out=process.env.HEX_EVIDENCE_DIR??'docs/evidence';mkdirSync(out,{recursive:true});
 try{
  for(const [name,viewport,mobile] of [['desktop',{width:1280,height:800},false],['mobile',{width:844,height:390},true]] as const){
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});const errors:string[]=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({game})=>{
    localStorage.setItem('hexlands-save',JSON.stringify(game));
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
   },{game});
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
   const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Load Game'}).click();
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   await ui.getByRole('button',{name:'Build',exact:true}).click();
   await ui.getByRole('button',{name:'Wonders',exact:true}).click();
   const card=ui.locator('.wonder-card').filter({hasText:'Great Wall'});
   await card.getByRole('button',{name:'View stages'}).click();
   await ui.getByRole('button',{name:'Claim wonder'}).waitFor();
   await ui.getByText('Claiming reserves this wonder at no resource cost. Build its first stage afterward.').waitFor();
   await page.screenshot({path:out+'/wonders-claim-'+name+'.png'});
   await ui.getByRole('button',{name:'Claim wonder'}).click();
   await ui.getByRole('button',{name:'Build first stage'}).waitFor();
   await ui.getByText('Claimed site').waitFor();
   await ui.getByText('Next stage cost').waitFor();
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close();}
}
void main();
