// Redis Lua scripts make redemption and session checks atomic across instances.
export const scripts={
 rate:`local n=redis.call('INCR',KEYS[1])
if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end
return n`,
 redeem:`local v=redis.call('HMGET',KEYS[1],'id','expires','limit','count','revoked')
if not v[1] then return 'invalid' end
if v[5]=='1' then return 'revoked' end
if tonumber(v[2])>0 and tonumber(v[2])<=tonumber(ARGV[1]) then return 'expired' end
if tonumber(v[3])>0 and tonumber(v[4])>=tonumber(v[3]) then return 'used' end
redis.call('HINCRBY',KEYS[1],'count',1)
redis.call('SET',KEYS[2],ARGV[2],'EX',ARGV[3])
redis.call('SADD',KEYS[3],ARGV[4])
return 'ok'`,
 session:`local raw=redis.call('GET',KEYS[1])
if not raw then return false end
local s=cjson.decode(raw)
local v=redis.call('HMGET',s.invite,'revoked','expires')
if not v[1] or v[1]=='1' or (tonumber(v[2])>0 and tonumber(v[2])<=tonumber(ARGV[1])) or tonumber(s.expires)<=tonumber(ARGV[1]) then return false end
return raw`,
 create:`if redis.call('EXISTS',KEYS[1])==1 then return false end
redis.call('HSET',KEYS[1],'id',ARGV[1],'expires',ARGV[2],'limit',ARGV[3],'count',0,'revoked',0)
redis.call('SET',KEYS[2],KEYS[1])
redis.call('SADD',KEYS[3],ARGV[1])
return true`,
 revoke:`local key=redis.call('GET',KEYS[1])
if not key then return false end
redis.call('HSET',key,'revoked',1)
return true`
};
export function redisClient(url,token,fetcher=fetch){
 const parsed=new URL(url);
 if(parsed.protocol!=='https:'&&!(parsed.protocol==='http:'&&['localhost','127.0.0.1'].includes(parsed.hostname)))throw Error('Invalid Redis URL');
 if(!token)throw Error('Missing Redis token');
 return async(...command)=>{
  const response=await fetcher(parsed.origin,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(5000)});
  if(!response.ok)throw Error('Store unavailable');
  const data=await response.json();
  if(data.error||!Object.hasOwn(data,'result'))throw Error('Store command failed');
  return data.result;
 };
}
export function evalScript(redis,script,keys,args){
 return redis('EVAL',scripts[script],String(keys.length),...keys,...args.map(String));
}
