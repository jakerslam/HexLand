type SoundKind='dice'|'resource'|'build'|'trade'|'robber'|'victory'|'defeat'|'uiClick';
type MusicScene='menu'|'game';

const effects:Record<SoundKind,string>={
 dice:'/audio/wooden-dice-roll.wav',
 resource:'/audio/resource-pickup.ogg',
 build:'/audio/wood-hammer-hit.ogg',
 trade:'/audio/coin-drop.ogg',
 robber:'/audio/witch-cackle.ogg',
 victory:'/audio/victory-rise.m4a',
 defeat:'/audio/defeat-downer.m4a',
 uiClick:'/audio/menu-click.ogg',
};
const musicTracks:Record<MusicScene,string>={
 menu:'/audio/town-theme-menu.mp3',
 game:'/audio/pixabay-medieval-ambient.mp3',
};

let effectsEnabled=false;
let musicEnabled=false;
let scene:MusicScene='menu';
let activeMusic:HTMLAudioElement|undefined;
let musicFadeTimer:number|undefined;
let musicLevelTimer:number|undefined;
let ambienceTimer:number|undefined;
let unlockListenerInstalled=false;
let musicDucked=false;
const musicVolume=.24;
let musicMaster=1;
let soundMaster=1;
const soundVolumes:Record<SoundKind,number>={dice:.52,resource:.22,build:.32,trade:.42,robber:.5,victory:.45,defeat:.38,uiClick:.3};

function currentTrack(){return musicTracks[scene];}

function startSceneAmbience(){
 if(ambienceTimer!==undefined)window.clearInterval(ambienceTimer);
 ambienceTimer=undefined;
 if(!musicEnabled||scene!=='game')return;
 ambienceTimer=window.setInterval(()=>{
  if(!musicEnabled||scene!=='game'||Math.random()>.58)return;
  const birds=new Audio('/audio/birds.ogg');birds.volume=.045*musicMaster;void birds.play().catch(()=>{});
 },24000);
}

function beginMusic(){
 if(!musicEnabled||typeof window==='undefined')return;
 const url=currentTrack();
 if(activeMusic?.src.endsWith(url)){
  if(activeMusic.paused)void activeMusic.play().catch(()=>{});
  return;
 }
 if(musicFadeTimer!==undefined)window.clearInterval(musicFadeTimer);
 if(musicLevelTimer!==undefined)window.clearInterval(musicLevelTimer);
 musicLevelTimer=undefined;
 const previous=activeMusic;
 const previousVolume=previous?.volume??0;
 const next=new Audio(url);next.loop=true;next.preload='auto';next.volume=0;
 activeMusic=next;
 void next.play().then(()=>{
  const started=performance.now();
  musicFadeTimer=window.setInterval(()=>{
   const progress=Math.min(1,(performance.now()-started)/850);
   next.volume=musicVolume*musicMaster*(musicDucked?.42:1)*progress;
   if(previous)previous.volume=previousVolume*(1-progress);
   if(progress>=1){
    if(musicFadeTimer!==undefined)window.clearInterval(musicFadeTimer);
    musicFadeTimer=undefined;
    if(previous){previous.pause();previous.src='';}
    startSceneAmbience();
   }
  },35);
 }).catch(()=>{
  // Browsers may block the initial soundtrack until the first user gesture.
  if(activeMusic===next)activeMusic=previous;
 });
}

function installUnlockListener(){
 if(unlockListenerInstalled||typeof window==='undefined')return;
 unlockListenerInstalled=true;
 const unlock=()=>{
  if(musicEnabled)beginMusic();
  window.removeEventListener('pointerdown',unlock);
  window.removeEventListener('keydown',unlock);
  unlockListenerInstalled=false;
 };
 window.addEventListener('pointerdown',unlock,{once:true});
 window.addEventListener('keydown',unlock,{once:true});
}

export function setSoundEnabled(value:boolean){effectsEnabled=value;}
export function setSoundVolume(value:number){soundMaster=Math.max(0,Math.min(1,value));}
export function setMusicVolume(value:number){musicMaster=Math.max(0,Math.min(1,value));if(!activeMusic||!musicEnabled||activeMusic.paused||musicFadeTimer!==undefined)return;if(musicLevelTimer!==undefined)window.clearInterval(musicLevelTimer);const from=activeMusic.volume,target=musicVolume*musicMaster*(musicDucked?.42:1),started=performance.now();musicLevelTimer=window.setInterval(()=>{const progress=Math.min(1,(performance.now()-started)/180);if(activeMusic)activeMusic.volume=from+(target-from)*progress;if(progress>=1){if(musicLevelTimer!==undefined)window.clearInterval(musicLevelTimer);musicLevelTimer=undefined;}},25);}

export function setMusicEnabled(value:boolean,nextScene:MusicScene='game'){
 const sceneChanged=scene!==nextScene;
 musicEnabled=value;scene=nextScene;
 if(!value){
  if(musicFadeTimer!==undefined)window.clearInterval(musicFadeTimer);
  if(musicLevelTimer!==undefined)window.clearInterval(musicLevelTimer);
  musicFadeTimer=undefined;
  musicLevelTimer=undefined;
  if(ambienceTimer!==undefined)window.clearInterval(ambienceTimer);
  ambienceTimer=undefined;
  activeMusic?.pause();activeMusic=undefined;
  return;
 }
 if(sceneChanged)musicDucked=false;
 installUnlockListener();
 if(sceneChanged||(activeMusic&&!activeMusic.paused))startSceneAmbience();
 beginMusic();
}

export function setMusicDucked(value:boolean){
 musicDucked=value;
 if(!activeMusic||!musicEnabled||activeMusic.paused||musicFadeTimer!==undefined)return;
 if(musicLevelTimer!==undefined)window.clearInterval(musicLevelTimer);
 const from=activeMusic.volume,target=musicVolume*musicMaster*(value?.42:1),started=performance.now();
 musicLevelTimer=window.setInterval(()=>{
  const progress=Math.min(1,(performance.now()-started)/360),eased=progress*progress*(3-2*progress);
  if(activeMusic)activeMusic.volume=from+(target-from)*eased;
  if(progress>=1){if(musicLevelTimer!==undefined)window.clearInterval(musicLevelTimer);musicLevelTimer=undefined;}
 },30);
}

export function playGameSound(kind:SoundKind){
 if(!effectsEnabled||typeof window==='undefined')return;
 const sound=new Audio(effects[kind]);
 sound.preload='auto';sound.volume=soundVolumes[kind]*soundMaster;
 void sound.play().catch(()=>{});
}
