import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.addInitScript(()=>{
  window.__draws=0;
  for(const proto of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]){
   for(const method of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
    const original=proto[method];if(!original||Object.hasOwn(original,'__counted'))continue;
    const wrapped=function(...args){window.__draws++;return original.apply(this,args);};wrapped.__counted=true;proto[method]=wrapped;
   }
  }
 });
 await page.goto(process.env.HEXLAND_URL||'http://127.0.0.1:4187/');
 await page.locator('summary').filter({hasText:'Studio & tools'}).evaluate(e=>e.click());
 await page.getByRole('button',{name:'Art Studio',exact:true}).evaluate(e=>e.click());
 await page.getByRole('button',{name:'Bandit Hideouts'}).evaluate(e=>e.click());
 await page.locator('.bandit-studio canvas').waitFor();
 const samples=[];
 for(const name of ['Forest','Desert','Mountain']){
  await page.getByRole('button',{name,exact:true}).first().evaluate(e=>e.click());
  await page.waitForTimeout(800);
  samples.push(await page.evaluate(async name=>{
   const frames=[],start=performance.now(),draws=window.__draws;let previous=start;
   await new Promise(resolve=>{function frame(now){frames.push(Math.max(0,now-previous));previous=now;if(now-start>=3000)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);});
   const sorted=[...frames].sort((a,b)=>a-b),sum=frames.reduce((a,b)=>a+b,0);
   return {name,frames:frames.length,averageFps:Math.round(frames.length*1000/sum*10)/10,p95Ms:sorted[Math.floor(sorted.length*.95)],p99Ms:sorted[Math.floor(sorted.length*.99)],maxMs:sorted.at(-1),drawCallsPerFrame:(window.__draws-draws)/frames.length};
  },name));
 }
 await writeFile('docs/assets/hideouts-validation/studio-benchmark.json',JSON.stringify({method:'Headless Chrome, 1440x900, requestAnimationFrame and intercepted WebGL draw calls, 3 seconds per scene. Hardware and driver dependent.',browser:browser.version(),samples},null,2)+'\n');
 console.log(samples);
}finally{await browser.close();}
