import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.addInitScript(()=>{
   localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false,worldLighting:'fixed'}));
   const counters={calls:0,triangles:0};
   (window as unknown as {renderCounters:typeof counters}).renderCounters=counters;
   for(const prototype of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]){
    for(const method of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'] as const){
     const proto=prototype as unknown as Record<string,(...a:number[])=>void>;
     if(!Object.prototype.hasOwnProperty.call(proto,method))continue;
     const original=proto[method];if(!original)continue;
     proto[method]=function(...a:number[]){counters.calls++;if(a[0]===4)counters.triangles+=Math.floor((a[method.includes('Arrays')?2:1]??0)/3)*(method.includes('Instanced')?(a.at(-1)??1):1);return original.apply(this,a);};
    }
   }
   const random=crypto.getRandomValues.bind(crypto);
   crypto.getRandomValues=((array:Uint8Array|Uint32Array)=>{if(array instanceof Uint32Array&&array.length===1){array[0]=50100;return array;}return random(array);}) as typeof crypto.getRandomValues;
  });
  const start=Date.now();
  await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
  await page.getByRole('button',{name:'New Game'}).click();
  await page.getByRole('combobox',{name:'Game mode'}).click();
  await page.getByRole('option',{name:/^Explorers & Pirates/}).click();
  await page.getByRole('button',{name:/Start Game/}).click();
  await page.locator('canvas:visible').first().waitFor({timeout:60000});
  if(process.env.PROFILE_FULL_MAP){
   await page.mouse.move(400,350);
   for(let i=0;i<12;i++){await page.mouse.wheel(0,150);await page.waitForTimeout(80);}
  }
  await page.waitForTimeout(3000);
  const initializationMs=Date.now()-start;
  const sample=await page.evaluate(`new Promise(resolve=>{
   const c=window.renderCounters,before={...c},frames=[];let last=0,started=0;
   function frame(now){
    if(!started)started=now;if(last)frames.push(now-last);last=now;
    if(now-started>=5000)resolve({frames,calls:c.calls-before.calls,triangles:c.triangles-before.triangles,heap:performance.memory?.usedJSHeapSize});
    else requestAnimationFrame(frame);
   }requestAnimationFrame(frame);
  })`) as {frames:number[];calls:number;triangles:number;heap?:number};
  const sorted=sample.frames.sort((a,b)=>a-b),pct=(n:number)=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*n))];
  const result={method:'Headless Chromium, WebGL backend unverified, same seed and setup scene',view:process.env.PROFILE_FULL_MAP?'zoomed out':'starting view',viewport:[1280,800],quality:'low',sampleSeconds:5,initializationMs,frames:sorted.length,fps:1000/(sorted.reduce((a,b)=>a+b,0)/sorted.length),p50:pct(.5),p95:pct(.95),p99:pct(.99),callsPerFrame:sample.calls/sorted.length,trianglesPerFrame:sample.triangles/sorted.length,jsHeapBytes:sample.heap};
  const out='docs/visuals/expedition-performance';mkdirSync(out,{recursive:true});
  writeFileSync(out+'/'+(process.env.PROFILE_LABEL??'sample')+'.json',JSON.stringify(result,null,2)+'\n');
  if(process.env.PROFILE_SCREENSHOT)await page.screenshot({path:out+'/'+(process.env.PROFILE_LABEL??'sample')+'.png'});
 }finally{await browser.close();}
}
void main();
