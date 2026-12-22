import type {AtmosphericState} from '@hexlands/world';
import {AdaptiveMusicDirector,DEFAULT_MUSIC_CONFIG,validateMusicConfig,musicContext,type MusicConfig,type MusicContext,type MusicTrack} from './adaptiveMusic';
type SoundKind='dice'|'resource'|'build'|'trade'|'robber'|'victory'|'defeat'|'uiClick'|'sheep'|'saw'|'banditTrail'|'banditGravel'|'banditGrass';
type MusicScene='menu'|'game';

const effects:Record<SoundKind,string>={
 dice:'/audio/wooden-dice-roll.wav',
 banditTrail:'/audio/bandit-trail.wav',banditGravel:'/audio/bandit-gravel.wav',banditGrass:'/audio/bandit-grass.wav',
 resource:'/audio/resource-pickup.ogg',
 build:'/audio/hammer-strike-1.wav',
 trade:'/audio/coin-drop.ogg',
 robber:'/audio/witch-cackle.ogg',
 sheep:'/audio/sheep-bleat.ogg',
 saw:'/audio/wood-saw.mp3',
 victory:'/audio/victory-rise.m4a',
 defeat:'/audio/defeat-downer.m4a',
 uiClick:'/audio/menu-click.ogg',
};
const musicTracks:Record<MusicScene,string>={
 menu:'/audio/town-theme-menu.mp3',
 game:'/audio/bards-tale.mp3',
};

let effectsEnabled=false;
let musicEnabled=false;
let scene:MusicScene='menu';
let menuLoading=false;
let activeMusic:HTMLAudioElement|undefined;
let musicFadeTimer:number|undefined;
let musicLevelTimer:number|undefined;

let unlockListenerInstalled=false;
let removeUnlockListener:(()=>void)|undefined;
let musicRequest=0;
let musicInterlude:number|undefined;
let musicDucked=false;
const liveMusicTracks=new Set<HTMLAudioElement>();
const musicVolume=.24;
let musicMaster=1;
let soundMaster=1;
let interfaceMaster=1;
const soundVolumes:Record<SoundKind,number>={banditTrail:.28,banditGravel:.28,banditGrass:.28,dice:.52,resource:.22,build:.32,trade:.42,robber:.5,victory:.45,defeat:.38,uiClick:.3,sheep:.38,saw:.36};

let adaptiveEnabled=true;
let adaptiveConfig:MusicConfig=structuredClone(DEFAULT_MUSIC_CONFIG);
let director=new AdaptiveMusicDirector(adaptiveConfig);
let selectedTrack:MusicTrack|undefined=adaptiveConfig.tracks[0];
let profileVolume=1;
const failedTracks=new Set<string>();
export function getAdaptiveMusicConfig(){return structuredClone(adaptiveConfig);}
export function configureAdaptiveMusic(value:unknown){
 if(!validateMusicConfig(value))return false;
 adaptiveConfig=structuredClone(value);director=new AdaptiveMusicDirector(adaptiveConfig);failedTracks.clear();
 selectedTrack=adaptiveConfig.tracks.find(t=>t.id==='bard')??adaptiveConfig.tracks[0];profileVolume=1;
 if(typeof window!=='undefined')try{window.localStorage?.setItem('hexlands-adaptive-music-v1',JSON.stringify(value));}catch{}
 return true;
}
if(typeof window!=='undefined')try{
 const saved=window.localStorage?.getItem('hexlands-adaptive-music-v1');
 if(saved){const parsed=JSON.parse(saved);if(validateMusicConfig(parsed)){adaptiveConfig=parsed;director=new AdaptiveMusicDirector(parsed);selectedTrack=parsed.tracks.find((t:MusicTrack)=>t.id==='bard')??parsed.tracks[0];}}
}catch{/* Keep the bundled configuration. */}
const musicGain=()=>musicVolume*musicMaster*(musicDucked?.42:1)*(scene==='game'&&adaptiveEnabled?(selectedTrack?.volume??1)*profileVolume:1);
function currentTrack(){return scene==='game'&&adaptiveEnabled?selectedTrack?.url:musicTracks[scene];}
export function setAdaptiveMusicEnabled(value:boolean){
 if(adaptiveEnabled===value)return;
 adaptiveEnabled=value;
 if(scene==='game'){clearMusicInterlude();beginMusic();}
}
export function updateAdaptiveMusic(context:MusicContext){
 if(!adaptiveEnabled||scene!=='game')return;
 const now=performance.now()/1000,result=director.update(context,now);
 if(!result.changed)return;
 profileVolume=result.profile?.volume??1;
 const next=director.nextTrack(now,failedTracks);
 if(!next){
  selectedTrack=undefined;suspendMusic();for(const track of liveMusicTracks)releaseTrack(track);activeMusic=undefined;return;
 }
 if(failedTracks.has(next.id)){return;}
 const changed=selectedTrack?.id!==next.id;selectedTrack=next;
 if(changed){clearMusicInterlude();beginMusic();}else setMusicVolume(musicMaster);
}
export function updateAtmosphereMusic(weather:AtmosphericState,phase:number){updateAdaptiveMusic(musicContext(weather,phase));}
export function adaptiveMusicDiagnostics(){return {profile:director.profileId,track:selectedTrack?.id,activeInstances:liveMusicTracks.size};}


