import {chromium} from 'playwright';
import {writeFileSync,mkdirSync} from 'node:fs';
import os from 'node:os';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1200,height:800}});
 await page.goto(process.env.HEXLAND_URL??'http://127.0.0.1:4179/');
 await page.getByText('Studio & tools').click();await page.getByRole('button',{name:'Art Studio'}).click();
 await page.getByRole('button',{name:'Naval Combat Studio'}).click();
 await page.getByLabel('Scene',{exact:true}).selectOption('Fleet stress');
 const results=[];
 for(const [scene,count] of [['Fleet stress',1],['Multiple vessel loss',5],['Multiple vessel loss',10],['Fleet stress',25],['Fleet stress',50]]){
  await page.getByLabel('Scene',{exact:true}).selectOption(scene);
  await page.getByLabel('Vessel count').selectOption(String(count));
  await page.waitForTimeout(800);
  const sample=await page.evaluate(()=>new Promise(resolve=>{
   const frames=[];let previous=performance.now(),start=previous;
   function frame(now){frames.push(now-previous);previous=now;if(now-start<1800)requestAnimationFrame(frame);else{
    const sorted=frames.slice(1).sort((a,b)=>a-b),p=n=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*n))]??0;
    resolve({frames:sorted.length,averageFps:1000/(sorted.reduce((a,b)=>a+b,0)/sorted.length),p50:p(.5),p95:p(.95),p99:p(.99),diagnostics:document.querySelector('footer small')?.textContent});
   }}requestAnimationFrame(frame);
  }));
  results.push({scene,count,...sample});
 }
 const report={date:new Date().toISOString(),platform:os.platform(),architecture:os.arch(),cpu:os.cpus()[0]?.model,browser:browser.version(),viewport:'1200x800',quality:'High',method:'Headless Chrome requestAnimationFrame intervals over 1.8 seconds per Studio scene after 0.8 seconds warmup. Includes Studio water updates. No GPU timer or memory measurement.',results};
 mkdirSync('docs/assets/naval-validation',{recursive:true});writeFileSync('docs/assets/naval-validation/benchmark.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
