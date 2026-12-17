import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const output='docs/visuals/cities-knights';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
 executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']
});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(120000);
try{
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4186',{waitUntil:'domcontentloaded'});
 await page.getByText('Studio & tools').click();
 await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.getByRole('button',{name:'Cities & Knights Studio'}).click();
 await page.getByRole('button',{name:'Architecture library'}).click();
 await page.getByText('Architecture Library',{exact:true}).waitFor();
 await page.waitForTimeout(3000);
 await page.screenshot({path:output+'/trade-metropolis-studio.png',timeout:120000});
 const select=page.getByRole('combobox').first();
 await select.selectOption('city-walls');
 await page.waitForTimeout(2500);
 await page.screenshot({path:output+'/walled-city-studio.png',timeout:120000});
 await select.selectOption('metropolis-science');
 await page.waitForTimeout(2500);
 await page.screenshot({path:output+'/science-metropolis-studio.png',timeout:120000});
 await select.selectOption('barbarian-flagship');
 await page.waitForTimeout(2500);
 await page.screenshot({path:output+'/longship-studio.png',timeout:120000});
 await page.getByRole('button',{name:/Cities & Knights Studio/}).click();
 await page.getByRole('combobox').first().selectOption('City walls');
 await page.waitForTimeout(4000);
 await page.screenshot({path:output+'/walled-city-runtime.png',timeout:120000});
 console.log(JSON.stringify({screenshots:5,pageErrors:errors}));
 if(errors.length)process.exitCode=1;
}finally{await browser.close();}
