import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const out='docs/assets/standard-browser-matches';mkdirSync(out,{recursive:true});
 const results=[];
 try{
  for(const scenario of ['Land Ho!','Pirate Lairs','Fish for Catan','Spices for Catan','Explorers & Pirates']){
   const errors:string[]=[],start=Date.now();
   const page=await browser.newPage({viewport:{width:960,height:720}});
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,soundEffects:false,music:false,graphicsQuality:'low',worldLighting:'fixed'})));
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
   await page.getByRole('button',{name:'New Game'}).click();
   await page.getByRole('combobox',{name:'Game mode'}).click();
   await page.getByRole('option',{name:/^Explorers & Pirates/}).click();
   await page.getByRole('combobox',{name:'Explorers & Pirates scenario'}).click();
   await page.getByRole('option',{name:scenario,exact:true}).click();
   const first=page.getByRole('switch',{name:/Player 1:/});
   if(await first.getAttribute('aria-checked')==='true')await first.click();
   await page.getByRole('button',{name:/Start Game/}).click();
   const resultsDialog=page.getByRole('dialog',{name:'Game results'});
   await resultsDialog.waitFor({timeout:900000});
   const slug=scenario.toLowerCase().replace(/[^a-z]+/g,'-').replace(/-$/,'');
   await page.screenshot({path:out+'/expedition-'+slug+'-victory.png'});
   const details=await resultsDialog.innerText();
   assert.match(details,/wins!/);assert.deepEqual(errors,[]);
   await resultsDialog.getByRole('button',{name:'Main menu'}).click();
   await page.getByRole('button',{name:'New Game'}).waitFor();
   results.push({scenario,seconds:Math.round((Date.now()-start)/1000),details,errors});
   writeFileSync(out+'/explorers-pirates-result.json',JSON.stringify({method:'Desktop browser, all-AI games through the player interface; no human playtest',results},null,2)+'\n');
   await page.close();
  }
 }finally{await browser.close();}
}
void main();
