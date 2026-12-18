import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

async function main(){
 const game=createGame({seed:89,ruleset:'seafarers',seafarersPreset:'newWorld',newWorldPortSetup:'players',
  players:['A','B','C'].map(name=>({name,controller:'human'}))});
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const out=process.env.HEX_EVIDENCE_DIR??'docs/evidence/new-world-ports';mkdirSync(out,{recursive:true});
 try{
  for(const [name,viewport,mobile] of [['desktop',{width:1200,height:800},false],['mobile',{width:844,height:390},true]] as const){
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile}),errors:string[]=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({game})=>{
    localStorage.setItem('hexlands-save',JSON.stringify(game));
    localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
   },{game});
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
   const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'Load Game'}).click();
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   const dialog=ui.getByRole('dialog',{name:'Place a port'});
   await dialog.waitFor({timeout:60000});
   await page.screenshot({path:out+'/'+name+'.png'});
   await dialog.getByRole('combobox',{name:'Coastal edge'}).click();
   await dialog.getByRole('option').nth(1).click();
   await dialog.getByRole('button',{name:/^Place .+ port$/}).click();
   await dialog.getByText(/^B · Place the/).waitFor();
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
}
void main();
