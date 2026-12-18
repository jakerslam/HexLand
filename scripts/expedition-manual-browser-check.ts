import {chromium} from 'playwright';
import assert from 'node:assert/strict';

async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const [viewport,mobile] of [[{width:1280,height:800},false],[{width:844,height:390},true]] as const){
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,soundEffects:false,music:false,graphicsQuality:'low'})));
   await page.goto(process.env.HEX_URL??'http://127.0.0.1:4173/');
   const ui=mobile?page.frameLocator('#hexland-landscape-viewport'):page;
   await ui.getByRole('button',{name:'New Game'}).click();
   await ui.getByRole('combobox',{name:'Game mode'}).click();
   await ui.getByRole('option',{name:/^Explorers & Pirates/}).click();
   await ui.getByRole('combobox',{name:'Explorers & Pirates scenario'}).click();
   await ui.getByRole('option',{name:'Explorers & Pirates',exact:true}).click();
   await ui.getByRole('button',{name:/Start Game/}).click();
   await ui.getByRole('button',{name:'Manual',exact:true}).click();
   const dialog=ui.getByRole('dialog',{name:'Expedition manual'});
   await dialog.waitFor();
   for(const heading of ['Construction costs','Ships and discovery','Gold and trade','Pirates and lairs','Fishing','Spice trade'])
    assert.equal(await dialog.getByRole('heading',{name:heading}).count(),1);
   assert.equal(await dialog.getByText('Harbor settlement',{exact:true}).count(),1);
   const size=await (mobile?page.frames()[1]!:page).evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
   assert.equal(size[0],size[1]);assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
}
void main();
