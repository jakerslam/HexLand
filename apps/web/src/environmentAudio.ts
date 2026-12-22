/** Original, quiet procedural ambience. All nodes share one context and noise buffer. */
import type {LocalAudioMix,AmbientSource} from './audioPerspective';
type EnvironmentMix={woodland:number;coast:number;settlement:number;night:number;river?:number};
let context:AudioContext|undefined;
let enabled=false,volume=.5,sceneActive=false;
let perspective:LocalAudioMix|undefined;
let panners:Partial<Record<AmbientSource,StereoPannerNode>>={};
let mix:EnvironmentMix={woodland:0,coast:0,settlement:0,night:0};
let layers:{wind:GainNode;coast:GainNode;woodland:GainNode;settlement:GainNode;river:GainNode}|undefined;
let birdsTimer:number|undefined,bird:HTMLAudioElement|undefined,suspendTimer:number|undefined;
let rainTrack:HTMLAudioElement|undefined,rainFade:number|undefined,rainTarget=0;
let nightInsects:HTMLAudioElement|undefined,nightFade:number|undefined,nightTarget=0;
let gullTimer:number|undefined,gull:HTMLAudioElement|undefined,seafaring=false;
let thunderTimer:number|undefined,thunder:HTMLAudioElement|undefined,storm=0,thunderVolume=1,weatherVolume=1,weatherEnabled=false;
type HoverAmbience='forest'|'gold';
const hoverTracks:Record<HoverAmbience,string>={forest:'/audio/cicadas.ogg',gold:'/audio/gold-waterfall.ogg'};
type HoverChannel={track?:HTMLAudioElement;fade?:number;target:number};
const hoverChannels:Record<HoverAmbience,HoverChannel>={forest:{target:0},gold:{target:0}};
let hoveredTerrain:HoverAmbience|null=null,hoverLevel=0;
let waterfallPan:StereoPannerNode|undefined,waterfallSource:MediaElementAudioSourceNode|undefined;
function connectWaterfall(){
 const track=hoverChannels.gold.track;
 if(!context||!track||waterfallPan||!context.createStereoPanner)return;
 try{
  const pan=context.createStereoPanner(),source=context.createMediaElementSource(track);
  pan.pan.value=perspective?.pans.waterfall??0;
  source.connect(pan);pan.connect(context.destination);waterfallSource=source;waterfallPan=pan;
 }catch{/* The media element can still play without stereo positioning. */}
}
function pauseWeather(){
 if(thunderTimer!==undefined){window.clearTimeout(thunderTimer);thunderTimer=undefined;}
 if(thunder){thunder.pause();thunder=undefined;}
 if(rainFade!==undefined){window.clearInterval(rainFade);rainFade=undefined;}rainTrack?.pause();
}
function pauseRecordings(){
 pauseWeather();
 if(nightFade!==undefined){window.clearInterval(nightFade);nightFade=undefined;}
 if(nightInsects){nightInsects.pause();nightInsects.volume=0;}
 nightTarget=0;
 if(bird){bird.pause();bird=undefined;}
 if(treeSwish){treeSwish.pause();treeSwish.currentTime=0;}
 if(gull){gull.pause();gull=undefined;}
 for(const channel of Object.values(hoverChannels)){
  if(channel.fade!==undefined){window.clearInterval(channel.fade);channel.fade=undefined;}
  channel.track?.pause();
 }
}
function scheduleThunder(){
 if(thunderTimer!==undefined)window.clearTimeout(thunderTimer);
 thunderTimer=undefined;
 if(!weatherEnabled||!sceneActive||document.hidden||storm<.65||weatherVolume===0)return;
 thunderTimer=window.setTimeout(()=>{
  if(!document.hidden&&(!thunder||thunder.paused)){
   thunder=new Audio('/audio/distant-thunder.mp3');
   thunder.volume=Math.min(1,weatherVolume*thunderVolume*storm*(.35+Math.random()*.2));
   void thunder.play().catch(()=>{});
  }
  scheduleThunder();
 },thunder?14000+Math.random()*16000:3000+Math.random()*5000);
}
function updateRain(){
 const target=weatherEnabled&&sceneActive&&!document.hidden?weatherVolume*rainTarget*.42:0;
 if(target>0&&!rainTrack){rainTrack=new Audio('/audio/outdoor-rain.m4a');rainTrack.loop=true;rainTrack.volume=0;}
 if(!rainTrack)return;
 if(rainFade!==undefined)window.clearInterval(rainFade);
 const track=rainTrack,from=track.volume,start=performance.now();
 if(target>0&&track.paused)void track.play().catch(()=>{});
 rainFade=window.setInterval(()=>{
  const t=Math.min(1,(performance.now()-start)/900);track.volume=from+(target-from)*t;
  if(t>=1){window.clearInterval(rainFade);rainFade=undefined;if(!target)track.pause();}
 },30);
}
/** Evening insects follow the visible woodland and fade through dusk. */
function updateNightInsects(){
 if(typeof window==='undefined')return;
 const night=Math.max(0,Math.min(1,(mix.night-.35)/.55));
 const woodland=perspective?.woodland??mix.woodland;
 const target=enabled&&sceneActive&&!document.hidden?volume*night*night*(3-2*night)*Math.max(0,woodland)*.035:0;
 if(target===nightTarget)return;
 nightTarget=target;
 if(target>0&&!nightInsects){nightInsects=new Audio('/audio/cicadas.ogg');nightInsects.loop=true;nightInsects.volume=0;}
 const track=nightInsects;if(!track)return;
 if(nightFade!==undefined)window.clearInterval(nightFade);
 if(target>0&&track.paused)void track.play().catch(()=>{});
 const from=track.volume,start=performance.now();
 nightFade=window.setInterval(()=>{
  const t=Math.min(1,(performance.now()-start)/1400);
  track.volume=from+(target-from)*t;
  if(t===1){window.clearInterval(nightFade);nightFade=undefined;if(!target)track.pause();}
 },40);
}
function resumeHover(){
 updateNightInsects();
 if(nightTarget>0&&nightInsects?.paused)void nightInsects.play().catch(()=>{});
 if(weatherEnabled&&sceneActive&&!document.hidden&&rainTarget>0)updateRain();
 if(!enabled||!sceneActive||document.hidden)return;
 for(const channel of Object.values(hoverChannels))if(channel.target&&channel.track?.paused){
  channel.track.volume=channel.target;void channel.track.play().catch(()=>{});
 }
}

