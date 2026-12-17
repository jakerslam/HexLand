import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:960,height:640}});page.setDefaultTimeout(120000);
const results=[];
try{
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4198/character-preview.html');
 await page.getByLabel('Scene',{exact:true}).selectOption('Stress');
 for(const [type,counts] of [['Standard',[1,10,25,50,100]],['Significant',[1,5,10,25,50]],['Mixed',[25]]]){
  await page.getByLabel('Population type').selectOption(type);
  for(const count of counts){
   await page.getByLabel('Population',{exact:true}).selectOption(String(count));
   await page.getByText('Production models',{exact:true}).waitFor();
   await page.waitForTimeout(2500);
   const data=JSON.parse(await page.locator('output').textContent());
   results.push({type,count,...data});console.log(type,count,data.fps);
  }
 }
 await writeFile('docs/visuals/characters/stress-metrics.json',JSON.stringify({method:'Headless Chrome with SwiftShader, 960x640, studio capped at 30 fps. Short samples after load; CPU-visible frame intervals and renderer counters. No GPU timer or physical mobile measurements.',results},null,2));
}finally{await browser.close();}
