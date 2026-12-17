import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1000,height:760}});
 await page.addInitScript(()=>localStorage.setItem('hexlands-settings',JSON.stringify({staticMenu:true,graphicsQuality:'low',soundEffects:false,music:false,ambienceEnabled:false})));
 await page.route('**/assets/buildings/hexland-village.glb*',route=>route.abort());
 await page.goto(process.env.HEX_URL??'http://127.0.0.1:4219/');
 await page.getByRole('button',{name:'New Game',exact:true}).click({timeout:120000});
 await page.getByRole('button',{name:'Start Game'}).click();
 await page.getByText('Some models could not load.',{exact:false}).waitFor({timeout:120000});
 await page.locator('.cloud-transition').waitFor({state:'hidden',timeout:120000});
 assert.ok(await page.locator('.world-view canvas').isVisible());
 await page.unroute('**/assets/buildings/hexland-village.glb*');
 await page.getByRole('button',{name:'Reload',exact:true}).click({timeout:120000});
 await page.getByRole('button',{name:'Load Game'}).waitFor({timeout:120000});
 console.log('Failed model recovered with a visible board and reload control.');
}finally{await browser.close();}