function clearMusicInterlude(){
 if(musicInterlude!==undefined)window.clearTimeout(musicInterlude);
 musicInterlude=undefined;
}

function releaseTrack(track:HTMLAudioElement){
 track.pause();track.removeAttribute('src');liveMusicTracks.delete(track);
}

function suspendMusic(){
 clearMusicInterlude();
 musicRequest++;
 if(musicFadeTimer!==undefined)window.clearInterval(musicFadeTimer);
 if(musicLevelTimer!==undefined)window.clearInterval(musicLevelTimer);
 musicFadeTimer=undefined;musicLevelTimer=undefined;
 for(const track of liveMusicTracks){
  track.pause();
  if(track!==activeMusic)releaseTrack(track);
 }
}

function beginMusic(){
 if(!musicEnabled||menuLoading||typeof window==='undefined'||document.visibilityState==='hidden')return;
 if(musicInterlude!==undefined)return;
 const url=currentTrack();
 if(!url)return;
 if(activeMusic?.src.endsWith(url)){
  if(activeMusic.paused){
   const track=activeMusic;
   void track.play().then(()=>{if(activeMusic===track)track.volume=musicGain();}).catch(()=>{});
  }
  return;
 }
 const request=++musicRequest;
 if(musicFadeTimer!==undefined)window.clearInterval(musicFadeTimer);
 if(musicLevelTimer!==undefined)window.clearInterval(musicLevelTimer);
 musicLevelTimer=undefined;
 const previous=activeMusic;
 for(const track of [...liveMusicTracks])if(track!==previous)releaseTrack(track);
 const previousVolume=previous?.volume??0;
 const next=new Audio(url);next.loop=scene==='menu'||(scene==='game'&&adaptiveEnabled&&!!selectedTrack?.loop);next.preload='auto';next.volume=previous?0:musicGain();liveMusicTracks.add(next);
 activeMusic=next;
 if(scene==='game'&&adaptiveEnabled&&selectedTrack){
  const id=selectedTrack.id;
  next.addEventListener?.('error',()=>{
   if(activeMusic!==next)return;
   failedTracks.add(id);releaseTrack(next);activeMusic=undefined;
   selectedTrack=director.nextTrack(performance.now()/1000,failedTracks);
   if(selectedTrack)beginMusic();
  },{once:true});
 }
 if(scene==='game')next.addEventListener?.('ended',()=>{
  if(activeMusic!==next||!musicEnabled||scene!=='game')return;
  releaseTrack(next);activeMusic=undefined;
  if(adaptiveEnabled){selectedTrack=director.nextTrack(performance.now()/1000,failedTracks);if(!selectedTrack)return;}
  // Let the world soundscape breathe between complete musical passages.
  musicInterlude=window.setTimeout(()=>{musicInterlude=undefined;beginMusic();},1000*(adaptiveEnabled?adaptiveConfig.silenceMin+Math.random()*(adaptiveConfig.silenceMax-adaptiveConfig.silenceMin):18+Math.random()*12));
 },{once:true});
 // Retry once the media is ready, even if the initial play request ran
 // before the browser had enough data to start it.
 next.addEventListener?.('canplay',()=>{
  if(activeMusic===next&&next.paused)beginMusic();
 },{once:true});
 void next.play().then(()=>{
  if(request!==musicRequest||!musicEnabled||document.visibilityState==='hidden'){
   if(next!==activeMusic)releaseTrack(next);else next.pause();
   return;
  }
  if(!previous)return;
  const started=performance.now(),fade=scene==='game'&&adaptiveEnabled?Math.max(.05,adaptiveConfig.fadeSeconds)*1000:850;
  musicFadeTimer=window.setInterval(()=>{
   const progress=Math.min(1,(performance.now()-started)/fade);
   next.volume=musicGain()*progress;
   if(previous)previous.volume=previousVolume*(1-progress);
   if(progress>=1){
    if(musicFadeTimer!==undefined)window.clearInterval(musicFadeTimer);
    musicFadeTimer=undefined;
    if(previous)releaseTrack(previous);

   }
  },35);
 }).catch(()=>{
  // Browsers may block the initial soundtrack until the first user gesture.
  if(activeMusic===next&&request===musicRequest&&!previous)return; // Keep the buffered track for the next gesture.
  if(activeMusic===next&&request===musicRequest)activeMusic=previous;
  releaseTrack(next);
 });
}

