import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
const out=fileURLToPath(new URL('./results/',import.meta.url));mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const results=[];
try{
 for(const backend of ['production','webgl','webgpu']){
  const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400));});
  const start=Date.now();
  try{
   const url=new URL(process.env.HEX_BENCH_URL??'http://127.0.0.1:47931/');url.searchParams.set('backend',backend);
   await page.goto(url.toString(),{waitUntil:'domcontentloaded'});
   await page.locator('#stage canvas').first().waitFor({timeout:90000});
   await page.waitForFunction(()=>document.querySelector('footer')?.textContent?.includes('calls:'),{timeout:90000});
   const initMs=Date.now()-start;
   await page.screenshot({path:out+backend+'.png',timeout:90000});
   await page.waitForTimeout(4000);
   const metrics=await page.locator('footer').innerText();
   results.push({backend,wallToMetricsMs:initMs,metrics,errors});
  }catch(e){results.push({backend,error:String(e),errors});}
  await page.close();
 }
}finally{await browser.close();}
writeFileSync(out+'browser-results.json',JSON.stringify({date:new Date().toISOString(),host:{platform:os.platform(),arch:os.arch(),cpu:os.cpus()[0]?.model,memory:os.totalmem()},viewport:[1280,800],results},null,2));
console.log(results);
