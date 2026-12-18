// Local HTTPS integration test. Requires Redis binaries, OpenSSL and Playwright Chromium.
import {createServer} from 'node:https';
import {readFile,mkdir,mkdtemp,rm,access} from 'node:fs/promises';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {tmpdir} from 'node:os';
import {join,resolve,extname} from 'node:path';
import {randomBytes,createHash} from 'node:crypto';
import {Readable} from 'node:stream';
import {chromium} from 'playwright';
import {createGateway} from '../auth/gateway.mjs';
import {evalScript} from '../auth/redis.mjs';
import assert from 'node:assert/strict';

const exec=promisify(execFile),dir=await mkdtemp(join(tmpdir(),'hex-browser-'));
const serverBin=process.env.HEX_TEST_REDIS_SERVER,cli=process.env.HEX_TEST_REDIS_CLI;
if(!serverBin||!cli)throw Error('Set HEX_TEST_REDIS_SERVER and HEX_TEST_REDIS_CLI');
const socket=join(dir,'redis.sock');
const redisProcess=spawn(serverBin,['--port','0','--unixsocket',socket,'--save','','--appendonly','no'],{stdio:'ignore'});
let server,browser;
try{
 for(let i=0;i<100;i++){try{await access(socket);break;}catch{await new Promise(r=>setTimeout(r,25));}}
 const redis=async(...args)=>JSON.parse((await exec(cli,['-s',socket,'--json',...args.map(String)])).stdout);
 const code=randomBytes(24).toString('base64url'),ns='browser-test';
 const digest=createHash('sha256').update(code).digest('hex');
 await evalScript(redis,'create',[ns+':invite:'+digest,ns+':invite-id:test',ns+':invites'],['test',0,0]);
 const gateway=createGateway({HEX_AUTH_NAMESPACE:ns,HEX_SESSION_SECRET:randomBytes(32).toString('hex'),HEX_REDIS_REST_URL:'https://example.test',HEX_REDIS_REST_TOKEN:'test',HEX_PUBLIC_VERSION:'Local test build'},{redisOverride:redis});
 const key=join(dir,'key.pem'),cert=join(dir,'cert.pem');
 await exec('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','1','-subj','/CN=127.0.0.1']);
 const root=resolve('apps/web/dist');
 const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2'};
 server=createServer({key:await readFile(key),cert:await readFile(cert)},async(req,res)=>{
  try{
   const url='https://'+req.headers.host+req.url;
   const request=new Request(url,{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Readable.toWeb(req),duplex:'half'})});
   const response=await gateway(request);
   if(response){
    res.statusCode=response.status;
    for(const [k,v] of response.headers)if(k!=='set-cookie')res.setHeader(k,v);
    const cookies=response.headers.getSetCookie();if(cookies.length)res.setHeader('set-cookie',cookies);
    res.end(Buffer.from(await response.arrayBuffer()));return;
   }
   const path=decodeURIComponent(new URL(url).pathname);
   const file=resolve(root,'.'+(path==='/'?'/index.html':path));
   if(!file.startsWith(root+'/')){res.writeHead(403).end();return;}
   const data=await readFile(file);res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.setHeader('Cache-Control','private, no-store');res.end(data);
  }catch{res.writeHead(404).end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='https://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
 const out=resolve('docs/visuals/alpha-invitations');await mkdir(out,{recursive:true});
 for(const mobile of [false,true]){
  const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:mobile?{width:390,height:844}:{width:1280,height:800},...(mobile?{isMobile:true,hasTouch:true}:{})});
  const page=await context.newPage();await page.goto(base);
  await page.getByLabel('Invitation code').waitFor();
  await page.screenshot({path:join(out,mobile?'mobile-invitation.png':'desktop-invitation.png')});
  if(process.env.HEX_TEST_LOGIN_ONLY==='1'){await context.close();continue;}
  assert.equal((await context.request.get(base+'/assets/private.glb')).status(),401);
  await page.getByLabel('Invitation code').fill('invalid');
  await page.getByRole('button',{name:'Enter World'}).click();
  await page.getByRole('alert').getByText('That invitation code is invalid.').waitFor();
  await page.getByLabel('Invitation code').fill(code);
  await page.getByRole('button',{name:'Enter World'}).click();
  if(mobile){
   await page.getByRole('heading',{name:'Rotate your device'}).waitFor({timeout:60000});
   await page.setViewportSize({width:844,height:390});
  }
  await page.getByRole('button',{name:'New Game',exact:true}).click({timeout:120000});
  await page.getByRole('button',{name:/Start Game/}).click({timeout:60000});
  await page.locator('.build-drawer-toggle').waitFor({timeout:120000});
  if(!mobile)await page.screenshot({path:join(out,'desktop-game.png'),timeout:120000});
  await page.reload({waitUntil:'domcontentloaded',timeout:120000});
  await page.getByRole('button',{name:'Load Game',exact:true}).click({timeout:120000});
  assert.ok(await page.getByText('Save 1',{exact:true}).count());
  await page.getByRole('button',{name:/Back/}).click();
  await page.getByRole('button',{name:'Sign out'}).click();
  await page.getByLabel('Invitation code').waitFor();
  await page.getByLabel('Invitation code').fill(code);
  await page.getByRole('button',{name:'Enter World'}).click();
  await page.getByRole('button',{name:'Load Game',exact:true}).click({timeout:120000});
  assert.ok(await page.getByText('Save 1',{exact:true}).count());
  console.log(mobile?'Mobile invitation, save and signout passed':'Desktop invitation, save and signout passed');
  await context.close();
 }
}finally{
 await browser?.close();server?.close();redisProcess.kill();await rm(dir,{recursive:true,force:true});
}
