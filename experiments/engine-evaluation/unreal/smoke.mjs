import assert from 'node:assert/strict';
const base=process.env.HEX_UNREAL_URL??'http://127.0.0.1:47933';
async function post(path,body){
 const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 return [r.status,await r.json()];
}
const [status,s]=await post('/session',{seed:42851});assert.equal(status,200);
const [,a]=await post('/actions',{id:s.id});assert.ok(a.actions.length);
const [bad]=await post('/command',{id:s.id,command:{...a.actions[0],nodeId:'invalid'}});assert.equal(bad,400);
const [ok,result]=await post('/command',{id:s.id,command:a.actions[0]});assert.equal(ok,200);
const id=a.actions[0].nodeId;
const before=s.structures.find(x=>x.nodeId===id).level;
const after=result.structures.find(x=>x.nodeId===id).level;
assert.equal(after,before+1);
console.log({seed:42851,session:status,legalUpgrades:a.actions.length,invalidStatus:bad,commandStatus:ok,before,after});
