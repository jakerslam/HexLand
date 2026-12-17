import {cp,mkdir,rm,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

// Vercel Build Output API v3. Only the built static application is uploaded.
const output=resolve('.vercel/output');
await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
await cp(resolve('apps/web/dist'),resolve(output,'static'),{recursive:true});
await writeFile(resolve(output,'config.json'),JSON.stringify({
 version:3,
 routes:[
  {src:'/bundles/(.*)',headers:{'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'},continue:true},
  {src:'/(.*)',headers:{'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Robots-Tag':'noindex, nofollow'},continue:true},
  {handle:'filesystem'},
  {src:'/',dest:'/index.html',headers:{'Cache-Control':'no-cache'}}
 ]
},null,2));
