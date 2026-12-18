import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const out=process.env.HEX_EVIDENCE_DIR??'docs/visuals/scenarios';mkdirSync(out,{recursive:true});
 try{
  for(const [device,viewport,mobile] of [['desktop',{width:1280,height:800},false],['mobile',{width:844,height:390},true]] as const){
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,soundEffects:false,music:false,graphicsQuality:'low'}));});
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
   const ui=mobile&&await page.locator('#hexland-landscape-viewport').count()?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'New Game'}).click();
   await ui.getByText('3–4 players · Introductory').waitFor();
   for(const title of ['Classic','Seafarers','Cities & Knights','Traders & Barbarians','Explorers & Pirates']){
    await ui.getByRole('button',{name:new RegExp('^'+title)}).waitFor();
   }
   const select=async(label:string,option:RegExp)=>{
    await ui.getByRole('combobox',{name:label}).click();
    try{await ui.getByRole('option',{name:option}).click({timeout:5000});}
    catch(error){console.error('Options:',await ui.getByRole('option').allTextContents());await page.screenshot({path:'/tmp/hex-brief-failure.png'});throw error;}
   };
   for(const [mode,label,options] of [
    ['Seafarers','Seafarers scenario',['Heading for New Shores','The Four Islands','Through the Desert','The Forgotten Tribe','The Fog Islands','New World','Integrated Seafarers','Maritime expansion','Exploration','The Wonders of Catan','Wonders · HexLand variant','Cloth trade','The Pirate Islands','Custom']],
    ['Traders & Barbarians','Traders & Barbarians scenario',['Rivers of Catan','Merchant Trains','The Caravans','The Fishermen of Catan','Barbarian Attack','Traders & Barbarians']],
    ['Explorers & Pirates','Explorers & Pirates scenario',['Land Ho!','Pirate Lairs','Fish for Catan','Spices for Catan','Explorers & Pirates']]
   ] as const){
    await ui.getByRole('button',{name:new RegExp('^'+mode)}).click();
    await ui.getByRole('img',{name:'Current mode board preview'}).waitFor();
    const choices=mobile?options.slice(0,1):options;
    for(const option of choices){
     await select(label,new RegExp('^'+option.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$'));
     assert.equal((await ui.getByRole('combobox',{name:label}).innerText()).trim(),option);
     await ui.getByRole('img',{name:'Seeded scenario board preview'}).waitFor();
     assert.equal(await ui.locator('.scenario-brief').count(),1);
     await ui.getByText(/Victory target · \d+ points/).waitFor();
    }
    await page.screenshot({path:out+'/'+mode.split(' ')[0].toLowerCase()+'-'+device+'.png'});
   }
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close();}
}
void main();
