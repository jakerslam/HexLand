import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';

const output=process.env.LIVING_WORLD_EVIDENCE??'/tmp/hexland-world-recordings';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({music:false,soundEffects:false,ambienceEnabled:false,graphicsQuality:'low'})));
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4191/');
 await page.getByText('Studio & tools').click();
 await page.getByRole('button',{name:'Art Studio'}).click();
 await page.getByRole('button',{name:'Environment Lab'}).click();
 const select=page.locator('label').filter({hasText:'Golden scene'}).locator('select');
 for(const name of ['River valley','Storm approaching an island']){
  await select.selectOption({label:name});
  await page.locator('.world-view:not(.world-view--loading) canvas').waitFor({timeout:90000});
  await page.waitForTimeout(1500);
  const encoded=await page.evaluate(async()=>{
   const canvas=document.querySelector('.world-view canvas');
   const stream=canvas.captureStream(24),recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:2500000}),chunks=[];
   return await new Promise(resolve=>{
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}));};
    recorder.start();setTimeout(()=>recorder.stop(),8000);
   });
  });
  const data=Buffer.from(encoded,'base64');
  if(data.length<10000)throw Error('Recording too small: '+name);
  writeFileSync(output+'/'+name.toLowerCase().replaceAll(' ','-')+'.webm',data);
 }
 console.log('Recorded two production-renderer scenes');
}finally{await browser.close();}
