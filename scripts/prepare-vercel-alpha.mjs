import {build} from 'esbuild';
import {cp,mkdir,rm,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const output=resolve('.vercel/output'),fn=resolve(output,'functions/_middleware.func');
const buildInfo=JSON.parse(await readFile('apps/web/dist/build-channel.json','utf8'));
if(buildInfo.channel!=='alpha'||!buildInfo.inviteAuth)throw Error('Build alpha with HEX_INVITE_AUTH=1 before preparing protected output');
await rm(output,{recursive:true,force:true});
await mkdir(fn,{recursive:true});
await cp(resolve('apps/web/dist'),resolve(output,'static'),{recursive:true});
// _headers is a Cloudflare convention. Vercel policy is defined below.
await rm(resolve(output,'static/_headers'),{force:true});
const version=process.env.HEX_PUBLIC_VERSION||'Alpha · '+buildInfo.buildId;
const envNames=['HEX_AUTH_NAMESPACE','HEX_SESSION_SECRET','HEX_REDIS_REST_URL','HEX_REDIS_REST_TOKEN','HEX_SESSION_DAYS','HEX_BRAND_NAME','HEX_BRAND_TAGLINE'];
const envSource=envNames.map(k=>`${k}:process.env.${k}`).join(',');
await build({
 stdin:{contents:`import {createGateway} from './auth/gateway.mjs';
 const gateway=createGateway({${envSource},HEX_PUBLIC_VERSION:${JSON.stringify(version)}});
 export default async function middleware(request){return (await gateway(request))||new Response(null,{headers:{'x-middleware-next':'1'}});}`,
 resolveDir:process.cwd(),sourcefile:'hexland-middleware.mjs'},
 outfile:resolve(fn,'index.js'),bundle:true,format:'esm',platform:'browser',target:'es2022',
});
await writeFile(resolve(fn,'.vc-config.json'),JSON.stringify({runtime:'edge',entrypoint:'index.js',envVarsInUse:envNames}));
await writeFile(resolve(output,'config.json'),JSON.stringify({version:3,routes:[
 {src:'/(.*)',middlewarePath:'_middleware',continue:true},
 {src:'/(.*)',headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Robots-Tag':'noindex, nofollow'},continue:true},
 {handle:'filesystem'},
 {src:'/',dest:'/index.html'},
 {src:'/(.*)',status:404}
]},null,2));
console.log('Prepared invitation-protected Vercel output');
