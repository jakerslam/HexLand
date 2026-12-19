import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('.',import.meta.url));
const repo=resolve(root,'../..');
export default {
 plugins:[{name:'empty-lab-favicon',configureServer(server){server.middlewares.use((req,res,next)=>{if(req.url==='/favicon.ico'){res.statusCode=204;res.end();return;}next();});}}],
 root,publicDir:resolve(repo,'apps/web/public'),
 server:{host:'127.0.0.1',port:47931,fs:{allow:[repo]}},
 build:{copyPublicDir:false}
};