function installUnlockListener(){
 if(unlockListenerInstalled||typeof window==='undefined')return;
 unlockListenerInstalled=true;
 const unlock=()=>{
  if(musicEnabled)beginMusic();
 };
 const visibility=()=>{if(document.visibilityState==='hidden')suspendMusic();else {if(scene==='menu')restartMenuMusic();else unlock();}};
 const pageHide=()=>suspendMusic();
 const events=['pointerdown','pointerup','touchend','click','keydown'] as const;
 for(const event of events)window.addEventListener(event,unlock,true);
 document.addEventListener('visibilitychange',visibility);
 window.addEventListener('pagehide',pageHide);
 window.addEventListener('pageshow',unlock);
 window.addEventListener('focus',unlock);
 removeUnlockListener=()=>{
  for(const event of events)window.removeEventListener(event,unlock,true);
  document.removeEventListener('visibilitychange',visibility);
  window.removeEventListener('pagehide',pageHide);
  window.removeEventListener('pageshow',unlock);
  window.removeEventListener('focus',unlock);
  unlockListenerInstalled=false;removeUnlockListener=undefined;
 };
}

const liveEffects=new Set<HTMLAudioElement>();
const scheduledEffects=new Set<number>();
function scheduleEffect(play:()=>void,delay:number){const timer=window.setTimeout(()=>{scheduledEffects.delete(timer);play();},delay);scheduledEffects.add(timer);}
function stopEffects(){
 gallop?.pause();
 for(const timer of scheduledEffects)window.clearTimeout(timer);scheduledEffects.clear();
 for(const sound of liveEffects)sound.pause();
 liveEffects.clear();
 for(const voice of navalVoices){try{voice.stop();}catch{}}
 navalVoices.clear();
 if(navalContext)void navalContext.suspend().catch(()=>{});
}
/** Keep audio quiet for the lifetime of the black menu overlay. */
export function silenceMenuLoading(){
 menuLoading=true;
 suspendMusic();
 stopEffects();
 return()=>{menuLoading=false;};
}

