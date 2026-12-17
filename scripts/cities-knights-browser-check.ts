import {chromium} from 'playwright';
import {createGame} from '@hexlands/engine';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
async function main(){
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const out=process.env.HEX_EVIDENCE_DIR??'docs/assets/cities-knights-validation';mkdirSync(out,{recursive:true});
const base=process.env.HEX_URL??'http://127.0.0.1:4173/';
const errors:string[]=[];
try{
 const page=await browser.newPage({viewport:{width:960,height:720}});
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false})));
 await page.goto(base);
 await page.getByRole('button',{name:'New Game',exact:true}).click({noWaitAfter:true});
 await page.getByText('Cities & Knights',{exact:true}).click();
 assert.equal(await page.locator('input[value="citiesKnights"]').isChecked(),true);
 await page.screenshot({path:out+'/mode-picker.png'});
 const game=createGame({seed:50000,ruleset:'citiesKnights',players:[{name:'You',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 mobile.on('pageerror',e=>errors.push(e.message));
 await mobile.addInitScript(({game})=>{
  localStorage.setItem('hexlands-save',JSON.stringify(game));
  localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,aiTurnSpeed:'fast',graphicsQuality:'low',soundEffects:false,music:false,worldLighting:'fixed'}));
 },{game});
 await mobile.goto(base);
 await mobile.getByRole('button',{name:'Load Game'}).click({noWaitAfter:true});
 await mobile.getByRole('button',{name:'Load',exact:true}).click({noWaitAfter:true});
 await mobile.getByRole('button',{name:'Cities and Knights'}).click();
 await mobile.getByRole('heading',{name:'Cities & Knights'}).waitFor();
 assert.equal(await mobile.locator('.ck-track').count(),3);
 const dimensions=await mobile.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
 assert.equal(dimensions[0],dimensions[1]);
 await mobile.screenshot({path:out+'/mobile-development.png'});
 assert.deepEqual(errors,[]);
 writeFileSync(out+'/browser-check.json',JSON.stringify({seed:50000,modeSelection:true,mobileDevelopment:true,dimensions,errors},null,2)+'\n');
}finally{await browser.close();}

}
void main();
