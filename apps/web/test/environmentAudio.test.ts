import test from 'node:test';
import assert from 'node:assert/strict';

test('weather audio remains available when ambience is muted', async () => {
 const tracks: FakeAudio[]=[];
 const intervals=new Map<number,()=>void>();
 let id=0;
 class FakeAudio {
  paused=true; volume=0; loop=false;
  constructor(public src:string){tracks.push(this);}
  play(){this.paused=false;return Promise.resolve();}
  pause(){this.paused=true;}
 }
 const globals=globalThis as unknown as Record<string,unknown>;
 const previous={window:globals.window,document:globals.document,Audio:globals.Audio};
 globals.Audio=FakeAudio;
 globals.document={hidden:false,addEventListener(){}};
 globals.window={
  addEventListener(){},
  setInterval(fn:()=>void){intervals.set(++id,fn);return id;},
  clearInterval(key:number){intervals.delete(key);},
  setTimeout(){return ++id;},clearTimeout(){}
 };
 try {
  const {setEnvironmentAudio}=await import('../src/environmentAudio');
  const mix={woodland:0,coast:0,settlement:0,night:0};
  setEnvironmentAudio({enabled:false,volume:0,weatherEnabled:true,weatherVolume:.8,active:true,rain:1,mix});
  assert.equal(tracks.length,1);
  assert.equal(tracks[0]?.src,'/audio/outdoor-rain.m4a');
  assert.equal(tracks[0]?.paused,false);
  setEnvironmentAudio({enabled:false,volume:0,weatherEnabled:false,weatherVolume:.8,active:true,rain:1,mix});
  for(const tick of intervals.values()) { /* fade is time based */ }
  assert.ok(intervals.size>0);
  setEnvironmentAudio({enabled:false,volume:0,weatherEnabled:false,weatherVolume:0,active:false,mix});
 } finally {
  for(const [key,value] of Object.entries(previous)){
   if(value===undefined)delete globals[key];else globals[key]=value;
  }
 }
});