export function resumeMenuAudio(){
 if(scene==='menu')beginMusic();
}

export function setSoundEnabled(value:boolean){effectsEnabled=value;if(!value&&typeof window!=='undefined')stopEffects();}
export function setInterfaceVolume(value:number){interfaceMaster=Math.max(0,Math.min(1,value));}
export function setSoundVolume(value:number){soundMaster=Math.max(0,Math.min(1,value));}
export function setMusicVolume(value:number){musicMaster=Math.max(0,Math.min(1,value));if(!activeMusic||!musicEnabled||activeMusic.paused||musicFadeTimer!==undefined)return;if(musicLevelTimer!==undefined)window.clearInterval(musicLevelTimer);const from=activeMusic.volume,target=musicGain(),started=performance.now();musicLevelTimer=window.setInterval(()=>{const progress=Math.min(1,(performance.now()-started)/180);if(activeMusic)activeMusic.volume=from+(target-from)*progress;if(progress>=1){if(musicLevelTimer!==undefined)window.clearInterval(musicLevelTimer);musicLevelTimer=undefined;}},25);}

export function setMusicEnabled(value:boolean,nextScene:MusicScene='game'){
 const sceneChanged=scene!==nextScene;
 if(sceneChanged&&nextScene==='game'){
  director=new AdaptiveMusicDirector(adaptiveConfig);selectedTrack=adaptiveConfig.tracks.find(t=>t.id==='bard')??adaptiveConfig.tracks[0];profileVolume=1;failedTracks.clear();
 }
 if(sceneChanged||!value)clearMusicInterlude();
 musicEnabled=value;scene=nextScene;
 if(!value){
  musicRequest++;removeUnlockListener?.();
  if(musicFadeTimer!==undefined)window.clearInterval(musicFadeTimer);
  if(musicLevelTimer!==undefined)window.clearInterval(musicLevelTimer);
  musicFadeTimer=undefined;
  musicLevelTimer=undefined;

  for(const track of liveMusicTracks)releaseTrack(track);
  activeMusic?.pause();activeMusic=undefined;
  return;
 }
 if(sceneChanged)musicDucked=false;
 installUnlockListener();

 beginMusic();
}

/** Restart the menu soundtrack when the main screen is entered again. */
export function restartMenuMusic(){
 if(menuLoading||!musicEnabled||scene!=='menu'||!activeMusic)return;
 try{activeMusic.currentTime=0;}catch{/* Media metadata may still be loading. */}
 beginMusic();
}

/** Stop the game soundtrack immediately before returning to the menu. */
export function returnToMenuMusic(enabled:boolean){
 setMusicEnabled(false,'menu');
 setMusicEnabled(enabled,'menu');
 restartMenuMusic();
}

export function setMusicDucked(value:boolean){
 musicDucked=value;
 if(!activeMusic||!musicEnabled||activeMusic.paused||musicFadeTimer!==undefined)return;
 if(musicLevelTimer!==undefined)window.clearInterval(musicLevelTimer);
 const from=activeMusic.volume,target=musicGain(),started=performance.now();
 musicLevelTimer=window.setInterval(()=>{
  const progress=Math.min(1,(performance.now()-started)/360),eased=progress*progress*(3-2*progress);
  if(activeMusic)activeMusic.volume=from+(target-from)*eased;
  if(progress>=1){if(musicLevelTimer!==undefined)window.clearInterval(musicLevelTimer);musicLevelTimer=undefined;}
 },30);
}

