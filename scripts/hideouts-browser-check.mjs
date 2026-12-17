import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({
 executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 headless:true
});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.HEXLAND_URL||'http://127.0.0.1:4186/');
 await page.locator('summary').filter({hasText:'Studio & tools'}).evaluate(e=>e.click());
 await page.getByRole('button',{name:'Art Studio',exact:true}).evaluate(e=>e.click());
 await page.getByRole('button',{name:'Bandit Hideouts'}).evaluate(e=>e.click());
 await mkdir('docs/assets/hideouts-validation',{recursive:true});
 for(const name of ['Forest','Desert','Mountain','Clay','Farmland','Pasture','Gold']){
  await page.getByRole('button',{name,exact:true}).first().evaluate(e=>e.click());
  await page.locator('.bandit-studio canvas').waitFor();
  await page.waitForTimeout(900);
  await page.screenshot({path:'docs/assets/hideouts-validation/'+name.toLowerCase()+'.png'});
 }
 await page.getByRole('button',{name:'Forest',exact:true}).first().evaluate(e=>e.click());
 for(const action of ['Blocked','Theft','Knight']){
  await page.getByRole('button',{name:action,exact:true}).evaluate(e=>e.click());
  await page.waitForTimeout(2600);
 }
 const video=await page.evaluate(async()=>{
  const canvas=document.querySelector('.bandit-studio canvas');
  if(!canvas||typeof MediaRecorder==='undefined')return null;
  const stream=canvas.captureStream(24),recorder=new MediaRecorder(stream,{mimeType:'video/webm'});
  const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  const done=new Promise(resolve=>{recorder.onstop=()=>resolve(new Blob(chunks,{type:'video/webm'}));});
  recorder.start();
  [...document.querySelectorAll('button')].find(e=>e.textContent==='Relocate')?.click();
  await new Promise(resolve=>setTimeout(resolve,2800));recorder.stop();
  const blob=await done;stream.getTracks().forEach(t=>t.stop());
  return await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.readAsDataURL(blob);});
 });
 if(video)await writeFile('docs/assets/hideouts-validation/relocation.webm',Buffer.from(video,'base64'));
 if(errors.length)throw new Error(errors.join('\n'));
 console.log('Captured seven Bandit Hideout Studio previews.');
}finally{await browser.close();}
