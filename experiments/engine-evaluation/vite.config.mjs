import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('.',import.meta.url));
const repo=resolve(root,'../..');
export default {
 root,publicDir:resolve(repo,'apps/web/public'),
 server:{host:'127.0.0.1',port:47931,fs:{allow:[repo]}},
 build:{copyPublicDir:false}
};
