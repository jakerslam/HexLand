import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const output=process.env.LIVING_WORLD_EVIDENCE??'/tmp/hexland-golden-scenes';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--enable-unsafe-swiftshader']});
const errors=[],results=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|THREE\./i.test(m.text()))errors.push(m.text());});
 await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({music:false,soundEffects:false,ambienceEnabled:false,graphicsQuality:'low'})));
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4191/');
 await page.getByText('Studio & tools').click();
 await page.getByRole('button',{name:'Art Studio'}).click();
 await page.getByRole('button',{name:'Environment Lab'}).click();
 const select=page.locator('label').filter({hasText:'Golden scene'}).locator('select');
 await select.waitFor({timeout:90000});
 const names=await select.locator('option').allTextContents();
 assert.equal(names.length,19);
 await page.locator('label').filter({hasText:'Graphics quality'}).locator('select').selectOption('low');
 const selected=process.env.GOLDEN_SCENES?.split('|');
 for(const name of names.slice(1).filter(name=>!selected||selected.includes(name))){
  await select.selectOption({label:name});
  await page.waitForFunction(({name})=>Array.from(document.querySelectorAll('label select')).some(s=>s.selectedOptions[0]?.textContent===name),{name});
  await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:90000});
  await page.waitForTimeout(1100);
  await page.screenshot({path:output+'/'+name.toLowerCase().replaceAll(' ','-')+'.png'});
  assert.deepEqual(errors,[]);
  results.push(name);
 }
 writeFileSync(output+'/report.json',JSON.stringify({results,errors},null,2));
 assert.deepEqual(errors,[]);
 console.log('Verified',results.length,'golden scenes');
}finally{await browser.close();}
