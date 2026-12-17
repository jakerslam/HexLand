/** Original, quiet procedural ambience. All nodes share one context and noise buffer. */
type EnvironmentMix={woodland:number;coast:number;settlement:number;night:number};
let context:AudioContext|undefined;
let enabled=false,volume=.5,sceneActive=false;
let mix:EnvironmentMix={woodland:0,coast:0,settlement:0,night:0};
let layers:{wind:GainNode;coast:GainNode;woodland:GainNode;settlement:GainNode}|undefined;
let birdsTimer:number|undefined,bird:HTMLAudioElement|undefined,suspendTimer:number|undefined;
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
export function setEnvironmentAudio(options:{enabled:boolean;volume:number;active:boolean;mix:EnvironmentMix}){
 const changed=enabled!==options.enabled||sceneActive!==options.active;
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
 apply();if(changed)scheduleBirds();
}
