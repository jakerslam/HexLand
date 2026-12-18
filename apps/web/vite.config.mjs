import {defineConfig} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {resolveReleaseVersion} from '../../scripts/release-version.mjs';
function revision(){try{return execFileSync('git',['rev-parse','--short=12','HEAD'],{encoding:'utf8'}).trim();}catch{return 'unknown';}}
const channel=process.env.HEX_BUILD_CHANNEL==='alpha'?'alpha':'development';
const packageVersion=resolveReleaseVersion();
const buildId=(process.env.HEX_BUILD_ID||process.env.VERCEL_GIT_COMMIT_SHA||process.env.CF_PAGES_COMMIT_SHA||process.env.GITHUB_SHA||revision()).slice(0,12);

/** Explicit Ocean Lab recordings can be saved to the local development checkout. */
export default defineConfig({
 define:{
  __HEX_DEV_TOOLS__:JSON.stringify(channel==='development'),
  __HEX_INVITE_AUTH__:JSON.stringify(channel==='alpha'&&process.env.HEX_INVITE_AUTH==='1'),
  __HEX_BUILD_CHANNEL__:JSON.stringify(channel),
  __HEX_BUILD_ID__:JSON.stringify(buildId),
  __HEX_BUILD_VERSION__:JSON.stringify(`v${packageVersion}+${buildId}`)
 },
 build:{rollupOptions:{output:{
  entryFileNames:'bundles/[name]-[hash].js',
  chunkFileNames:'bundles/[name]-[hash].js',
  assetFileNames:'bundles/[name]-[hash][extname]',
  manualChunks(id){
   const path=id.replaceAll('\\','/');
   if(path.includes('/node_modules/three/'))return 'three';
   if(/\/node_modules\/(react|react-dom|scheduler)\//.test(path))return 'react';
  }
 }}},
 plugins:[{
  name:'hexland-local-ocean-capture',
  generateBundle(){
   this.emitFile({type:'asset',fileName:'build-channel.json',source:JSON.stringify({channel,inviteAuth:channel==='alpha'&&process.env.HEX_INVITE_AUTH==='1',buildId,version:packageVersion})});
  },
  configureServer(server){
   const benchmark=async(req,res)=>{
    const remote=req.socket.remoteAddress;
    if(req.method!=='POST'||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote??'')||!req.headers['content-type']?.startsWith('application/json')){res.statusCode=403;res.end();return;}
    const origin=req.headers.origin;
    if(origin){try{if(new URL(origin).host!==req.headers.host){res.statusCode=403;res.end();return;}}catch{res.statusCode=403;res.end();return;}}
    try{const chunks=[];let bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>1024*1024){res.statusCode=413;res.end();return;}chunks.push(chunk);}
     const data=JSON.parse(Buffer.concat(chunks).toString());if(!Array.isArray(data.results)){res.statusCode=400;res.end();return;}
     const environment=req.originalUrl?.includes('environment');const dir=fileURLToPath(new URL(environment?'../../docs/assets/environment/':'../../docs/assets/ocean/',import.meta.url));await mkdir(dir,{recursive:true});await writeFile(dir+'benchmark-'+Date.now()+'.json',JSON.stringify(data,null,2));res.end('saved');
    }catch{res.statusCode=500;res.end();}
   };
   server.middlewares.use('/__ocean-lab/benchmark',benchmark);
   server.middlewares.use('/__environment-lab/benchmark',benchmark);
   const recording=async(req,res)=>{
    const remote=req.socket.remoteAddress;
    if(req.method!=='POST'||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote??'')||!req.headers['content-type']?.startsWith('video/webm')){res.statusCode=403;res.end();return;}
    const origin=req.headers.origin;
    if(origin){try{if(new URL(origin).host!==req.headers.host){res.statusCode=403;res.end();return;}}catch{res.statusCode=403;res.end();return;}}
    const chunks=[];let bytes=0;
    try{
     for await(const chunk of req){bytes+=chunk.length;if(bytes>30*1024*1024){res.statusCode=413;res.end();return;}chunks.push(chunk);}
     const environment=req.originalUrl?.includes('environment');const dir=fileURLToPath(new URL(environment?'../../docs/assets/environment/':'../../docs/assets/ocean/',import.meta.url));await mkdir(dir,{recursive:true});
     const name=(environment?'environment-motion-':'ocean-motion-')+Date.now()+'.webm';await writeFile(dir+name,Buffer.concat(chunks));
     res.setHeader('Content-Type','application/json');res.end(JSON.stringify({name}));
    }catch{res.statusCode=500;res.end();}
   };
   server.middlewares.use('/__ocean-lab/recording',recording);
   server.middlewares.use('/__environment-lab/recording',recording);
   server.middlewares.use('/__environment-lab/frame',async(req,res)=>{
    const origin=req.headers.origin,remote=req.socket.remoteAddress;
    if(req.method!=='POST'||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote??'')||!req.headers['content-type']?.startsWith('image/png')){res.statusCode=403;res.end();return;}
    if(origin){try{if(new URL(origin).host!==req.headers.host){res.statusCode=403;res.end();return;}}catch{res.statusCode=403;res.end();return;}}
    try{
     const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>15*1024*1024){res.statusCode=413;res.end();return;}chunks.push(chunk);}
     const dir=fileURLToPath(new URL('../../docs/assets/environment/',import.meta.url));await mkdir(dir,{recursive:true});
     const name='environment-frame-'+Date.now()+'.png';await writeFile(dir+name,Buffer.concat(chunks));res.setHeader('Content-Type','application/json');res.end(JSON.stringify({name}));
    }catch{res.statusCode=500;res.end();}
   });
   server.middlewares.use('/__terrain-studio/capture',async(req,res)=>{
    const origin=req.headers.origin,remote=req.socket.remoteAddress;
    if(req.method!=='POST'||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote??'')||!['image/png','video/webm'].some(t=>req.headers['content-type']?.startsWith(t))){res.statusCode=403;res.end();return;}
    if(origin){try{if(new URL(origin).host!==req.headers.host){res.statusCode=403;res.end();return;}}catch{res.statusCode=403;res.end();return;}}
    try{
     const chunks=[];let size=0;
     for await(const chunk of req){size+=chunk.length;if(size>30*1024*1024){res.statusCode=413;res.end();return;}chunks.push(chunk);}
     const video=req.headers['content-type']?.startsWith('video/'),flat=req.headers['x-terrain-reference']==='flat';
     const dir=fileURLToPath(new URL('../../docs/assets/terrain/',import.meta.url));await mkdir(dir,{recursive:true});
     const name=(flat?'flat-reference':'elevated')+'-'+Date.now()+(video?'.webm':'.png');
     await writeFile(dir+name,Buffer.concat(chunks));res.setHeader('Content-Type','application/json');res.end(JSON.stringify({name}));
    }catch{res.statusCode=500;res.end();}
   });
  }
 }]
});
