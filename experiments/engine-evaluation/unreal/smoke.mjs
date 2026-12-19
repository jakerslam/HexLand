import assert from 'node:assert/strict';
const base=process.env.HEX_UNREAL_URL??'http://127.0.0.1:47933';
async function post(path,body){
 const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 return [r.status,await r.json()];
}
const [status,s]=await post('/session',{seed:42851});assert.equal(status,200);
const [actionsStatus,a]=await post('/actions',{id:s.id});assert.equal(actionsStatus,200);
const upgrade=a.actions.find(c=>c.type==='upgrade');assert.ok(upgrade);
const [,before]=await post('/snapshot',{id:s.id});
const [bad]=await post('/command',{id:s.id,command:{...upgrade,nodeId:'invalid'}});assert.equal(bad,400);
const [,unchanged]=await post('/snapshot',{id:s.id});assert.deepEqual(unchanged,before);
const [ok,result]=await post('/command',{id:s.id,command:upgrade});assert.equal(ok,200);
const oldLevel=before.structures.find(x=>x.nodeId===upgrade.nodeId).level;
const newLevel=result.structures.find(x=>x.nodeId===upgrade.nodeId).level;
assert.equal(newLevel,oldLevel+1);
console.log({seed:42851,legalActions:a.actions.length,invalidStatus:bad,commandStatus:ok,oldLevel,newLevel});
for(const type of ['buildSettlement','buildRoad','upgrade']){
 const [,available]=await post('/actions',{id:s.id});
 const command=available.actions.find(c=>c.type===type);assert.ok(command,type+' available');
 const [,before]=await post('/snapshot',{id:s.id});
 const [status,after]=await post('/command',{id:s.id,command});
 assert.equal(status,200);assert.ok(after.events.length>0);
 if(type==='buildRoad')assert.equal(after.roads.length,before.roads.length+1);
 if(type==='buildSettlement')assert.equal(after.structures.length,before.structures.length+1);
 if(type==='upgrade')assert.equal(after.structures.find(x=>x.nodeId===command.nodeId).level,2);
}
console.log('Construction sequence and event reconciliation passed');
