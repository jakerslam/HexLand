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
   const target=ui.getByRole('combobox',{name:'Target'});
   await target.click();
   const option=ui.getByRole('option',{name:'Location 1',exact:true});
   await option.click();
   assert.match(await target.innerText(),/Location 1/);
   await ui.getByRole('button',{name:/Place (settlement|harbor)/i}).click();
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
}
void main();
