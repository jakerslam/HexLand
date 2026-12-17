import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:800}});page.setDefaultTimeout(120000);
const results=[];
try{
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4186',{waitUntil:'domcontentloaded'});
 await page.getByText('Studio & tools').click();await page.getByRole('button',{name:'Art Studio',exact:true}).click();
 await page.getByRole('button',{name:/^Bandit Hideouts/}).click();await page.getByRole('button',{name:'Character library'}).click();
 for(const copies of [1,4,10,25,50]){
  await page.getByLabel('Copies',{exact:true}).selectOption(String(copies));
  await page.waitForFunction(n=>{const o=document.querySelector('.bandit-character-studio output');return o?.dataset.ready==='true'&&JSON.parse(o.dataset.metrics??'{}').copies===n;},copies,{timeout:180000});
  await page.waitForTimeout(1500);
  const metrics=JSON.parse(await page.locator('.bandit-character-studio output').getAttribute('data-metrics'));
  results.push(metrics);console.log(metrics);
  await mkdir('docs/visuals/robbers',{recursive:true});
  await writeFile('docs/visuals/robbers/studio-benchmark.json',JSON.stringify({method:'Headless Chrome SwiftShader, 1280×800, studio scene, rolling frame intervals and CPU submission timings. Shadows disabled above four copies. No GPU timing.',results},null,2)+'\n');
 }
}finally{await browser.close();}
