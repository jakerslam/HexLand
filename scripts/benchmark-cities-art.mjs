import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:800}});page.setDefaultTimeout(120000);
const results=[];
try{
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4186',{waitUntil:'domcontentloaded'});
 await page.getByText('Studio & tools').click();await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.getByRole('button',{name:'Cities & Knights Studio'}).click();await page.getByRole('button',{name:'Architecture library'}).click();
 const selects=page.getByRole('combobox');await selects.first().waitFor();
 for(const asset of ['city-walls','rider-tier-2','barbarian-flagship']){
  await selects.nth(1).selectOption('1');
  await selects.nth(0).selectOption(asset);
  for(const copies of [1,5,25,50]){
   await selects.nth(1).selectOption(String(copies));
   await page.waitForFunction(({asset,copies})=>{
    const output=document.querySelector('output');return output?.dataset.asset===asset&&output.dataset.copies===String(copies);
   },{asset,copies},{timeout:180000});
   await page.waitForTimeout(1500);
   const metrics=JSON.parse(await page.locator('output').getAttribute('data-metrics'));
   results.push({asset,copies,metrics});
   console.log(results.at(-1));
   await writeFile('/tmp/hexland-ck-benchmark-partial.json',JSON.stringify(results,null,2));
  }
 }
 await writeFile('docs/visuals/cities-knights/browser-benchmark.json',JSON.stringify({method:'Headless Chrome, SwiftShader, 1280×800. Studio frame-time percentiles, CPU update/render submission times and render counters. Software WebGL, no GPU timer or physical mobile measurements.',results},null,2)+'\n');
}finally{await browser.close();}
