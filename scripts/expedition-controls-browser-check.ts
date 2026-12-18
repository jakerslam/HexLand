import {chromium} from 'playwright';
import assert from 'node:assert/strict';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const [viewport,mobile] of [[{width:1280,height:800},false],[{width:844,height:390},true]] as const){
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,soundEffects:false,music:false,graphicsQuality:'low'})));
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
   const ui=mobile&&await page.locator('#hexland-landscape-viewport').count()?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'New Game'}).click();
      await ui.getByRole('button',{name:/^Explorers & Pirates/}).click();
   await ui.getByRole('button',{name:/Start Game/}).click();
   for(let i=0;i<16;i++){
    console.log('setup',mobile,i);
    const roll=ui.getByRole('button',{name:/^Roll dice/});
    if(await roll.getAttribute('aria-disabled')==='false')break;
    await ui.locator('.turn').getByText(/YOUR TURN/).waitFor({timeout:60000});
    const choose=ui.getByRole('button',{name:'Choose location'});
    await choose.waitFor({timeout:60000});await choose.click();
    await ui.getByRole('combobox',{name:'Target'}).click();
    await ui.getByRole('option').nth(1).click();
    console.log('placed',mobile,i);
    await page.waitForTimeout(350);
   }
   const roll=ui.getByRole('button',{name:/^Roll dice/});
   await roll.waitFor({timeout:60000});
   await roll.click();
   assert.equal(await roll.getAttribute('aria-disabled'),'true');
   assert.ok(await ui.locator('[data-resource-hud="gold"]').isVisible());
   const actions=ui.locator('.exploration-controls');
   if(!(await actions.isVisible()))await ui.getByRole('button',{name:'Actions'}).click();
   await ui.getByRole('button',{name:'Save game',exact:true}).click();
   await ui.getByText('Game saved.',{exact:true}).waitFor();
   const phase=await ui.locator('.turn').innerText();
   await page.reload();
   await ui.getByRole('button',{name:'Load Game',exact:true}).click();
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   await ui.locator('.topbar').waitFor({timeout:60000});
   assert.equal(await ui.locator('.turn').innerText(),phase);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
}
void main();
