import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';

const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const errors=[],steps=[];
page.on('pageerror',error=>errors.push(error.message));
await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:true,music:false,ambienceEnabled:false,autoRoll:false})));
try{
 await page.goto((process.env.HEX_URL??'http://127.0.0.1:4188/')+'?boardProbe=1');
 await page.getByRole('button',{name:'New Game',exact:true}).click({timeout:90000});
 await page.getByRole('button',{name:/Start Game/}).click({timeout:90000});
 const canvas=page.locator('.world-view canvas');await canvas.waitFor({timeout:120000});
 for(let index=0;index<2;index++){
  let target;
  for(let attempt=0;attempt<120&&!target;attempt++){
   target=await canvas.evaluate(element=>{
    const detail={targets:[]};element.dispatchEvent(new CustomEvent('hexland-board-probe',{detail}));
    return detail.targets.find(p=>p.x>10&&p.y>10&&p.x<innerWidth-10&&p.y<innerHeight-10&&document.elementFromPoint(p.x,p.y)===element);
   });
   if(!target)await page.waitForTimeout(500);
  }
  assert.ok(target,'Visible placement target');await page.touchscreen.tap(target.x,target.y);
  await page.waitForFunction(({id,index})=>{
   const game=JSON.parse(localStorage.getItem('hexlands-save')??'{}');
   return index?!!game.roads?.[id]:!!game.structures?.[id];
  },{id:target.id,index},{timeout:30000});
  steps.push(index?'road placed by touch':'settlement placed by touch');
 }
 const recovery=await canvas.evaluate(element=>{
  const gl=element.getContext('webgl2')??element.getContext('webgl');
  const extension=gl?.getExtension('WEBGL_lose_context');if(!extension)return false;
  window.testContextExtension=extension;extension.loseContext();return true;
 });
 assert.ok(recovery,'WebGL context loss extension available');
 await page.getByText('Map rendering was interrupted').waitFor({timeout:30000});
 await page.evaluate(()=>window.testContextExtension.restoreContext());
 await page.getByText('Map rendering was interrupted').waitFor({state:'hidden',timeout:60000});
 await page.locator('.world-view--loading').waitFor({state:'hidden',timeout:60000});
 steps.push('context restored');
 await page.getByRole('button',{name:'Home',exact:true}).click({timeout:60000});
 await page.getByRole('button',{name:'New Game',exact:true}).waitFor({timeout:60000});
 steps.push('home returned');assert.deepEqual(errors,[]);
}catch(error){errors.push(String(error));process.exitCode=1;}
finally{
 const dir='docs/assets/mobile-interaction-validation';mkdirSync(dir,{recursive:true});
 writeFileSync(dir+'/result.json',JSON.stringify({steps,errors},null,2)+'\n');await browser.close();
}
