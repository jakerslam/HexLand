import {chromium} from 'playwright';
import {mkdir,rename,readdir} from 'node:fs/promises';
const dir='docs/visuals/robbers/recordings';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const context=await browser.newContext({viewport:{width:1280,height:800},recordVideo:{dir,size:{width:960,height:600}}});
const page=await context.newPage();page.setDefaultTimeout(120000);
try{
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4186',{waitUntil:'domcontentloaded'});
 await page.getByText('Studio & tools').click();await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.getByRole('button',{name:/^Bandit Hideouts/}).click();await page.getByRole('button',{name:'Character library'}).click();
 await page.waitForTimeout(2500);
 for(const clip of ['Walk','Run','Lift','Place','Rummage','Surprise']){
  await page.getByLabel('Animation',{exact:true}).selectOption(clip);await page.waitForTimeout(1800);
 }
}finally{await context.close();await browser.close();}
const files=(await readdir(dir)).filter(f=>f.startsWith('page@')&&f.endsWith('.webm'));
if(files.length===1)await rename(dir+'/'+files[0],dir+'/bandit-motion.webm');
