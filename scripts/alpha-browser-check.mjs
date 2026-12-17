import {chromium} from 'playwright';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const url=process.env.HEX_URL??'http://127.0.0.1:4219/';
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const out=process.env.HEX_EVIDENCE_DIR??'docs/visuals/alpha';await mkdir(out,{recursive:true});
const results=[];
try{
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1100,height:800},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(120000);
  await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false,ambienceEnabled:false,worldLighting:'fixed'})));
  await page.goto(url+'?lab=environment',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'New Game',exact:true}).waitFor();
  assert.equal(await page.getByText('Studio & tools').count(),0);
  await page.getByRole('button',{name:'Feedback',exact:true}).click();
  await page.getByPlaceholder('Steps to reproduce and what you expected').fill('Menu feedback check');
  const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Export report'}).click();
  const download=await downloadPromise,report=JSON.parse(await readFile(await download.path(),'utf8'));
  assert.equal(report.format,'hexland-feedback-v1');assert.equal(report.save,undefined);assert.equal(report.diagnostics.channel,'alpha');
  await page.getByRole('button',{name:'New Game',exact:true}).click();
  await page.locator('input[value="seafarers"]').check();assert.equal(await page.locator('input[value="seafarers"]').isChecked(),true);
  await page.locator('input[value="classic"]').check();
  await page.getByRole('button',{name:'Start Game'}).click();
  await page.locator('.cloud-transition').waitFor({state:'hidden',timeout:120000});
  await page.locator('canvas').first().waitFor({state:'visible'});
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await page.getByRole('button',{name:'Feedback',exact:true}).click();
  assert.equal(await page.getByText('Include full save (contains all players’ hidden cards)').count(),1);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  const dimensions=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
  assert.equal(dimensions[0],dimensions[1]);
  await page.screenshot({path:out+'/'+(mobile?'mobile':'desktop')+'.png',timeout:120000});
  await page.reload({waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Load Game'}).waitFor();
  assert.deepEqual(errors,[]);results.push({mobile,dimensions,feedbackExport:true,classicStarted:true,errors});
  await context.close();
 }
 await writeFile(out+'/browser-check.json',JSON.stringify({method:'Local alpha production preview; software WebGL and emulated mobile',results},null,2)+'\n');
}finally{await browser.close();}
