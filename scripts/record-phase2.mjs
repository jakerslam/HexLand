import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const out='docs/visuals/phase2';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const context=await browser.newContext({viewport:{width:1100,height:760},recordVideo:{dir:'/tmp/hex-phase2-video',size:{width:880,height:608}}});
const page=await context.newPage(),video=page.video();page.setDefaultTimeout(120000);let completed=false;
try{
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4186/');
 await page.getByText('Studio & tools').click();await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.getByRole('button',{name:'Cities & Knights Studio'}).click();
 await page.getByRole('button',{name:'Architecture library'}).click();
 const select=page.getByRole('combobox').first();
 for(const id of ['city-walls','metropolis-trade','metropolis-politics','metropolis-science','covered-wagon']){
  await select.selectOption(id);await page.waitForTimeout(2000);await page.screenshot({path:out+'/'+id+'-studio.png'});
 }
 await page.getByLabel('Additional cargo').selectOption('sacks');
 await page.waitForTimeout(2500);
 await page.screenshot({path:out+'/wagon-cargo-studio.png'});
 await page.waitForTimeout(4000);
 await page.getByRole('button',{name:'‹ Cities & Knights Studio'}).click();
 await page.getByRole('button',{name:/Bandit Hideouts/}).count();
 completed=true;
}finally{
 await context.close();if(video&&completed)await video.saveAs(out+'/architecture-transport-motion.webm');await browser.close();
}
