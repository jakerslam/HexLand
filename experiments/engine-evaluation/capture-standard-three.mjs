import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

// Start the evaluation Vite server before running this script.
const base=process.env.HEX_PREVIEW_URL??'http://127.0.0.1:47939/standard-preview.html';
const output=fileURLToPath(new URL('./results/standard-unreal/',import.meta.url));
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  ...(process.env.HEX_CHROME_PATH?{executablePath:process.env.HEX_CHROME_PATH}:{}),
  headless:true,args:process.platform==='darwin'?['--use-angle=metal']:[]
});
try {
  for(const mode of ['classic','seafarers','citiesKnights','tradersBarbarians','explorersPirates']) {
    for(const view of ['strategic','ground']) {
      const page=await browser.newPage({viewport:{width:1280,height:800}});
      const url=new URL(base);
      url.searchParams.set('mode',mode);
      url.searchParams.set('seed','123');
      if(view==='ground')url.searchParams.set('view','ground');
      await page.goto(url.toString(),{waitUntil:'networkidle',timeout:90000});
      await page.waitForTimeout(3000);
      await page.screenshot({path:`${output}/three-${mode}${view==='ground'?'-ground':''}.png`});
      await page.close();
    }
  }
} finally {await browser.close();}
