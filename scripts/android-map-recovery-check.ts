import {chromium} from 'playwright';
import assert from 'node:assert/strict';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const context=await browser.newContext({
  viewport:{width:844,height:390},deviceScaleFactor:3,isMobile:true,hasTouch:true,
  userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
 });
 const page=await context.newPage(),errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({
  staticMenu:true,soundEffects:false,music:false,graphicsQuality:'high',worldLighting:'fixed'
 })));
 try{
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:47839/');
  await page.getByRole('button',{name:'New Game'}).click({timeout:90000});
  await page.getByRole('button',{name:/^Classic/}).click();
  await page.getByRole('button',{name:/Start Game/}).click();
  await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:120000});
  const lost=await page.locator('.world-view canvas').evaluate((canvas:HTMLCanvasElement)=>{
   const gl=canvas.getContext('webgl2'),extension=gl?.getExtension('WEBGL_lose_context');
   if(!extension)return false;
   extension.loseContext();return true;
  });
  assert.ok(lost,'WebGL context loss extension unavailable');
  await page.getByRole('button',{name:'Restore map'}).click({timeout:30000});
  await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:120000});
  assert.deepEqual(errors,[]);
  console.log('Android landscape emulation recovered from simulated WebGL context loss.');
  await page.close();
  const blockedContext=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  const blocked=await blockedContext.newPage();
  await blocked.addInitScript(`
   localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,soundEffects:false,music:false,graphicsQuality:'high',worldLighting:'fixed'}));
   const original=HTMLCanvasElement.prototype.getContext;
   let allow=false;
   window.allowTestWebGL=()=>{allow=true;};
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    if(type.startsWith('webgl')&&!allow)return null;
    return Reflect.apply(original,this,[type,...args]);
   };
  `);
  try{
   await blocked.goto(process.env.HEX_URL??'http://127.0.0.1:47839/');
   await blocked.getByRole('button',{name:'New Game'}).click({timeout:90000});
   await blocked.getByRole('button',{name:/^Classic/}).click();
   await blocked.getByRole('button',{name:/Start Game/}).click();
   await blocked.getByRole('button',{name:'Retry with low graphics'}).waitFor({timeout:90000});
   await blocked.evaluate(()=>((window as unknown as {allowTestWebGL:()=>void}).allowTestWebGL)());
   await blocked.getByRole('button',{name:'Retry with low graphics'}).click();
   await blocked.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:120000});
   console.log('Loading curtain offered recovery and retry succeeded.');
  }catch(error){console.error('Blocked page:',(await blocked.locator('body').innerText()).slice(-1500));throw error;}
  finally{await blockedContext.close();}
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
