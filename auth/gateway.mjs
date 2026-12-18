import {redisClient,evalScript} from './redis.mjs';

const enc=new TextEncoder(),dec=new TextDecoder();
const sessionCookie='__Host-hex-session',accessCookie='__Host-hex-access';
const accessSeconds=120;
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const hash=async value=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(value))));
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const unb64=value=>Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
const cookie=(name,value,seconds)=>`${name}=${value}; Path=/; Max-Age=${seconds}; Secure; HttpOnly; SameSite=Lax`;
const cookies=request=>Object.fromEntries((request.headers.get('cookie')||'').split(';').map(x=>x.trim().split('=')).filter(x=>x.length===2));
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Robots-Tag':'noindex, nofollow'};
const reply=(body,status=200,extra={})=>new Response(body,{status,headers:{...headers,...extra}});
const redirect=path=>reply(null,303,{Location:path});
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const messages={invalid:'That invitation code is invalid.',expired:'This invitation has expired.',revoked:'This invitation has been revoked.',used:'This invitation has reached its use limit.',rate:'Too many attempts. Please try again later.',unavailable:'Invitation access is temporarily unavailable.'};
function login(message='',version='',brand='HexLand',tagline=''){
 return reply(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#101b1d"><title>${escape(brand)} Private Alpha</title><style>
 *{box-sizing:border-box;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input,textarea{-webkit-user-select:text;user-select:text}body{margin:0;min-height:100dvh;display:grid;place-items:center;background:radial-gradient(ellipse at 75% 15%,#426f78 0%,transparent 48%),radial-gradient(ellipse at 15% 85%,#344a36 0%,transparent 45%),#142528;color:#f8e8c7;font-family:system-ui,sans-serif;padding:24px}
 body:before{content:"";position:fixed;inset:-20%;pointer-events:none;background:radial-gradient(ellipse at 15% 30%,#b5d2cf16,transparent 24%),radial-gradient(ellipse at 80% 65%,#d9e2cc18,transparent 25%);animation:drift 24s ease-in-out infinite alternate}
 @keyframes drift{to{transform:translateX(12%)}}@media(prefers-reduced-motion:reduce){body:before{animation:none}}
 .landscape{position:fixed;bottom:0;left:0;width:100%;height:52%;pointer-events:none;opacity:.7}
 main{position:relative;width:min(420px,100%);padding:clamp(24px,6vw,44px);border:1px solid #b7a58066;border-radius:18px;background:#172729e8;box-shadow:0 16px 55px #080f1280}
 .eyebrow{font-size:12px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#ddc58d}
 h1{font:900 clamp(43px,11vw,70px)/1 Georgia,serif;text-transform:uppercase;letter-spacing:.02em;margin:12px 0 4px;text-shadow:0 3px #66502f}
 p{color:#e1d4b5;line-height:1.5}label{display:block;font-weight:650;margin:22px 0 7px}
 input,button{width:100%;min-height:48px;border-radius:8px;font:inherit;padding:10px 13px}
 input{background:#eee4cd;color:#302b24;border:1px solid #c1ae88}button{margin-top:12px;background:#62844a;color:#fff5dd;border:1px solid #afc487;font-weight:750;cursor:pointer}
 input:focus-visible,button:focus-visible{outline:3px solid #e6c57a;outline-offset:2px}.error{color:#ffb6a5;font-size:14px}.foot{font-size:12px;color:#c6b99b;margin:20px 0 0}
 </style></head><body><svg class="landscape" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#334a4e" d="M0 230 115 125 190 188 310 45 416 166 520 83 632 205 750 115 840 184 980 55 1100 180 1200 115V360H0Z"/><path fill="#536660" d="m195 194 115-149 106 121-91-68-29 37-42 9Zm700-7 85-132 120 125-110-78-32 46Z"/><path fill="#384d39" d="M0 230Q180 175 340 238T670 215T960 220T1200 195V360H0Z"/><path fill="#233a31" d="m25 243 18-51 18 51h-9v12H34v-12Zm70 0 16-45 16 45h-8v12H103v-12Zm970-15 20-58 20 58h-10v14h-20v-14Z"/><path fill="#294a52" d="M0 291q150-16 300 0t300 0 300 0 300 0v69H0Z"/><path fill="none" stroke="#749493" stroke-opacity=".5" stroke-width="3" d="M0 315q150-12 300 0t300 0 300 0 300 0M0 342q150-9 300 0t300 0 300 0 300 0"/></svg><main><div class="eyebrow">Private Alpha</div><h1>${escape(brand)}</h1>${tagline?'<p>'+escape(tagline)+'</p>':''}<form method="post" action="/auth/redeem"><label for="code">Invitation code</label><input id="code" name="code" autocomplete="one-time-code" autocapitalize="off" spellcheck="false" required maxlength="128"><button type="submit">Enter World</button></form>${message?'<p class="error" role="alert">'+escape(message)+'</p>':''}<p class="foot">${escape(version)}</p></main><script>document.querySelector('form').addEventListener('submit',function(){var b=this.querySelector('button');b.textContent='Validating…';b.disabled=true})</script></body></html>`,200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"});
}
export function createGateway(env,{fetcher=fetch,now=()=>Math.floor(Date.now()/1000),redisOverride}={}){
 const ns=env.HEX_AUTH_NAMESPACE;
 const secret=env.HEX_SESSION_SECRET;
 const valid=typeof ns==='string'&&/^[a-z0-9-]{1,40}$/.test(ns)&&typeof secret==='string'&&/^[a-f0-9]{64}$/i.test(secret)&&!!env.HEX_REDIS_REST_URL&&!!env.HEX_REDIS_REST_TOKEN;
 const version=env.HEX_PUBLIC_VERSION||'Private Alpha';
 const page=(message='')=>login(message,version,env.HEX_BRAND_NAME,env.HEX_BRAND_TAGLINE);
 const days=Number(env.HEX_SESSION_DAYS||30);
 let redis,key;
 async function init(){
  if(!valid||!Number.isInteger(days)||days<1||days>90)throw Error('Auth not configured');
  redis??=redisOverride||redisClient(env.HEX_REDIS_REST_URL,env.HEX_REDIS_REST_TOKEN,fetcher);
  key??=await crypto.subtle.importKey('raw',Uint8Array.from(secret.match(/../g),x=>parseInt(x,16)),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
 }
 const sign=async value=>b64(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(value))));
 async function access(sid,expires){
  const payload=b64(enc.encode(JSON.stringify({sid,ns,exp:Math.min(now()+accessSeconds,expires)})));
  return payload+'.'+await sign(payload);
 }
 async function verify(token){
  try{
   const [payload,sig,...rest]=(token||'').split('.');
   if(!payload||!sig||rest.length||token.length>1024||!await crypto.subtle.verify('HMAC',key,unb64(sig),enc.encode(payload)))return null;
   const p=JSON.parse(dec.decode(unb64(payload)));
   return p.ns===ns&&/^[a-f0-9]{64}$/.test(p.sid)&&Number.isInteger(p.exp)&&p.exp>now()?p:null;
  }catch{return null;}
 }
 async function getSession(raw){
  if(!/^[a-f0-9]{64}$/.test(raw||''))return null;
  const sid=await hash(raw);
  const data=await evalScript(redis,'session',[ns+':session:'+sid],[now()]);
  if(!data)return null;
  const s=JSON.parse(data);
  return {sid,expires:s.expires};
 }
 const setCookies=async(raw,sid,expires)=>{
  const h=new Headers(headers);
  h.append('Set-Cookie',cookie(sessionCookie,raw,Math.max(0,expires-now())));
  h.append('Set-Cookie',cookie(accessCookie,await access(sid,expires),Math.min(accessSeconds,Math.max(0,expires-now()))));
  h.set('Location','/');
  return new Response(null,{status:303,headers:h});
 };
 function clear(){
  const h=new Headers(headers);h.append('Set-Cookie',cookie(sessionCookie,'',0));h.append('Set-Cookie',cookie(accessCookie,'',0));h.set('Location','/auth');
  return new Response(null,{status:303,headers:h});
 }
 return async function gateway(request){
  const url=new URL(request.url),path=url.pathname,method=request.method,c=cookies(request);
  // Fail closed even if a previously issued cookie is presented.
  try{await init();}catch{return path==='/auth'&&method==='GET'?page(messages.unavailable):reply('Access unavailable',503);}
  const sameOrigin=()=>request.headers.get('origin')===url.origin;
  try{
   if(path==='/auth'&&method==='GET')return page();
   if(path==='/auth/redeem'&&method==='POST'){
    if(!sameOrigin())return reply('Forbidden',403);
    const length=Number(request.headers.get('content-length')||0);
    if(length>1024||!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return reply('Bad request',400);
    const reader=request.body?.getReader();let body='',size=0;
    if(!reader)return reply('Bad request',400);
    for(;;){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>1024){await reader.cancel();return reply('Bad request',400);}body+=dec.decode(part.value,{stream:true});}
    const code=new URLSearchParams(body).get('code')?.trim()||'';
    const ip=request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-forwarded-for')||'unknown';
    const ipKey=await sign('ip:'+ip.split(',')[0].trim());
    const counts=await Promise.all([
     evalScript(redis,'rate',[ns+':rate:ip:'+ipKey],[900]),
     evalScript(redis,'rate',[ns+':rate:global'],[60])
    ]);
    if(counts[0]>12||counts[1]>300)return page(messages.rate);
    if(!/^[A-Za-z0-9_-]{24,128}$/.test(code))return page(messages.invalid);
    const invite=ns+':invite:'+await hash(code),raw=random(),sid=await hash(raw),expires=now()+days*86400;
    const result=await evalScript(redis,'redeem',[invite,ns+':session:'+sid,ns+':sessions'],[now(),JSON.stringify({invite,expires}),days*86400,sid]);
    if(result!=='ok')return page(messages[result]||messages.invalid);
    return setCookies(raw,sid,expires);
   }
   if(path==='/auth/signout'&&method==='POST'){
    if(!sameOrigin())return reply('Forbidden',403);
    const raw=c[sessionCookie];if(/^[a-f0-9]{64}$/.test(raw||''))await redis('DEL',ns+':session:'+await hash(raw));
    return clear();
   }
   if(path==='/auth/refresh'&&(method==='GET'||method==='POST')){
    if(method==='POST'&&!sameOrigin())return reply('Forbidden',403);
    const session=await getSession(c[sessionCookie]);
    if(!session)return method==='POST'?reply('Session expired',401):clear();
    if(method==='POST'){
     const h=new Headers(headers);h.append('Set-Cookie',cookie(accessCookie,await access(session.sid,session.expires),Math.min(accessSeconds,session.expires-now())));
     return new Response(null,{status:204,headers:h});
    }
    return setCookies(c[sessionCookie],session.sid,session.expires);
   }
   if(path.startsWith('/auth/'))return reply('Not found',404);
   const grant=await verify(c[accessCookie]);
   const document=path==='/'||path.endsWith('.html')||(!path.split('/').pop()?.includes('.'));
   if(document){
    const session=await getSession(c[sessionCookie]);
    if(!session)return redirect('/auth');
    if(!grant||grant.sid!==session.sid)return redirect('/auth/refresh');
    return null;
   }
   if(!grant)return reply('Unauthorized',401);
   return null;
  }catch{return reply('Access unavailable',503);}
 };
}
