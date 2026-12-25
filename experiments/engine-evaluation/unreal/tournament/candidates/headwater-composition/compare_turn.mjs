// Same command selection as smoke-modes.mjs, but compare the two bridge
// variants of this single fixture. Both must be running locally.
import assert from 'node:assert/strict';
const ports=[47935,47936];
async function post(port,path,body){
 const r=await fetch('http://127.0.0.1:'+port+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 const data=await r.json();if(!r.ok)throw Error(path+JSON.stringify(data));return data;
}
const fixture={mode:'tradersBarbarians',scenario:'rivers',seed:123,radius:3,interactiveSetup:true,terrain:true};
let [a,b]=await Promise.all(ports.map(p=>post(p,'/session',fixture)));
const ids=[a.id,b.id];let rolled=false,ended=false,count=0;
for(;count<40;count++){
 for(const field of ['status','actions','targets','choices','turnCommand'])assert.deepEqual(a[field],b[field],field);
 const command=a.turnCommand??a.targets?.[0]?.command??a.choices?.[0]?.command;assert.ok(command);
 if(command.type==='rollDice'||command.type==='rollProduction')rolled=true;
 if(command.type==='endTurn')ended=true;
 [a,b]=await Promise.all(ports.map((p,i)=>post(p,'/command',{id:ids[i],command})));
 if(rolled&&ended)break;
}
assert.ok(rolled&&ended);assert.deepEqual(a.status,b.status);
console.log('Rivers: identical bridge commands, legal targets, status, and completed turn in',count+1,'human commands');
