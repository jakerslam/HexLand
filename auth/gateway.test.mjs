import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,rm,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash,randomBytes} from 'node:crypto';
import {createGateway} from './gateway.mjs';
import {evalScript} from './redis.mjs';

const exec=promisify(execFile);
const hash=s=>createHash('sha256').update(s).digest('hex');
const cli=process.env.HEX_TEST_REDIS_CLI;
const server=process.env.HEX_TEST_REDIS_SERVER;

test('invitation gateway with real Redis',{skip:!cli||!server},async t=>{
 const dir=await mkdtemp(join(tmpdir(),'hex-auth-')),socket=join(dir,'redis.sock');
 const processHandle=spawn(server,['--port','0','--unixsocket',socket,'--save','','--appendonly','no'],{stdio:'ignore'});
 t.after(async()=>{processHandle.kill();await rm(dir,{recursive:true,force:true});});
 for(let i=0;i<100;i++){try{await access(socket);break;}catch{await new Promise(r=>setTimeout(r,25));}}
 const redis=async(...args)=>JSON.parse((await exec(cli,['-s',socket,'--json',...args.map(String)])).stdout);
 const ns='test-alpha',secret=randomBytes(32).toString('hex');
 let time=1700000000;
 const env={HEX_AUTH_NAMESPACE:ns,HEX_SESSION_SECRET:secret,HEX_REDIS_REST_URL:'https://example.test',HEX_REDIS_REST_TOKEN:'test'};
 const gateway=createGateway(env,{redisOverride:redis,now:()=>time});
 const req=(path,options={})=>gateway(new Request('https://alpha.test'+path,options));
 const post=(path,code,extra={})=>req(path,{method:'POST',headers:{origin:'https://alpha.test','content-type':'application/x-www-form-urlencoded','x-vercel-forwarded-for':extra.ip||'1.2.3.4',...(extra.cookie?{cookie:extra.cookie}:{})},body:new URLSearchParams({code})});
 async function invite(code,{expires=0,limit=0,id='test'}={}){
  const key=ns+':invite:'+hash(code);
  await evalScript(redis,'create',[key,ns+':invite-id:'+id,ns+':invites'],[id,expires,limit]);
 }
 const cookies=r=>r.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');
 const code='abcdefghijklmnopqrstuvwx1234';
 await t.test('missing configuration and unauthorized paths fail closed',async()=>{
  const broken=createGateway({},{redisOverride:redis});
  assert.equal((await broken(new Request('https://alpha.test/'))).status,503);
  assert.equal((await req('/')).headers.get('location'),'/auth');
  assert.equal((await req('/bundles/game.js')).status,401);
  assert.equal((await req('/assets/model.glb')).status,401);
  assert.equal((await req('/auth')).status,200);
  assert.equal((await req('/auth/redeem',{method:'POST'})).status,403);
 });
 await t.test('invalid, expired and revoked invitations',async()=>{
  assert.match(await (await post('/auth/redeem',code)).text(),/invalid/);
  await invite(code,{expires:time-1,id:'expired'});
  assert.match(await (await post('/auth/redeem',code)).text(),/expired/);
  await redis('DEL',ns+':invite:'+hash(code));
  await invite(code,{id:'revoked'});
  await evalScript(redis,'revoke',[ns+':invite-id:revoked'],[]);
  assert.match(await (await post('/auth/redeem',code)).text(),/revoked/);
 });
 await t.test('atomic use limits under concurrent redemption',async()=>{
  await redis('DEL',ns+':invite:'+hash(code));
  await invite(code,{limit:1,id:'limited'});
  const results=await Promise.all(Array.from({length:8},(_,i)=>post('/auth/redeem',code,{ip:'10.0.0.'+i})));
  assert.equal(results.filter(r=>r.status===303).length,1);
  assert.equal(await redis('HGET',ns+':invite:'+hash(code),'count'),'1');
  await redis('DEL',ns+':invite:'+hash(code));
  await invite(code,{id:'shared'});
 });
 let session;
 await t.test('session survives refresh and protects assets',async()=>{
  const response=await post('/auth/redeem',code,{ip:'session'});
  assert.equal(response.status,303);
  assert.ok(response.headers.getSetCookie().every(s=>s.includes('Secure')&&s.includes('HttpOnly')&&s.includes('SameSite=Lax')));
  session=cookies(response);
  assert.equal(await req('/',{headers:{cookie:session}}),null);
  assert.equal(await req('/assets/model.glb',{headers:{cookie:session}}),null);
  const renewed=await post('/auth/refresh','',{cookie:session});
  assert.equal(renewed.status,204);
  assert.ok(renewed.headers.getSetCookie().length);
  assert.equal((await req('/assets/model.glb',{headers:{cookie:session.replace(/(__Host-hex-access=[^.]+\.)(.)/,(_,prefix,char)=>prefix+(char==='A'?'B':'A'))}})).status,401);
 });
 await t.test('revocation blocks navigation and refresh; grants expire promptly',async()=>{
  await evalScript(redis,'revoke',[ns+':invite-id:shared'],[]);
  assert.equal((await req('/',{headers:{cookie:session}})).headers.get('location'),'/auth');
  assert.equal((await post('/auth/refresh','',{cookie:session})).status,401);
  time+=121;
  assert.equal((await req('/assets/model.glb',{headers:{cookie:session}})).status,401);
 });
 await t.test('session expiry and signout',async()=>{
  await redis('DEL',ns+':invite:'+hash(code));await invite(code,{id:'fresh'});
  const response=await post('/auth/redeem',code,{ip:'fresh'});session=cookies(response);
  const signedOut=await post('/auth/signout','',{cookie:session});
  assert.equal(signedOut.status,303);
  assert.equal((await post('/auth/refresh','',{cookie:session})).status,401);
  const another=await post('/auth/redeem',code,{ip:'expiry'});session=cookies(another);
  time+=31*86400;
  assert.equal((await post('/auth/refresh','',{cookie:session})).status,401);
 });
 await t.test('rate limits persist across gateway instances',async()=>{
  const other=createGateway(env,{redisOverride:redis,now:()=>time});
  for(let i=0;i<12;i++)await post('/auth/redeem','invalid',{ip:'ratelimit'});
  const response=await other(new Request('https://alpha.test/auth/redeem',{method:'POST',headers:{origin:'https://alpha.test','content-type':'application/x-www-form-urlencoded','x-vercel-forwarded-for':'ratelimit'},body:'code=invalid'}));
  assert.match(await response.text(),/Too many attempts/);
 });
 await t.test('namespace isolation',async()=>{
  const isolated=createGateway({...env,HEX_AUTH_NAMESPACE:'development'},{redisOverride:redis,now:()=>time});
  const r=await isolated(new Request('https://alpha.test/auth/redeem',{method:'POST',headers:{origin:'https://alpha.test','content-type':'application/x-www-form-urlencoded','x-vercel-forwarded-for':'isolated'},body:new URLSearchParams({code})}));
  assert.match(await r.text(),/invalid/);
 });
});
