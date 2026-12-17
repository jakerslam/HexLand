import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const dir='docs/visuals/robbers';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const context=await browser.newContext({viewport:{width:1280,height:800}});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(120000);
try{
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4186',{waitUntil:'domcontentloaded'});
 await page.getByText('Studio & tools').click();await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.getByRole('button',{name:/^Bandit Hideouts/}).click();
 await page.getByRole('button',{name:'Character library'}).click();
 await page.getByRole('heading',{name:'Bandit Character Studio'}).waitFor();
 await page.waitForTimeout(3500);await page.screenshot({path:dir+'/robber-front.png'});
 const ranges=page.locator('input[type=range]');
 await ranges.nth(2).fill('90');await page.waitForTimeout(500);await page.screenshot({path:dir+'/robber-side.png'});
 await ranges.nth(2).fill('180');await page.waitForTimeout(500);await page.screenshot({path:dir+'/robber-rear.png'});
 await page.getByLabel('Character',{exact:true}).selectOption('guard');
 await page.getByLabel('Night').check();await page.waitForTimeout(2500);await page.screenshot({path:dir+'/guard-night.png'});
 console.log(JSON.stringify({screenshots:4,pageErrors:errors}));if(errors.length)process.exitCode=1;
}finally{await context.close();await browser.close();}
