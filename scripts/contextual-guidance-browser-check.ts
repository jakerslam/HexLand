import {chromium} from 'playwright';
import assert from 'node:assert/strict';

async function main(){
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
  await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,soundEffects:false,music:false,graphicsQuality:'low'})));
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4195/');
  const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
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
  assert.equal(await ui.getByRole('checkbox',{name:/Contextual hints/i}).isChecked(),false);
  await page.close();
 }
}finally{await browser.close();}

}
void main().catch(error=>{console.error(error);process.exitCode=1;});
