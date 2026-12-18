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
   const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'New Game'}).click();
   await ui.getByRole('combobox',{name:'Game mode'}).click();
   await ui.getByRole('option',{name:/^Explorers & Pirates/}).click();
   await ui.getByRole('button',{name:/Start Game/}).click();
   await ui.getByRole('button',{name:'Choose location'}).click();
   const target=ui.getByRole('combobox',{name:'Target'});
   await target.click();
   const option=ui.getByRole('option',{name:'Location 1',exact:true});
   await option.click();
   assert.match(await target.innerText(),/Location 1/);
   await ui.getByRole('button',{name:'Hide actions'}).click();
   await ui.getByRole('button',{name:'Cancel',exact:true}).click();
   await ui.getByRole('button',{name:'Choose location'}).click();
   await target.click();await ui.getByRole('option',{name:'Location 1',exact:true}).click();
   await ui.getByRole('button',{name:/Place (settlement|harbor)/i}).click();
   for(let i=0;i<8;i++){
    console.log('setup',mobile,i);
    const roll=ui.getByRole('button',{name:'Roll dice',exact:true});
    if(await roll.isVisible())break;
    await ui.locator('.expedition-hud').getByText(/Your turn ·/).waitFor({timeout:60000});
    const place=ui.getByRole('button',{name:/^Place (settlement|harbor|ship|road|settler|crew)$/i});
    if(!(await place.isVisible())){await roll.waitFor();break;}
    await ui.getByRole('combobox',{name:'Target'}).click();
    await ui.getByRole('option').nth(1).click();
    await place.click();console.log('placed',mobile,i);
    await page.waitForTimeout(350);
   }
   const roll=ui.getByRole('button',{name:'Roll dice',exact:true});
   await roll.waitFor({timeout:60000});
   await roll.click();
   await roll.waitFor({state:'hidden',timeout:15000});
   const actions=ui.locator('.exploration-controls');
   if(!(await actions.isVisible()))await ui.getByRole('button',{name:'Show actions'}).click();
   await ui.getByRole('button',{name:'Save game',exact:true}).click();
   await ui.getByText('Game saved.',{exact:true}).waitFor();
   const phase=await ui.locator('.expedition-hud span').innerText();
   await page.reload();
   await ui.getByRole('button',{name:'Load Game',exact:true}).click();
   await ui.getByRole('button',{name:'Load',exact:true}).click();
   await ui.locator('.expedition-hud').waitFor({timeout:60000});
   assert.equal(await ui.locator('.expedition-hud span').innerText(),phase);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
}
void main();
