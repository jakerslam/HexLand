import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const dir='docs/visuals/cities-knights/recordings';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const context=await browser.newContext({viewport:{width:1280,height:800},recordVideo:{dir,size:{width:960,height:600}}});
const page=await context.newPage();page.setDefaultTimeout(120000);
try{
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4186',{waitUntil:'domcontentloaded'});
 await page.getByText('Studio & tools').click();await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.getByRole('button',{name:'Cities & Knights Studio'}).click();await page.getByRole('button',{name:'Architecture library'}).click();
 const select=page.getByRole('combobox').first();
 await select.selectOption('barbarian-flagship');await page.waitForTimeout(5000);
 await select.selectOption('rider-tier-2');await page.waitForTimeout(5000);
}finally{await context.close();await browser.close();}
