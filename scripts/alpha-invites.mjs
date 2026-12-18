import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {parseArgs} from 'node:util';
import {redisClient,evalScript} from '../auth/redis.mjs';

const {values,positionals}=parseArgs({allowPositionals:true,options:{
 expires:{type:'string'},uses:{type:'string'},id:{type:'string'}
}});
const ns=process.env.HEX_AUTH_NAMESPACE;
if(!ns||!/^[a-z0-9-]{1,40}$/.test(ns))throw Error('Set HEX_AUTH_NAMESPACE');
const redis=redisClient(process.env.HEX_REDIS_REST_URL,process.env.HEX_REDIS_REST_TOKEN);
const [action]=positionals;
const digest=s=>createHash('sha256').update(s).digest('hex');
if(action==='create'){
 const expires=values.expires?Math.floor(Date.parse(values.expires)/1000):0;
 const uses=Number(values.uses||0);
 if(!Number.isSafeInteger(expires)||expires<0||(expires&&expires<=Date.now()/1000)||!Number.isSafeInteger(uses)||uses<0)throw Error('Invalid expiry or use limit');
 const code=randomBytes(24).toString('base64url'),id=randomUUID();
 const ok=await evalScript(redis,'create',[ns+':invite:'+digest(code),ns+':invite-id:'+id,ns+':invites'],[id,expires,uses]);
 if(!ok)throw Error('Could not create invitation');
 // Printed once to the operator terminal. Never run this command in CI logs.
 console.log(JSON.stringify({id,code,expires:expires?new Date(expires*1000).toISOString():null,uses:uses||'unlimited'},null,2));
}else if(action==='revoke'){
 if(!values.id||!/^[a-f0-9-]{36}$/.test(values.id))throw Error('Provide --id with the invitation ID');
 console.log(await evalScript(redis,'revoke',[ns+':invite-id:'+values.id],[])?'Revoked':'Not found');
}else if(action==='list'){
 const ids=await redis('SMEMBERS',ns+':invites');
 for(const id of ids){
  const key=await redis('GET',ns+':invite-id:'+id);
  if(key)console.log(id,await redis('HMGET',key,'expires','limit','count','revoked'));
 }
}else if(action==='revoke-session'){
 if(!values.id||!/^[a-f0-9]{64}$/.test(values.id))throw Error('Provide a session ID from sessions');
 console.log(await redis('DEL',ns+':session:'+values.id)?'Revoked':'Not found');
 await redis('SREM',ns+':sessions',values.id);
}else if(action==='sessions'){
 const ids=await redis('SMEMBERS',ns+':sessions');
 for(const id of ids){
  const raw=await redis('GET',ns+':session:'+id);
  if(raw)console.log(id,'expires',new Date(JSON.parse(raw).expires*1000).toISOString());
  else await redis('SREM',ns+':sessions',id);
 }
}else throw Error('Use create [--expires ISO] [--uses N], list, revoke --id ID, sessions, or revoke-session --id ID');
