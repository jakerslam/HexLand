import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(process.env.HEX_URL||'http://127.0.0.1:4178');
 await page.getByText('Studio & tools').click();await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.locator('.studio-assets button').filter({hasText:'Wonders'}).first().click({timeout:60000});
 const controls=page.locator('.monument-controls'),select=controls.locator('select');
 await select.nth(2).selectOption('civilization');
 await page.locator('.monument-canvas .world-view:not(.world-view--loading)').waitFor({timeout:120000});
 await page.waitForTimeout(5000);
 const view=page.locator('.monument-canvas'),out='docs/assets/monuments-validation';
 await view.screenshot({path:out+'/civilization-day.png'});
 for(let i=0;i<7;i++)await page.keyboard.press('=');
 await page.waitForTimeout(1200);await view.screenshot({path:out+'/civilization-close.png'});
 await page.keyboard.press('Home');
 await controls.locator('input[type=range]').nth(0).fill('22');
 await page.waitForTimeout(4000);await view.screenshot({path:out+'/civilization-night.png'});
 await controls.locator('input[type=range]').nth(0).fill('14');
 for(const scene of ['harbor','highland','valley']){
  await select.nth(2).selectOption(scene);
  await page.locator('.monument-canvas .world-view:not(.world-view--loading)').waitFor({timeout:120000});
  await page.waitForTimeout(2500);await view.screenshot({path:out+'/world-'+scene+'.png'});
 }
 if(errors.length)throw new Error(errors.join('\n'));
 console.log('Production world scenes captured.');
}finally{await browser.close();}
