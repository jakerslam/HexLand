import {chromium} from 'playwright';
import assert from 'node:assert/strict';

async function main(){
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
  await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,soundEffects:false,music:false,graphicsQuality:'low'})));
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4195/');
  await page.waitForFunction(()=>!!document.querySelector('#hexland-landscape-viewport')||Array.from(document.querySelectorAll('button')).some(button=>button.textContent?.trim()==='Settings'));
  const framed=await page.locator('#hexland-landscape-viewport').count()>0;
  const ui=framed?page.frameLocator('#hexland-landscape-viewport'):page;
  await ui.getByRole('button',{name:'Settings',exact:true}).click();
  const save=ui.getByRole('button',{name:'Save',exact:true});
  await save.focus();await save.press('Tab');
  assert.equal(await ui.getByRole('button',{name:'Close settings'}).evaluate(el=>el===document.activeElement),true);
  await ui.getByRole('button',{name:'Close settings'}).press('Escape');
  await ui.getByRole('dialog',{name:'Settings'}).waitFor({state:'hidden'});
  await ui.getByRole('button',{name:'Settings',exact:true}).click();
  const hints=ui.getByRole('checkbox',{name:/Contextual hints/i});
  assert.equal(await hints.isChecked(),true);
  await hints.uncheck();
  await ui.getByRole('button',{name:'Save',exact:true}).click();
  await ui.getByRole('button',{name:'New Game'}).click();
  await ui.getByRole('button',{name:/^Classic/}).click();
  await ui.getByRole('button',{name:/Start Game/}).click();
  await ui.getByText(/Choose an empty intersection for your settlement/).waitFor({timeout:60000});
  await ui.getByRole('button',{name:'Settings',exact:true}).click();
  await ui.getByRole('dialog',{name:'Settings'}).waitFor();
  const savedHints=ui.getByRole('checkbox',{name:/Contextual hints/i});
  for(let attempt=0;attempt<20&&await savedHints.isChecked();attempt++)await page.waitForTimeout(100);
  assert.equal(await savedHints.isChecked(),false);
  await page.close();
 }
}finally{await browser.close();}

}
void main().catch(error=>{console.error(error);process.exitCode=1;});
