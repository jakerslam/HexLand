import {chromium} from 'playwright';
import {writeFileSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import os from 'node:os';
const out=fileURLToPath(new URL('./results/',import.meta.url));
const browser=await chromium.launch({headless:false,executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu']});
const results=[];
try{
 for(const kind of (process.argv.slice(2).length?process.argv.slice(2):['three-production','three-portable','godot-web'])){
  console.log('Sampling',kind);
  const context=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300));});
  const start=Date.now();
  try{
   if(kind==='godot-web'){
    await page.goto('http://127.0.0.1:47932/',{waitUntil:'domcontentloaded'});
    await page.locator('canvas').waitFor({timeout:90000});
    await page.waitForFunction(()=>window.hexlandSceneReady===true,{},{timeout:180000});
    await page.waitForTimeout(2000);
    await page.locator('canvas').focus();
    await page.keyboard.press('h');
   }else{
    await page.goto('http://127.0.0.1:47931/?backend='+(kind==='three-production'?'production&hardware=1':'webgl'),{waitUntil:'domcontentloaded'});
    await page.addStyleTag({content:'header,footer,.lab-controls{display:none!important} #app{height:100vh} #stage{height:100vh;flex:1}'});
    await page.locator('#stage canvas').first().waitFor({timeout:30000});
    await page.waitForTimeout(7000);
   }
   const startupMs=Date.now()-start;
   const metrics=await page.evaluate(async()=>{
    const canvas=document.querySelector('canvas'),gl=canvas?.getContext('webgl2');
    const ext=gl?.getExtension('WEBGL_debug_renderer_info');
    const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null;
    const samples=[];let previous=0;
    await new Promise(resolve=>{
     function frame(t){if(previous)samples.push(t-previous);previous=t;if(samples.length>=300||samples.reduce((a,b)=>a+b,0)>=10000)resolve();else requestAnimationFrame(frame);}
     requestAnimationFrame(frame);
    });
    samples.sort((a,b)=>a-b);
    const pct=p=>samples[Math.floor((samples.length-1)*p)];
    const resources=performance.getEntriesByType('resource');
    return {gpu,visibility:document.visibilityState,frames:samples.length,p50:pct(.5),p95:pct(.95),p99:pct(.99),jsHeap:performance.memory?.usedJSHeapSize??null,transferBytes:resources.reduce((a,r)=>a+(r.transferSize||0),0),canvas:[canvas?.width,canvas?.height]};
   });
   if(!metrics.gpu||/swiftshader|llvmpipe|software/i.test(metrics.gpu))throw new Error('Hardware GPU required: '+metrics.gpu);
   await page.screenshot({path:out+kind+'-hardware.png'});
   results.push({kind,startupMs,...metrics,errors});
  }catch(e){results.push({kind,error:String(e),errors});}
  await context.close();
 }
}finally{await browser.close();}
if(process.argv.slice(2).length){
 try{const old=JSON.parse(readFileSync(out+'hardware-browser.json','utf8'));for(const r of old.results)if(!results.some(n=>n.kind===r.kind))results.push(r);}catch{}
}
writeFileSync(out+'hardware-browser.json',JSON.stringify({host:{cpu:os.cpus()[0].model,arch:os.arch(),memory:os.totalmem()},results},null,2));
console.log(results);
