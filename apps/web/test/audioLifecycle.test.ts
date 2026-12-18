import test from 'node:test';
import assert from 'node:assert/strict';

test('ambience and effects stop in background and respect independent settings',async()=>{
 const original=new Map(['window','document','Audio'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 const host=Object.assign(new EventTarget(),{setInterval,clearInterval,setTimeout,clearTimeout});
 const doc=Object.assign(new EventTarget(),{hidden:false,visibilityState:'visible'});
 const tracks:FakeAudio[]=[];
 class FakeAudio extends EventTarget{
  paused=true;volume=0;loop=false;preload='';
  constructor(public src:string){super();tracks.push(this);}
  play(){this.paused=false;return Promise.resolve();}
  pause(){this.paused=true;}
 }
 Object.defineProperty(globalThis,'window',{value:host,configurable:true});
 Object.defineProperty(globalThis,'document',{value:doc,configurable:true});
 Object.defineProperty(globalThis,'Audio',{value:FakeAudio,configurable:true});
 try{
  const ambience=await import('../src/environmentAudio');
  const audio=await import('../src/audio');
  const options={enabled:true,volume:1,active:true,seafaring:false,mix:{woodland:1,coast:0,settlement:0,night:0}};
  ambience.setEnvironmentAudio(options);ambience.setTerrainHover('forest',1);
  audio.setSoundEnabled(true);audio.playGameSound('build');
  assert.equal(tracks.filter(t=>!t.paused).length,2);
  doc.hidden=true;doc.visibilityState='hidden';doc.dispatchEvent(new Event('visibilitychange'));
  assert.ok(tracks.every(t=>t.paused));
  const count=tracks.length;audio.playGameSound('dice');assert.equal(tracks.length,count);
  doc.hidden=false;doc.visibilityState='visible';doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(tracks.filter(t=>!t.paused).length,1);
  ambience.setEnvironmentAudio({...options,enabled:false});
  assert.ok(tracks.every(t=>t.paused));
  audio.playGameSound('build');assert.equal(tracks.filter(t=>!t.paused).length,1);
  audio.setSoundEnabled(false);assert.ok(tracks.every(t=>t.paused));
 }finally{
  for(const [key,descriptor] of original){
   if(descriptor)Object.defineProperty(globalThis,key,descriptor);
   else Reflect.deleteProperty(globalThis,key);
  }
 }
});
