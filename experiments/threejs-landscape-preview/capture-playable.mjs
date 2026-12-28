import {chromium} from 'playwright';import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const out=resolve(process.env.HEX_CAPTURE_OUT??'/tmp/hexland-playable-landscape');mkdirSync(out,{recursive:true});
const [seed='123',flag='0',tag='a',view='strategic']=process.argv.slice(2);const kind='still';const fixture=JSON.parse(readFileSync(resolve(out,'fixture-'+seed+'.json'),'utf8'));
const config={staticMenu:true,graphicsQuality:'low',waterQuality:'low',adaptiveResolution:false,soundEffects:false,music:false,ambienceEnabled:false,worldLighting:'fixed',paintover:true,environment:{lightingScene:'midday',weatherMode:'clear',dynamicSun:false,dynamicWind:false,reducedMotion:kind==='still'}};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH??'/tmp/chromium',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--in-process-gpu','--no-zygote','--no-sandbox','--disable-dev-shm-usage']});
const errors=[],timings=[];try{
 const mobile=view==='mobile';const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:800,height:600},deviceScaleFactor:mobile?1:.75,isMobile:mobile,hasTouch:mobile,reducedMotion:kind==='still'?'reduce':'no-preference'});
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')console.log('console error',m.text().slice(0,180));});
 await page.addInitScript(({game,config,kind})=>{
  localStorage.setItem('hexlands-save',JSON.stringify(game));localStorage.setItem('hexlands-settings',JSON.stringify(config));
  if(kind==='still'){
   // Slow the presentation loop from startup, avoiding a continuous SwiftShader queue.
   // Preserve the rendered canvas until the explicit still readback. No geometry/material changes.
   const native=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,options){return native.call(this,type,/^webgl/.test(type)?{...options,preserveDrawingBuffer:true}:options)};
   const rAF=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window);
   const callbacks=new Map();let sequence=0;
   window.__holdHexFrames=false;
   window.requestAnimationFrame=(cb)=>{const id=++sequence;const t=setTimeout(()=>{if(window.__holdHexFrames){callbacks.delete(id);return;}const n=rAF(time=>{callbacks.delete(id);if(!window.__holdHexFrames)cb(time)});callbacks.set(id,{n});},600);callbacks.set(id,{t});return id};
   window.cancelAnimationFrame=(id)=>{const item=callbacks.get(id);if(item?.t)clearTimeout(item.t);if(item?.n)cancel(item.n);callbacks.delete(id)};
  }
 },{game:fixture.game,config,kind});
 const t=Date.now();await page.goto((process.env.HEXLAND_URL??'http://127.0.0.1:4180/')+'?boardProbe&landscapeBlendPreview='+flag,{waitUntil:'domcontentloaded',timeout:60000});console.log('goto',Date.now()-t);
 await page.getByRole('button',{name:'Load Game'}).click({timeout:60000});await page.getByRole('button',{name:'Load',exact:true}).first().click({timeout:60000});console.log('load clicked');
 const canvas=page.locator('.world-view:not(.world-view--loading) canvas');
 await canvas.waitFor({timeout:120000}); console.log('ready',Date.now()-t);
 await page.locator('.cloud-transition').waitFor({state:'hidden',timeout:30000}).catch(()=>{});
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('hexlands-save')));
 const sha=(g)=>createHash('sha256').update(JSON.stringify(g)).digest('hex');
 const state=await read();console.log('state',state.seed,state.round,state.turnStep,sha(state.world),sha(state));
 if(kind==='still'){
  if(view==='close'){await page.keyboard.press('+');await page.keyboard.press('+');await page.waitForTimeout(800);}
  await page.waitForTimeout(1600);
  const stats=await page.locator('.renderer-diagnostics').innerText({timeout:10000}).catch(()=>null);console.log('stats',stats);
  await page.evaluate(()=>{window.__holdHexFrames=true;});console.log('hold');
  const image=await canvas.evaluate(c=>({width:c.width,height:c.height,data:c.toDataURL('image/png')})); console.log('captured',image.width,image.height,image.data.length);
  const bytes=Buffer.from(image.data.split(',')[1],'base64');writeFileSync(resolve(out,tag+'.png'),bytes);
  writeFileSync(resolve(out,tag+'.json'),JSON.stringify({seed,flag,tag,view,stats,width:image.width,height:image.height,stateHash:sha(state),worldHash:sha(state.world),imageHash:createHash('sha256').update(bytes).digest('hex'),errors},null,2));
 }
}finally{await browser.close()}
