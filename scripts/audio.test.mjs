import {test} from 'node:test';
import assert from 'node:assert/strict';
import {restartMenuMusic,setMusicEnabled,setSoundEnabled,playGameSound} from '../apps/web/src/audio.ts';

test('menu music retries after a gesture and pauses in the background',async()=>{
 const original=new Map(['window','document','Audio'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 const host=Object.assign(new EventTarget(),{setInterval,clearInterval});
 const doc=Object.assign(new EventTarget(),{visibilityState:'visible'});
 let unlocked=false;
 const tracks=[];
 class FakeAudio{
  src;paused=true;volume=0;currentTime=0;loop=false;preload='';
  constructor(src){this.src=src;tracks.push(this);}
  play(){if(!unlocked)return Promise.reject(new Error('Autoplay blocked'));this.paused=false;return Promise.resolve();}
  pause(){this.paused=true;}
  removeAttribute(name){if(name==='src')this.src='';}
 }
 Object.defineProperty(globalThis,'window',{value:host,configurable:true});
 Object.defineProperty(globalThis,'document',{value:doc,configurable:true});
 Object.defineProperty(globalThis,'Audio',{value:FakeAudio,configurable:true});
 const settle=async()=>{for(let i=0;i<5;i++)await Promise.resolve();};
 try{
  setMusicEnabled(true,'menu');await settle();
  assert.ok(tracks.every(t=>t.paused));
  unlocked=true;host.dispatchEvent(new Event('pointerup'));await settle();
  const menuTrack=tracks.find(t=>t.src.includes('town-theme-menu')&&!t.paused);
  assert.ok(menuTrack);
  menuTrack.currentTime=42;
  restartMenuMusic();
  assert.equal(menuTrack.currentTime,0);
  menuTrack.currentTime=27;
  doc.visibilityState='hidden';doc.dispatchEvent(new Event('visibilitychange'));await settle();
  assert.ok(tracks.every(t=>t.paused));
  doc.visibilityState='visible';doc.dispatchEvent(new Event('visibilitychange'));await settle();
  assert.ok(tracks.some(t=>!t.paused));
  assert.equal(menuTrack.currentTime,0);
 }finally{
  setMusicEnabled(false,'menu');
  for(const [key,descriptor] of original){
   if(descriptor)Object.defineProperty(globalThis,key,descriptor);
   else Reflect.deleteProperty(globalThis,key);
  }
 }
});

test('game music leaves a silent interlude and cancels it when switching scenes',async()=>{
 const original=new Map(['window','document','Audio'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 const timers=new Map();let nextTimer=1;
 const host=Object.assign(new EventTarget(),{
  setTimeout:(fn,delay)=>{const id=nextTimer++;timers.set(id,{fn,delay});return id;},
  clearTimeout:id=>timers.delete(id),setInterval:()=>1,clearInterval:()=>{}
 });
 const doc=Object.assign(new EventTarget(),{visibilityState:'visible'}),tracks=[];
 class FakeAudio extends EventTarget{
  paused=true;volume=0;loop=false;currentTime=0;
  constructor(src){super();this.src=src;tracks.push(this);}
  play(){this.paused=false;return Promise.resolve();}
  pause(){this.paused=true;}
  removeAttribute(name){if(name==='src')this.src='';}
 }
 for(const [key,value] of Object.entries({window:host,document:doc,Audio:FakeAudio}))
  Object.defineProperty(globalThis,key,{value,configurable:true});
 try{
  setMusicEnabled(true,'game');await Promise.resolve();
  const game=tracks[0];assert.equal(game.loop,false);
  game.dispatchEvent(new Event('ended'));
  assert.equal(timers.size,1);
  const [{fn,delay}]=timers.values();assert.ok(delay>=18000&&delay<=30000);
  timers.clear();fn();await Promise.resolve();
  assert.equal(tracks.length,2);
  tracks[1].dispatchEvent(new Event('ended'));assert.equal(timers.size,1);
  setMusicEnabled(true,'menu');await Promise.resolve();
  assert.equal(timers.size,0);assert.equal(tracks.at(-1).loop,true);
 }finally{
  setMusicEnabled(false,'menu');
  for(const [key,descriptor] of original){
   if(descriptor)Object.defineProperty(globalThis,key,descriptor);
   else Reflect.deleteProperty(globalThis,key);
  }
 }
});

test('construction hammer strikes leave 300 milliseconds of silence',()=>{
 const original=new Map(['window','document','Audio'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 const timers=[],played=[];
 const host={setTimeout:(callback,delay)=>{timers.push({callback,delay});return timers.length;},clearTimeout:()=>{}};
 class FakeAudio extends EventTarget{
  constructor(src){super();this.src=src;}
  play(){played.push(this.src);return Promise.resolve();}
  pause(){}
 }
 Object.defineProperty(globalThis,'window',{value:host,configurable:true});
 Object.defineProperty(globalThis,'document',{value:{hidden:false},configurable:true});
 Object.defineProperty(globalThis,'Audio',{value:FakeAudio,configurable:true});
 try{
  setSoundEnabled(true);playGameSound('build');
  assert.deepEqual(timers.map(t=>t.delay),[640,1280]);
  assert.equal(played.length,1);
  timers.forEach(t=>t.callback());
  assert.deepEqual(played,['/audio/hammer-strike-1.wav','/audio/hammer-strike-2.wav','/audio/hammer-strike-1.wav']);
 }finally{
  setSoundEnabled(false);
  for(const [key,descriptor] of original){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}
 }
});
