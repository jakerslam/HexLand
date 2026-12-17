/** Original, quiet procedural ambience. All nodes share one context and noise buffer. */
type EnvironmentMix={woodland:number;coast:number;settlement:number;night:number};
let context:AudioContext|undefined;
let enabled=false,volume=.5,sceneActive=false;
let mix:EnvironmentMix={woodland:0,coast:0,settlement:0,night:0};
let layers:{wind:GainNode;coast:GainNode;woodland:GainNode;settlement:GainNode}|undefined;
let birdsTimer:number|undefined,bird:HTMLAudioElement|undefined,suspendTimer:number|undefined;
let gullTimer:number|undefined,gull:HTMLAudioElement|undefined,seafaring=false;
type HoverAmbience='forest'|'gold';
const hoverTracks:Record<HoverAmbience,string>={forest:'/audio/cicadas.ogg',gold:'/audio/gold-waterfall.ogg'};
type HoverChannel={track?:HTMLAudioElement;fade?:number;target:number};
const hoverChannels:Record<HoverAmbience,HoverChannel>={forest:{target:0},gold:{target:0}};
/** Fade terrain recordings independently as the pointer moves between tiles. */
export function setTerrainHover(terrain:HoverAmbience|null,level:number){
 if(typeof window==='undefined')return;
 for(const kind of ['forest','gold'] as const){
  const channel=hoverChannels[kind],target=terrain===kind?Math.min(1,Math.max(0,level))*(kind==='forest'?.18:.22):0;
  if(channel.target===target)continue;
  channel.target=target;
  if(target>0&&!channel.track){channel.track=new Audio(hoverTracks[kind]);channel.track.loop=true;channel.track.volume=0;}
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
// Resume a hovered recording after a gesture if autoplay was blocked.
if(typeof window!=='undefined'){
 const unlock=()=>{for(const channel of Object.values(hoverChannels))if(channel.target&&channel.track?.paused){channel.track.volume=channel.target;void channel.track.play().catch(()=>{});}};
 window.addEventListener('pointerdown',unlock);
 window.addEventListener('keydown',unlock);
}
const gullTracks=['/audio/gulls-distant.ogg','/audio/gulls-close.ogg'];
function scheduleGulls(){
 if(gullTimer!==undefined)window.clearTimeout(gullTimer);
 gullTimer=undefined;
 if(!enabled||!sceneActive||!seafaring)return;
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
 if(!context||!layers)return;
 const t=context.currentTime;
 const target=enabled&&sceneActive?volume:0;
 for(const [key,gain] of Object.entries(layers)){
  const level=key==='wind'?.018:key==='coast'?.034*mix.coast:key==='woodland'?.012*mix.woodland:.009*mix.settlement;
  gain.gain.setTargetAtTime(target*level,t,.8);
 }
}
function initialize(){
 if(!enabled||!sceneActive||typeof window==='undefined')return;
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
    source.connect(filter);filter.connect(gain);gain.connect(context!.destination);source.start();return gain;
   };
   layers={wind:layer(340,.55),coast:layer(650,.45),woodland:layer(1100,1.1),settlement:layer(180,1.8)};
  }catch{context=undefined;layers=undefined;return;}
 }
 if(context.state==='suspended')void context.resume().catch(()=>{});
 apply();
}
function scheduleBirds(){
 if(birdsTimer!==undefined)window.clearInterval(birdsTimer);
 birdsTimer=undefined;
 if(!enabled||!sceneActive)return;
 birdsTimer=window.setInterval(()=>{
  if(document.hidden||mix.night>.6||mix.woodland<.08||bird&&!bird.paused)return;
  bird=new Audio('/audio/birds.ogg');bird.volume=Math.min(.12,.045*volume*mix.woodland);
  void bird.play().catch(()=>{});
 },18000);
}
export function setEnvironmentAudio(options:{enabled:boolean;volume:number;active:boolean;seafaring?:boolean;mix:EnvironmentMix}){
 const changed=enabled!==options.enabled||sceneActive!==options.active;
 const gullsChanged=changed||seafaring!==!!options.seafaring;
 seafaring=!!options.seafaring;
 enabled=options.enabled;volume=Math.max(0,Math.min(1,options.volume));sceneActive=options.active;mix=options.mix;
 if(typeof window==='undefined')return;
 if(enabled&&sceneActive){
  if(suspendTimer!==undefined){window.clearTimeout(suspendTimer);suspendTimer=undefined;}
  if(!context){window.addEventListener('pointerdown',initialize,{once:true});window.addEventListener('keydown',initialize,{once:true});}
  initialize();
 }else{
  if(bird){bird.pause();bird=undefined;}
  if(context&&suspendTimer===undefined)suspendTimer=window.setTimeout(()=>{
   suspendTimer=undefined;if(context&&(!enabled||!sceneActive))void context.suspend().catch(()=>{});
  },1500);
 }
 if(!enabled||!sceneActive||!seafaring){if(gull){gull.pause();gull=undefined;}}
 apply();if(changed)scheduleBirds();if(gullsChanged)scheduleGulls();
}
