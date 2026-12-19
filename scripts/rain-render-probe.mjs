import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
const out=process.env.RAIN_EVIDENCE??'/tmp/hex-rain-probe';
const modes={classic:'Classic',seafarers:'Seafarers',citiesKnights:'Cities & Knights',tradersBarbarians:'Traders & Barbarians',explorersPirates:'Explorers & Pirates'};
const mode=process.env.RAIN_MODE??'classic',weather=process.env.RAIN_WEATHER??'rainstorm',quality=process.env.RAIN_QUALITY??'low',mobile=process.env.RAIN_MOBILE==='1';
const forceShaderFailure=process.env.RAIN_FORCE_SHADER_FAILURE==='1';
const settings={staticMenu:true,music:false,soundEffects:false,graphicsQuality:quality,worldLighting:'fixed',environment:{weatherMode:weather}};
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:800},hasTouch:mobile,isMobile:mobile});
const errors=[],messages=[],failedResponses=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('response',r=>{if(r.status()>=400)failedResponses.push({status:r.status(),url:r.url()});});
page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')messages.push(m.text().slice(0,1800));});
await page.addInitScript(`
localStorage.setItem('hexlands-settings',JSON.stringify(${JSON.stringify(settings)}));
window.__rainProbe={shaders:[],links:[],glErrors:[],frames:[],draws:0,compiles:0,programs:0};
let last=0;function tick(t){if(last)window.__rainProbe.frames.push(t-last);last=t;requestAnimationFrame(tick)}requestAnimationFrame(tick);
for(const C of [WebGLRenderingContext,WebGL2RenderingContext]){
 const p=C.prototype,compile=p.compileShader,link=p.linkProgram;
 const source=p.shaderSource;
 p.shaderSource=function(s,code){return source.call(this,s,${forceShaderFailure}&&code.includes('uCloudData')?code+' invalid_rain_shader':code);};
 p.compileShader=function(s){compile.call(this,s);window.__rainProbe.compiles++;if(!this.getShaderParameter(s,this.COMPILE_STATUS))window.__rainProbe.shaders.push({log:this.getShaderInfoLog(s),source:this.getShaderSource(s)});};
 p.linkProgram=function(s){link.call(this,s);window.__rainProbe.programs++;if(!this.getProgramParameter(s,this.LINK_STATUS))window.__rainProbe.links.push(this.getProgramInfoLog(s));};
 for(const name of ['drawArrays','drawElements']){
  const draw=p[name];p[name]=function(...args){const result=draw.apply(this,args);const n=++window.__rainProbe.draws;if(n<5||n%250===0){const e=this.getError();if(e)window.__rainProbe.glErrors.push(e);}return result;};
 }
}
`);
try{
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:47843/');
 await page.getByRole('button',{name:'New Game'}).click({timeout:90000});
 await page.getByRole('button',{name:new RegExp('^'+modes[mode])}).click();
 const start=performance.now();
 await page.getByRole('button',{name:/Start Game/}).click();
 let ready=false;
 try{await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:45000});ready=true;}catch{}
 const readyMs=Math.round(performance.now()-start);
 if(ready){
  await page.locator('.cloud-transition').waitFor({state:'detached',timeout:45000});
  await page.evaluate(()=>{window.__rainProbe.frames=[];});
  await page.waitForTimeout(4000);
  if(process.env.RAIN_NO_IMAGES!=='1')await page.screenshot({path:out+'/rain.png'});
  await page.waitForTimeout(1500);
  if(process.env.RAIN_NO_IMAGES!=='1')await page.screenshot({path:out+'/rain-later.png'});
  if(process.env.RAIN_TRANSITIONS==='1'){
   await page.getByRole('button',{name:'Settings',exact:true}).click();
   const dialog=page.getByRole('dialog',{name:'Settings'});
   await dialog.getByLabel(/Weather/).selectOption('clear');
   await page.waitForTimeout(3500);
   await dialog.getByLabel(/Weather/).selectOption('rainstorm');
   await dialog.getByRole('button',{name:'Save',exact:true}).click();
   await page.waitForTimeout(3500);
   await page.getByRole('button',{name:'Home',exact:true}).click();
   await page.getByRole('button',{name:'Load Game'}).click();
   await page.getByRole('button',{name:'Load',exact:true}).first().click();
   await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:90000});
  }
  if(process.env.RAIN_DURATION_MS)await page.waitForTimeout(Number(process.env.RAIN_DURATION_MS));
 }else if(process.env.RAIN_NO_IMAGES!=='1')await page.screenshot({path:out+'/loading-failed.png'});
 const probe=await page.evaluate(()=>window.__rainProbe);
 const frames=probe.frames.slice(-120).sort((a,b)=>a-b);
 const report={mode,weather,quality,mobile,ready,readyMs,errors,failedResponses,messages,shaders:probe.shaders,links:probe.links,glErrors:probe.glErrors,draws:probe.draws,compiles:probe.compiles,programs:probe.programs,frameCount:frames.length,p95:frames[Math.floor(frames.length*.95)],p99:frames[Math.floor(frames.length*.99)]};
 writeFileSync(out+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 const expectedFailure=forceShaderFailure&&messages.some(m=>m.includes('HexLand rain shader failed'));
 if(!ready||errors.length||(!expectedFailure&&(probe.shaders.length||probe.links.length||probe.glErrors.length))||messages.some(m=>m.includes('map rendering failed'))||forceShaderFailure&&!expectedFailure)process.exitCode=1;
}finally{await browser.close();}
