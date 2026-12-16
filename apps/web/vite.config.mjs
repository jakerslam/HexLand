import {defineConfig} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

/** Explicit Ocean Lab recordings can be saved to the local development checkout. */
export default defineConfig({
 plugins:[{
  name:'hexland-local-ocean-capture',
  configureServer(server){
   server.middlewares.use('/__ocean-lab/benchmark',async(req,res)=>{
    const remote=req.socket.remoteAddress;
    if(req.method!=='POST'||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote??'')||!req.headers['content-type']?.startsWith('application/json')){res.statusCode=403;res.end();return;}
    const origin=req.headers.origin;
    if(origin){try{if(new URL(origin).host!==req.headers.host){res.statusCode=403;res.end();return;}}catch{res.statusCode=403;res.end();return;}}
    try{const chunks=[];let bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>1024*1024){res.statusCode=413;res.end();return;}chunks.push(chunk);}
     const data=JSON.parse(Buffer.concat(chunks).toString());if(!Array.isArray(data.results)){res.statusCode=400;res.end();return;}
     const dir=fileURLToPath(new URL('../../docs/assets/ocean/',import.meta.url));await mkdir(dir,{recursive:true});await writeFile(dir+'benchmark-'+Date.now()+'.json',JSON.stringify(data,null,2));res.end('saved');
    }catch{res.statusCode=500;res.end();}
   });
   server.middlewares.use('/__ocean-lab/recording',async(req,res)=>{
    const remote=req.socket.remoteAddress;
    if(req.method!=='POST'||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote??'')||!req.headers['content-type']?.startsWith('video/webm')){res.statusCode=403;res.end();return;}
    const origin=req.headers.origin;
    if(origin){try{if(new URL(origin).host!==req.headers.host){res.statusCode=403;res.end();return;}}catch{res.statusCode=403;res.end();return;}}
    const chunks=[];let bytes=0;
    try{
     for await(const chunk of req){bytes+=chunk.length;if(bytes>30*1024*1024){res.statusCode=413;res.end();return;}chunks.push(chunk);}
     const dir=fileURLToPath(new URL('../../docs/assets/ocean/',import.meta.url));await mkdir(dir,{recursive:true});
     const name='ocean-motion-'+Date.now()+'.webm';await writeFile(dir+name,Buffer.concat(chunks));
     res.setHeader('Content-Type','application/json');res.end(JSON.stringify({name}));
    }catch{res.statusCode=500;res.end();}
   });
  }
 }]
});
