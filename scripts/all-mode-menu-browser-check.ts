import {chromium} from 'playwright';
import assert from 'node:assert/strict';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,soundEffects:false,music:false,graphicsQuality:'low'})));
   for(const title of ['Classic','Seafarers','Cities & Knights','Traders & Barbarians','Explorers & Pirates']){
    await page.goto(process.env.HEX_URL??'http://127.0.0.1:4298/');
    const ui=mobile&&await page.locator('#hexland-landscape-viewport').count()?page.frameLocator('#hexland-landscape-viewport'):page;
    await ui.getByRole('button',{name:'New Game'}).click();
    const group=ui.getByRole('group',{name:'Game modes'});
    assert.equal(await group.getByRole('button').count(),5);
    assert.equal(await group.getByRole('button',{name:/^Classic/}).getAttribute('aria-pressed'),'true');
    const tile=group.getByRole('button',{name:new RegExp('^'+title)});
    await tile.click();assert.equal(await tile.getAttribute('aria-pressed'),'true');
    await ui.getByRole('button',{name:/Start Game/}).click();
    await ui.locator('.topbar .resource').first().waitFor({timeout:60000});
    for(const resource of ['wood','brick','ore','wheat','wool'])
     assert.equal(await ui.locator('.topbar [data-resource-hud="'+resource+'"]').count(),1);
    await ui.getByRole('button',{name:'Settings',exact:true}).waitFor();
   }
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close();}
}
void main().catch(e=>{console.error(e);process.exitCode=1;});
