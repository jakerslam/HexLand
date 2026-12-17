import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1100,height:760}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const asset=page.waitForResponse(r=>r.url().endsWith('/assets/cavalry/horse.glb'));
 await page.goto(process.env.HEXLAND_URL??'http://127.0.0.1:4179/');
 await page.getByText('Studio & tools').click();
 await page.getByRole('button',{name:'Cavalry Studio'}).click();
 const response=await asset;if(!response.ok())throw Error('Horse asset failed');
 await page.getByLabel('Gait').selectOption('Trot');
 await page.getByLabel('Coat').selectOption('Gray');
 await page.waitForTimeout(1200);
 await page.screenshot({path:'docs/assets/cavalry-validation/studio.png'});
 await page.getByRole('button',{name:'Pause'}).click();
 await page.getByRole('button',{name:'Main Menu'}).click();
 if(errors.length)throw Error(errors.join('\n'));
 console.log('Cavalry Studio loaded, changed gait and coat, paused and closed.');
}finally{await browser.close();}
