import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';

const output=process.env.PVD_OUTPUT??'docs/evidence/pvd-building-contact';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,music:false,graphicsQuality:'low'}));
  localStorage.setItem('hexlands-music-restored-v1','1');
 });
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:47863/',{waitUntil:'domcontentloaded'});
 await page.getByText('Studio & tools').click({timeout:90000});
 await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.locator('.studio-assets button').filter({hasText:'Architecture'}).click({timeout:90000});
 await page.getByRole('button',{name:'Village beside city',exact:true}).click();
 await page.locator('.studio-inspector select').first().selectOption('developed19');
 await page.locator('.studio-viewport canvas').waitFor({timeout:90000});
 await page.waitForTimeout(3000);
 const viewport=page.locator('.studio-viewport'),performance=page.locator('.studio-performance'),toggle=page.getByLabel('Building contact study');
 const readings={};
 const capture=async name=>{
  await page.locator('.studio-viewport canvas').waitFor({timeout:90000});
  await page.waitForTimeout(2500);
  await viewport.screenshot({path:output+'/'+name+'.png',timeout:90000});
  readings[name]=await performance.innerText();
 };
 await capture('baseline');
 await toggle.check();
 await capture('study');
 await toggle.uncheck();
 await page.locator('.studio-assets button').filter({hasText:'City hall'}).click();
 await page.locator('.studio-inspector select').first().selectOption('single');
 await capture('city-baseline');
 await toggle.check();
 await capture('city-study');
 writeFileSync(output+'/settings.json',JSON.stringify({seed:42851,scenes:['developed19 · Village beside city','single · City hall'],viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'reduce',graphics:'low',lighting:'bright daylight',readings},null,2));
}finally{await browser.close();}