let lastSheepSoundAt=-Infinity;
export function playGameSound(kind:SoundKind){
 if(menuLoading||!effectsEnabled||typeof window==='undefined'||document.hidden)return;
 const play=(url=effects[kind])=>{
  if(menuLoading||!effectsEnabled||document.hidden||liveEffects.size>=6)return;
  const sound=new Audio(url);
  sound.preload='auto';sound.volume=soundVolumes[kind]*(kind==='uiClick'?interfaceMaster:soundMaster);
  liveEffects.add(sound);
  const release=()=>liveEffects.delete(sound);
  sound.addEventListener('ended',release,{once:true});sound.addEventListener('error',release,{once:true});
  void sound.play().catch(release);
 };
 if(kind==='build'){
  play();
  // Each strike lasts 340 ms. Leave 300 ms of silence between strikes.
  scheduleEffect(()=>play('/audio/hammer-strike-2.wav'),640);
  scheduleEffect(()=>play('/audio/hammer-strike-1.wav'),1280);
  return;
 }
 if(kind==='sheep'){
  const now=performance.now();if(now-lastSheepSoundAt<700)return;lastSheepSoundAt=now;
  play();
  for(let index=1;index<4;index++)scheduleEffect(play,index*100);
  return;
 }
 play();
}

type NavalSound='water-splash'|'timber-crack'|'fire-crackle'|'ship-submerge'|'stone-fall';
let navalContext:AudioContext|undefined;
const navalBuffers=new Map<NavalSound,Promise<AudioBuffer>>();
const navalVoices=new Set<AudioBufferSourceNode>();
/** Short positional ambience for cosmetic events, limited to four concurrent voices. */
export function playNavalSound(kind:NavalSound,x=0,y=0){
 if(menuLoading||!effectsEnabled||typeof window==='undefined'||document.hidden||!window.AudioContext||navalVoices.size>=4)return;
 try{
  const context=navalContext??=new AudioContext();
  if(context.state==='suspended')void context.resume().catch(()=>{});
  let buffer=navalBuffers.get(kind);
  if(!buffer){buffer=fetch('/audio/'+kind+'.wav').then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer();}).then(b=>context.decodeAudioData(b));navalBuffers.set(kind,buffer);void buffer.catch(()=>navalBuffers.delete(kind));}
  void buffer.then(decoded=>{
   if(menuLoading||!effectsEnabled||navalVoices.size>=4)return;
   const source=context.createBufferSource(),gain=context.createGain(),pan=context.createStereoPanner();
   source.buffer=decoded;source.playbackRate.value=.96+Math.random()*.08;
   gain.gain.value=.38*soundMaster/(1+Math.hypot(x,y)*.08);pan.pan.value=Math.max(-1,Math.min(1,x/8));
   source.connect(gain).connect(pan).connect(context.destination);navalVoices.add(source);
   source.onended=()=>{navalVoices.delete(source);source.disconnect();gain.disconnect();pan.disconnect();};source.start();
  }).catch(()=>{});
 }catch{}
}

if(typeof window!=='undefined'&&typeof document!=='undefined'){
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopEffects();});
 window.addEventListener('pagehide',stopEffects);
}

let gallop:HTMLAudioElement|undefined,gallopActive=false;
/** Loop hoofbeats only while a mounted presentation is moving. */
export function setKnightGallop(active:boolean){
 if(typeof window==='undefined')return;
 gallopActive=active;
 if(!active||menuLoading||!effectsEnabled||document.hidden){gallop?.pause();return;}
 if(!gallop){gallop=new Audio('/audio/horse-gallop.mp3');gallop.loop=true;gallop.preload='auto';}
 gallop.volume=.32*soundMaster;
 if(gallop.paused)void gallop.play().catch(()=>{});
}
if(typeof window!=='undefined'){
 const resumeGallop=()=>{if(gallopActive)setKnightGallop(true);};
 window.addEventListener('pointerdown',resumeGallop,true);
 window.addEventListener('keydown',resumeGallop,true);
}

/** Preview through the same music player used during gameplay. */
export function previewAdaptiveTrack(id:string){
 const track=adaptiveConfig.tracks.find(t=>t.id===id);if(!track)return false;
 setMusicEnabled(true,'game');selectedTrack=track;profileVolume=1;failedTracks.delete(id);clearMusicInterlude();beginMusic();return true;
}