/** Fade terrain recordings independently as the pointer moves between tiles. */
export function setTerrainHover(terrain:HoverAmbience|null,level:number){
 hoveredTerrain=terrain;hoverLevel=Math.max(0,Math.min(1,level));
 if(typeof window==='undefined')return;
 for(const kind of ['forest','gold'] as const){
  const channel=hoverChannels[kind],hover=terrain===kind?hoverLevel*(kind==='forest'?.055:.22):0;
  const proximity=kind==='gold'?volume*(perspective?.waterfall??0)*.10:0;
  const target=enabled&&sceneActive&&!document.hidden?Math.max(hover,proximity):0;
  if(channel.target===target)continue;
  channel.target=target;
  if(target>0&&!channel.track){channel.track=new Audio(hoverTracks[kind]);channel.track.loop=true;channel.track.volume=0;}
  if(kind==='gold'&&channel.track)connectWaterfall();
  const track=channel.track;if(!track)continue;
  if(channel.fade!==undefined)window.clearInterval(channel.fade);
  const from=track.volume;
  if(target>0&&track.paused)void track.play().catch(()=>{});
  const start=performance.now();
  channel.fade=window.setInterval(()=>{
   const progress=Math.min(1,(performance.now()-start)/250);
   track.volume=from+(target-from)*progress;
   if(progress===1){window.clearInterval(channel.fade);channel.fade=undefined;if(!channel.target)track.pause();}
  },25);
 }
}
let treeSwish:HTMLAudioElement|undefined,lastTreeSwish=-Infinity;
/** A short, rate-limited leaf rustle follows actual pointer movement. */
export function playTreeSwish(level:number){
 if(typeof window==='undefined'||!enabled||!sceneActive||document.hidden||level<=0)return;
 const now=performance.now();
 if(now-lastTreeSwish<850)return;
 if(!treeSwish){treeSwish=new Audio('/audio/tree-swish.m4a');treeSwish.preload='auto';}
 if(!treeSwish.paused)return;
 lastTreeSwish=now;
 treeSwish.volume=Math.max(0,Math.min(1,level))*.23;
 treeSwish.playbackRate=.94+Math.random()*.12;
 treeSwish.currentTime=0;
 void treeSwish.play().catch(()=>{});
}
// Resume a hovered recording after a gesture if autoplay was blocked.
if(typeof window!=='undefined'){
 const unlock=()=>resumeHover();
 window.addEventListener('pointerdown',unlock);
 window.addEventListener('keydown',unlock);
}
const gullTracks=['/audio/gulls-distant.ogg','/audio/gulls-close.ogg'];
function scheduleGulls(){
 if(gullTimer!==undefined)window.clearTimeout(gullTimer);
 gullTimer=undefined;
 if(!enabled||!sceneActive||!seafaring||document.hidden)return;
 gullTimer=window.setTimeout(()=>{
  if(!document.hidden&&(!gull||gull.paused)){
   const recording=new Audio(gullTracks[Math.floor(Math.random()*gullTracks.length)]!);
   gull=recording;
   recording.volume=volume*(.13+Math.random()*.07)*(1-Math.min(.65,Math.max(0,mix.night)*.5));
   void recording.play().catch(()=>{});
  }
  scheduleGulls();
 },gull?14000+Math.random()*16000:2500+Math.random()*2500);
}
function apply(){
 updateNightInsects();
 if(!context||!layers)return;
 const t=context.currentTime;
 const target=enabled&&sceneActive?volume:0;
 for(const [key,gain] of Object.entries(layers)){
  const local=perspective??mix;
  const level=key==='wind'?.018:key==='coast'?.034*local.coast:key==='woodland'?.012*local.woodland:key==='river'?.025*(local.river??0):.009*local.settlement;
  gain.gain.setTargetAtTime(target*level,t,.8);
  const pan=panners[key as AmbientSource];if(pan)pan.pan.setTargetAtTime(perspective?.pans[key as AmbientSource]??0,t,.8);
 }
}
function initialize(){
 if(!enabled||!sceneActive||typeof window==='undefined'||document.hidden)return;
 if(!context){
  const AudioContextClass=window.AudioContext;
  if(!AudioContextClass)return;
  try{
   context=new AudioContextClass();
   const length=context.sampleRate*4,buffer=context.createBuffer(1,length,context.sampleRate),data=buffer.getChannelData(0);
   let previous=0;for(let i=0;i<length;i++){previous=(previous+.02*(Math.random()*2-1))/1.02;data[i]=previous*3;}
   const layer=(frequency:number,q:number)=>{
    const source=context!.createBufferSource(),filter=context!.createBiquadFilter(),gain=context!.createGain();
    source.buffer=buffer;source.loop=true;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=q;gain.gain.value=0;
    source.connect(filter);filter.connect(gain);source.start();return gain;
   };
   layers={wind:layer(340,.55),coast:layer(650,.45),woodland:layer(1100,1.1),settlement:layer(180,1.8),river:layer(1250,.6)};
   for(const [key,gain] of Object.entries(layers)){
    if(key!=='wind'&&context.createStereoPanner){
     const pan=context.createStereoPanner();panners[key as AmbientSource]=pan;
     gain.connect(pan);pan.connect(context.destination);
    }else gain.connect(context.destination);
   }
  }catch{context=undefined;layers=undefined;return;}
 }
 if(context.state==='suspended')void context.resume().catch(()=>{});
 connectWaterfall();
 apply();
}
function scheduleBirds(){
 if(birdsTimer!==undefined)window.clearInterval(birdsTimer);
 birdsTimer=undefined;
 if(!enabled||!sceneActive||document.hidden)return;
 birdsTimer=window.setInterval(()=>{
  if(document.hidden||mix.night>.6||mix.woodland<.08||bird&&!bird.paused)return;
  bird=new Audio('/audio/birds.ogg');bird.volume=Math.min(.12,.045*volume*mix.woodland);
  void bird.play().catch(()=>{});
 },18000);
}
export function setAudioPerspective(next:LocalAudioMix|undefined){
 perspective=next;apply();setTerrainHover(hoveredTerrain,hoverLevel);
 if(context&&waterfallPan)waterfallPan.pan.setTargetAtTime(next?.pans.waterfall??0,context.currentTime,.8);
}
export function setEnvironmentAudio(options:{enabled:boolean;volume:number;active:boolean;seafaring?:boolean;rain?:number;storm?:number;thunderVolume?:number;weatherEnabled?:boolean;weatherVolume?:number;mix:EnvironmentMix}){
 const changed=enabled!==options.enabled||sceneActive!==options.active;
 const nextWeatherEnabled=options.weatherEnabled??options.enabled;
 const nextWeatherVolume=Math.max(0,Math.min(1,options.weatherVolume??options.volume));
 const weatherChanged=weatherEnabled!==nextWeatherEnabled||weatherVolume!==nextWeatherVolume||sceneActive!==options.active;
 weatherEnabled=nextWeatherEnabled;weatherVolume=nextWeatherVolume;
 const gullsChanged=changed||seafaring!==!!options.seafaring;
 const nextStorm=Math.max(0,Math.min(1,options.storm??0)),stormChanged=weatherChanged||(storm>=.65)!==(nextStorm>=.65);storm=nextStorm;
 thunderVolume=Math.max(0,Math.min(1,options.thunderVolume??1));
 seafaring=!!options.seafaring;
 const nextRain=Math.max(0,Math.min(1,options.rain??0)),rainChanged=nextRain!==rainTarget||weatherChanged;rainTarget=nextRain;
 enabled=options.enabled;volume=Math.max(0,Math.min(1,options.volume));sceneActive=options.active;mix=options.mix;
 if(thunder)thunder.volume=Math.min(1,weatherVolume*thunderVolume*storm*.45);
 if(typeof window==='undefined')return;
 if(document.hidden){pauseRecordings();if(context)void context.suspend().catch(()=>{});scheduleBirds();scheduleGulls();return;}
 if(enabled&&sceneActive){
  if(suspendTimer!==undefined){window.clearTimeout(suspendTimer);suspendTimer=undefined;}
  if(!context){window.addEventListener('pointerdown',initialize,{once:true});window.addEventListener('keydown',initialize,{once:true});}
  initialize();
 }else{
  for(const channel of Object.values(hoverChannels)){
   if(channel.fade!==undefined){window.clearInterval(channel.fade);channel.fade=undefined;}
   channel.target=0;
   if(channel.track){channel.track.pause();channel.track.volume=0;}
  }
  if(bird){bird.pause();bird=undefined;}
  if(treeSwish){treeSwish.pause();treeSwish.currentTime=0;}
  if(gull){gull.pause();gull=undefined;}
  if(context&&suspendTimer===undefined)suspendTimer=window.setTimeout(()=>{
   suspendTimer=undefined;if(context&&(!enabled||!sceneActive))void context.suspend().catch(()=>{});
  },1500);
 }
 if(!enabled||!sceneActive||!seafaring){if(gull){gull.pause();gull=undefined;}}
 if((storm<.65||!weatherEnabled||!sceneActive||weatherVolume===0)&&thunder){thunder.pause();thunder=undefined;}
 if(stormChanged)scheduleThunder();
 apply();setTerrainHover(hoveredTerrain,hoverLevel);if(rainChanged)updateRain();if(changed)scheduleBirds();if(gullsChanged)scheduleGulls();
}

function suspendEnvironmentAudio(){
 pauseRecordings();
 if(birdsTimer!==undefined)window.clearInterval(birdsTimer);
 if(gullTimer!==undefined)window.clearTimeout(gullTimer);
 birdsTimer=undefined;gullTimer=undefined;
 if(context)void context.suspend().catch(()=>{});
}

export function stopGameAmbienceForMenu(){
 sceneActive=false;
 suspendEnvironmentAudio();
}

// Background tabs and mobile app switching must stop all ambience immediately.
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 const resume=()=>{if(document.hidden)return;initialize();resumeHover();scheduleBirds();scheduleGulls();scheduleThunder();};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendEnvironmentAudio();else resume();});
 window.addEventListener('pagehide',suspendEnvironmentAudio);
 window.addEventListener('pageshow',resume);
}
