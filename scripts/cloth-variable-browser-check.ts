import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import {mkdirSync} from 'node:fs';

async function main(){
const game=createGame({seed:19,ruleset:'seafarers',seafarersPreset:'cloth',clothSetup:'variable'});
const browser=await chromium.launch({headless:true});
const output='docs/evidence/cloth-variable';
mkdirSync(output,{recursive:true});
try{
 for(const [name,viewport,mobile] of [['desktop',{width:1280,height:800},false],['mobile',{width:844,height:390},true]] as const){
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
  await page.addInitScript(({game})=>{
   localStorage.setItem('hexlands-save',JSON.stringify(game));
   localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false}));
  },{game});
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
  const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
  await ui.getByRole('button',{name:'Load Game'}).click();
  await ui.getByRole('button',{name:'Load',exact:true}).click();
  await ui.getByRole('dialog',{name:'Place the robber'}).waitFor({timeout:30000});
  await page.screenshot({path:`${output}/${name}.png`});
  await ui.getByRole('button',{name:/Choose .* hex/}).first().click();
  await ui.getByRole('dialog',{name:'Place the robber'}).waitFor({state:'hidden'});
  console.log(name,'choice accepted');
  await page.close();
 }
}finally{await browser.close();}

}
void main();
