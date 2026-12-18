import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

async function main(){
 const out=process.env.HEX_EVIDENCE_DIR??'docs/evidence/standard-mode-ui';mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const [name,viewport,mobile] of [['desktop',{width:1280,height:800},false],['mobile',{width:844,height:390},true]] as const){
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,soundEffects:false,music:false,graphicsQuality:'low'})));
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4195/');
   const ui=mobile&&await page.locator('#hexland-landscape-viewport').count()?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'New Game'}).click();
   for(const title of ['Classic','Seafarers','Cities & Knights','Traders & Barbarians','Explorers & Pirates']){
    const tile=ui.getByRole('button',{name:new RegExp('^'+title)});
    await tile.click();assert.equal(await tile.getAttribute('aria-pressed'),'true');
   }
   await page.screenshot({path:`${out}/tiles-${name}.png`});
   await ui.getByRole('button',{name:/Start Game/}).click();
   await ui.getByRole('button',{name:'Actions',exact:true}).waitFor({timeout:60000});
   await ui.locator('.topbar .resource').first().waitFor();
   for(const resource of ['wood','brick','ore','wheat','wool'])
     assert.equal(await ui.locator('.topbar [data-resource-hud="'+resource+'"]').count(),1);
   await ui.getByRole('button',{name:'Settings',exact:true}).waitFor();
   await page.screenshot({path:`${out}/hud-${name}.png`});
   await ui.getByRole('button',{name:'Actions',exact:true}).click();
   await ui.getByRole('complementary',{name:'Expedition actions'}).waitFor();
   await page.screenshot({path:`${out}/actions-${name}.png`});
   await ui.getByRole('button',{name:'Close actions',exact:true}).click();
   await ui.getByRole('button',{name:'Settings',exact:true}).click();
   await ui.getByRole('dialog',{name:'Settings'}).waitFor();
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
