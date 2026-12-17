import {chromium} from 'playwright';
import {writeFileSync,mkdirSync} from 'node:fs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const out='docs/assets/naval-validation';mkdirSync(out,{recursive:true});
try{
 for(const [name,viewport] of [['desktop',{width:1200,height:800}],['mobile',{width:390,height:844}]]){
  const page=await browser.newPage({viewport}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.HEXLAND_URL??'http://127.0.0.1:4179/');
  await page.getByText('Studio & tools').click();
  await page.getByRole('button',{name:'Art Studio'}).click();
  await page.getByRole('button',{name:'Naval Combat Studio'}).click();
  await page.getByLabel('Scene',{exact:true}).selectOption('Vessel loss');
  await page.getByLabel('Timeline').fill('1.8');
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await page.waitForTimeout(1000);
  await page.screenshot({path:out+'/'+name+'.png'});
  if(name==='desktop'){
   await page.getByLabel('Timeline').fill('0');
   await page.getByRole('button',{name:'Play',exact:true}).click();
   const recording=await page.evaluate(async()=>{
    const canvas=document.querySelector('canvas'),stream=canvas.captureStream(30),rec=new MediaRecorder(stream,{mimeType:'video/webm'}),chunks=[];
    return new Promise(resolve=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};rec.onstop=async()=>{
     const bytes=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());
     let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
     stream.getTracks().forEach(t=>t.stop());resolve(btoa(binary));
    };rec.start();setTimeout(()=>rec.stop(),4200);});
   });
   writeFileSync(out+'/vessel-loss.webm',Buffer.from(recording,'base64'));
  }
  await page.getByLabel('Scene',{exact:true}).selectOption('Fortress damage');
  await page.getByLabel('Reduced motion').check();
  await page.getByRole('button',{name:'‹ Art Studio'}).click();
  if(errors.length)throw Error(errors.join('\n'));
  await page.close();
 }
 console.log('Naval Studio desktop and mobile checks passed.');
}finally{await browser.close();}
