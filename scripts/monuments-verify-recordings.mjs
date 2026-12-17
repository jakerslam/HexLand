import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox']});
const page=await browser.newPage();
const results={};
try{
 for(const id of ['beacon','citadel','observatory','shipyard','aqueduct','construction-transition']){
  const file=id==='construction-transition'?id:id+'-motion';
  const data=(await readFile('docs/assets/monuments-validation/'+file+'.webm')).toString('base64');
  results[id]=await page.evaluate(async data=>{
   const video=document.createElement('video');video.muted=true;video.src='data:video/webm;base64,'+data;
   await new Promise((resolve,reject)=>{video.onloadeddata=resolve;video.onerror=reject;});
   const canvas=document.createElement('canvas');canvas.width=160;canvas.height=128;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   async function frame(time){
    await new Promise(resolve=>{video.onseeked=resolve;video.currentTime=time;});
    ctx.drawImage(video,0,0,160,128);return ctx.getImageData(0,0,160,128).data;
   }
   const a=await frame(.2),b=await frame(1.4);let difference=0;
   for(let i=0;i<a.length;i++)if(i%4!==3)difference+=Math.abs(a[i]-b[i]);
   return {width:video.videoWidth,height:video.videoHeight,meanChannelDifference:+(difference/(160*128*3)).toFixed(3)};
  },data);
 }
 await writeFile('docs/assets/monuments-validation/recording-check.json',JSON.stringify(results,null,2)+'\n');
 if(Object.values(results).some(x=>x.meanChannelDifference===0))throw new Error('A recording has no visible change.');
 console.log(results);
}finally{await browser.close();}
