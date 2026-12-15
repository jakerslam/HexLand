type SoundKind='dice'|'resource'|'build'|'trade'|'robber'|'victory'|'defeat';

let context:AudioContext|undefined;
let effectsEnabled=false;
let musicEnabled=false;
let ambientNodes:AudioNode[]=[];
let ambientTimers:number[]=[];

function getContext(){
 if(!context){const AudioContextClass=window.AudioContext;context=new AudioContextClass();}
 return context;
}

function tone(frequency:number,start:number,duration:number,volume:number,type:OscillatorType='sine',endFrequency=frequency){
 const ctx=getContext(),osc=ctx.createOscillator(),gain=ctx.createGain();
 osc.type=type;osc.frequency.setValueAtTime(frequency,start);if(endFrequency!==frequency)osc.frequency.exponentialRampToValueAtTime(Math.max(1,endFrequency),start+duration);
 gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
 osc.connect(gain).connect(ctx.destination);osc.start(start);osc.stop(start+duration+.025);
}

function noiseBurst(start:number,duration:number,volume:number,filterType:BiquadFilterType,frequency:number){
 const ctx=getContext(),buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
 source.buffer=buffer;filter.type=filterType;filter.frequency.value=frequency;gain.gain.setValueAtTime(volume,start);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
 source.connect(filter).connect(gain).connect(ctx.destination);source.start(start);
}

function bird(){
 if(!musicEnabled||!context)return;
 const now=context.currentTime,base=1500+Math.random()*700;
 tone(base,now,.12,.018,'sine',base*1.22);tone(base*.82,now+.15,.16,.016,'sine',base*1.08);
}

function stopAmbience(){
 for(const timer of ambientTimers)window.clearInterval(timer);ambientTimers=[];
 for(const node of ambientNodes){try{if(node instanceof AudioBufferSourceNode||node instanceof OscillatorNode)node.stop();}catch{}try{node.disconnect();}catch{}}
 ambientNodes=[];
}

function startAmbience(){
 if(!musicEnabled||!context||ambientNodes.length)return;
 const ctx=context;
 for(const [type,frequency,gainValue] of [['lowpass',260,.012],['bandpass',1150,.004]] as const){
  const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();source.buffer=buffer;source.loop=true;filter.type=type;filter.frequency.value=frequency;filter.Q.value=.55;gain.gain.value=gainValue;source.connect(filter).connect(gain).connect(ctx.destination);source.start();ambientNodes.push(source,filter,gain);
 }
 // A restrained modal, bell-like melody supplies a gentle medieval bed without audio assets.
 const notes=[392,440,523.25,659.25,523.25,440,349.23,392];let note=0;
 const musicTimer=window.setInterval(()=>{if(!musicEnabled||!context)return;const now=context.currentTime; tone(notes[note%notes.length],now,.82,.009,'sine');tone(notes[(note+2)%notes.length]*.5,now,.92,.006,'triangle');note++;},1450);
 const birdsTimer=window.setInterval(()=>{if(Math.random()<.62)bird();},7200);
 const villageTimer=window.setInterval(()=>{if(Math.random()<.35&&context){const now=context.currentTime;tone(720,now,.12,.006,'triangle');tone(960,now+.12,.16,.005,'triangle');}},19000);
 ambientTimers=[musicTimer,birdsTimer,villageTimer];
}

export function setSoundEnabled(value:boolean){
 effectsEnabled=value;
 if(value){const ctx=getContext();void ctx.resume().catch(()=>{});}
}

export function setMusicEnabled(value:boolean){
 musicEnabled=value;
 if(!value){stopAmbience();return;}
 const ctx=getContext();void ctx.resume().then(startAmbience).catch(()=>{});
}

export function playGameSound(kind:SoundKind){
 if(!effectsEnabled)return;
 const ctx=getContext();void ctx.resume().catch(()=>{});const now=ctx.currentTime;
 if(kind==='dice'){
  noiseBurst(now,.18,.055,'lowpass',950);noiseBurst(now+.16,.16,.05,'lowpass',1250);noiseBurst(now+.31,.13,.04,'lowpass',780);
  tone(180,now,.12,.035,'triangle',115);tone(215,now+.17,.12,.03,'triangle',130);tone(145,now+.32,.16,.035,'triangle',90);
 }else if(kind==='resource'){
  tone(880,now,.22,.026,'sine');tone(1174.66,now+.055,.28,.018,'sine');
 }else if(kind==='build'){
  // A hollow placement thump followed by hammer taps across the building's rise.
  noiseBurst(now,.1,.085,'lowpass',520);tone(154,now,.24,.055,'triangle',78);
  for(let i=0;i<3;i++){const at=now+.14+i*.22;noiseBurst(at,.075,.09,'bandpass',1050+i*90);tone(224-i*22,at,.16,.055,'triangle',112-i*11);tone(740-i*55,at+.02,.1,.012,'sine',470-i*35);}
 }else if(kind==='trade'){
  tone(880,now,.17,.028,'sine');tone(1174.66,now+.08,.2,.025,'sine');tone(1567.98,now+.17,.28,.02,'sine');
 }else if(kind==='robber'){
  // A low, theatrical, descending laugh rather than a generic movement thud.
  noiseBurst(now,.3,.018,'lowpass',420);[0,.24,.52].forEach((offset,index)=>{const start=now+offset,base=[168,142,112][index]!;tone(base,start,.14,.045,'triangle',base*.66);tone(base*.5,start+.035,.12,.022,'square',base*.42);});
 }else if(kind==='defeat'){
  // A quiet minor descent, with a low sustained note, gives defeat a reflective tone.
  [392,349.23,311.13,261.63].forEach((frequency,index)=>tone(frequency,now+index*.24,.72,.018,'sine'));
  tone(130.81,now+.08,1.05,.012,'triangle');tone(155.56,now+.08,.9,.007,'sine');
 }else{
  [392,493.88,587.33,783.99].forEach((frequency,index)=>tone(frequency,now+index*.11,.85,.025,'sine'));
 }
}
