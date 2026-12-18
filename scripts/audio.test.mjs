import {test} from 'node:test';
import assert from 'node:assert/strict';
import {restartMenuMusic,setMusicEnabled} from '../apps/web/src/audio.ts';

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
