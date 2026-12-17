import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const out='docs/assets/monuments-validation';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(process.env.HEX_URL||'http://127.0.0.1:4177');
 await page.getByText('Studio & tools').click();
 await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.locator('.studio-assets button').filter({hasText:'Wonders'}).first().click({timeout:60000});
 const controls=page.locator('.monument-controls');
 await controls.waitFor({timeout:60000});
 const select=controls.locator('select');
 for(const id of ['beacon','citadel','observatory','shipyard','aqueduct']){
  await select.nth(0).selectOption(id);
  for(const stage of [1,2,3,4]){
   await select.nth(1).selectOption(String(stage));
   await page.locator('.monument-canvas[data-ready=true]').waitFor({timeout:60000});
   await page.waitForTimeout(850);
   await page.locator('.monument-canvas').screenshot({path:`${out}/${id}-stage${stage}.png`});
  }
 }
 await select.nth(0).selectOption('beacon');
 const ranges=controls.locator('input[type=range]');
 await ranges.nth(0).fill('22');
 await select.nth(4).selectOption({index:1});
 await page.locator('.monument-canvas[data-ready=true]').waitFor({timeout:60000});
 await page.waitForTimeout(850);
 await page.locator('.monument-canvas').screenshot({path:`${out}/beacon-night.png`});
 await select.nth(2).selectOption('civilization');
 await page.waitForTimeout(15000);
 await page.locator('.monument-canvas').screenshot({path:`${out}/civilization-night.png`});
 if(errors.length)throw new Error(errors.join('\n'));
 console.log('Captured 20 stages and production world scene.');
}finally{await browser.close();}
