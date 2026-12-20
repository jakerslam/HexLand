// Create an isolated, deterministic developed-board fixture for native profiling.
// This never writes the player's quick save.
const base=process.env.HEX_BRIDGE_URL??'http://127.0.0.1:47933';
const [mode='classic',scenario='standard',count='40']=process.argv.slice(2);
async function post(path,body){
 const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 const data=await r.json();if(!r.ok)throw Error(path+': '+JSON.stringify(data));return data;
}
let s=await post('/session',{mode,scenario,seed:123,radius:3,interactiveSetup:true,nativeAutoplay:true});
const id=s.id;let steps=0;
while(steps<Number(count)&&s.status?.phase!=='finished'&&s.suggestedCommand){
 s=await post('/command',{id,command:s.suggestedCommand});steps++;
}
await post('/profile-save',{id});
console.log(JSON.stringify({mode,scenario,seed:123,steps,phase:s.status?.phase,points:s.status?.victoryPoints}));
