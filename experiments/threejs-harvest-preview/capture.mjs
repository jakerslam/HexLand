import {chromium} from 'playwright';import {mkdirSync,writeFileSync} from 'node:fs';
const output=process.env.HEX_CAPTURE_OUT??'/tmp/hexland-harvest-preview';mkdirSync(output,{recursive:true});
const b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--in-process-gpu','--no-zygote','--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
try{const p=await b.newPage({viewport:{width:640,height:460}});p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});await p.goto((process.env.HEX_URL??'http://127.0.0.1:4180/')+'harvest-probe.html',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.ready,{},{timeout:90000});
const report=[];for(const [label,preview,zoom] of [['strategic-field-baseline',false,1.4],['strategic-field-preview',true,1.4],['strategic-field-close-restored',true,2]]){const r=await p.evaluate(({preview,zoom})=>window.captureHarvest(preview,zoom),{preview,zoom});writeFileSync(output+'/'+label+'.png',Buffer.from(r.png.split(',')[1],'base64'));delete r.png;report.push({label,...r});console.log(JSON.stringify(report.at(-1)));}
writeFileSync(output+'/strategic-field-report.json',JSON.stringify({report,errors},null,2));console.log(errors);if(errors.length)process.exitCode=1;}
finally{await b.close();}
