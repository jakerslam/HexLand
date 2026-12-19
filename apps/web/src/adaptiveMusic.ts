import type {AtmosphericState} from '@hexlands/world';

export type MusicWeather='clear'|'cloudy'|'overcast'|'lightRain'|'heavyRain'|'storm'|'fog'|'snow';
export type MusicPeriod='dawn'|'morning'|'midday'|'afternoon'|'golden'|'dusk'|'night';
export type MusicContext={weather:MusicWeather;period:MusicPeriod;rain:number;visibility:number};
export type MusicTrack={id:string;name:string;url:string;artist:string;license:string;source:string;duration:number;mood:string;intensity:number;weight:number;volume:number;loop:boolean};
export type MusicProfile={id:string;weather?:MusicWeather[];periods?:MusicPeriod[];priority:number;tracks:string[];selection:'weighted'|'sequential'|'shuffle';volume:number;ambienceOnly?:boolean};
export type MusicConfig={version:1;tracks:MusicTrack[];profiles:MusicProfile[];fallback:string;fadeSeconds:number;stabilitySeconds:number;minProfileSeconds:number;minTrackSeconds:number;silenceMin:number;silenceMax:number;history:number};
const profile=(id:string,weather:MusicWeather[]|undefined,tracks:string[],priority=0,periods?:MusicPeriod[]):MusicProfile=>({id,weather,periods,priority,tracks,selection:'weighted',volume:1});
export const DEFAULT_MUSIC_CONFIG:MusicConfig={
 version:1,fadeSeconds:4,stabilitySeconds:8,minProfileSeconds:30,minTrackSeconds:25,silenceMin:18,silenceMax:30,history:2,fallback:'default',
 tracks:[
  {id:'bard',name:'The Bard’s Tale',url:'/audio/bards-tale.mp3',artist:'RandomMind',license:'CC0',source:'https://opengameart.org/content/medieval-the-bards-tale',duration:158.589,mood:'pastoral',intensity:.55,weight:1,volume:1,loop:false},
  {id:'town',name:'Town Theme RPG',url:'/audio/town-theme-menu.mp3',artist:'cynicmusic',license:'CC0',source:'https://opengameart.org/content/town-theme-rpg',duration:97.489,mood:'warm',intensity:.35,weight:1,volume:.85,loop:false},
  {id:'ambient',name:'Medieval Ambient',url:'/audio/pixabay-medieval-ambient.mp3',artist:'DeusLower',license:'Pixabay Content License',source:'https://pixabay.com/music/ambient-medieval-ambient-236809/',duration:210.756,mood:'reflective',intensity:.2,weight:1,volume:.85,loop:false}
 ],
 profiles:[
  profile('default',undefined,['bard','town']),
  profile('clear',['clear','cloudy'],['bard','town']),
  profile('overcast',['overcast'],['ambient','town']),
  profile('rain',['lightRain','heavyRain'],['ambient','town']),
  profile('storm',['storm'],['ambient'],2),
  profile('fog',['fog'],['ambient']),profile('snow',['snow'],['ambient','town']),
  profile('rain-night',['lightRain','heavyRain','storm'],['ambient'],3,['night','dusk']),
  profile('golden',undefined,['town','bard'],1,['golden','dawn']),
  profile('night',undefined,['ambient','town'],1,['night'])
 ]
};
export function musicContext(weather:AtmosphericState,phase:number):MusicContext{
 const p=((phase%1)+1)%1;
 const period:MusicPeriod=p<.18?'night':p<.25?'dawn':p<.4?'morning':p<.58?'midday':p<.65?'afternoon':p<.71?'golden':p<.78?'dusk':'night';
 const rain=weather.precipitationIntensity;
 const kind:MusicWeather=weather.precipitation==='snow'?'snow':weather.stormIntensity>.68?'storm':rain>.6?'heavyRain':rain>.08?'lightRain':weather.visibility<.65?'fog':weather.cloudCoverage>.65?'overcast':weather.cloudCoverage>.15?'cloudy':'clear';
 return {weather:kind,period,rain,visibility:weather.visibility};
}
export function resolveMusicProfile(config:MusicConfig,context:MusicContext){
 const matches=config.profiles.filter(p=>(!p.weather?.length||p.weather.includes(context.weather))&&(!p.periods?.length||p.periods.includes(context.period)));
 const specificity=(p:MusicProfile)=>Number(!!p.weather?.length)+Number(!!p.periods?.length);
 matches.sort((a,b)=>b.priority-a.priority||specificity(b)-specificity(a)||a.id.localeCompare(b.id));
 const selected=matches[0]??config.profiles.find(p=>p.id===config.fallback);
 return {profile:selected,reason:selected?`Matched ${selected.id} (priority ${selected.priority}, ${specificity(selected)} conditions)`:'No matching profile'};
}
/** Time is supplied by the caller in seconds, making stability and selection testable. */
export class AdaptiveMusicDirector{
 private current?:string;private candidate?:string;private candidateSince=0;private profileSince=0;private trackSince=0;
 private history:string[]=[];private cursor=0;private shuffle:string[]=[];
 constructor(public config:MusicConfig=DEFAULT_MUSIC_CONFIG,private random:()=>number=Math.random){}
 update(context:MusicContext,now:number){
  const resolved=resolveMusicProfile(this.config,context),id=resolved.profile?.id;
  if(!id)return {...resolved,changed:false};
  if(!this.current){this.current=id;this.profileSince=now;return {...resolved,changed:true};}
  if(id!==this.candidate){this.candidate=id;this.candidateSince=now;}
  const changed=id!==this.current&&now-this.candidateSince>=this.config.stabilitySeconds&&now-this.profileSince>=this.config.minProfileSeconds&&now-this.trackSince>=this.config.minTrackSeconds;
  if(changed){this.current=id;this.profileSince=now;this.cursor=0;this.shuffle=[];}
  return {profile:this.config.profiles.find(p=>p.id===this.current),reason:changed?resolved.reason:`${resolved.reason}; holding ${this.current}`,changed};
 }
 nextTrack(now:number,excluded:ReadonlySet<string>=new Set()){
  const p=this.config.profiles.find(p=>p.id===this.current)??this.config.profiles.find(p=>p.id===this.config.fallback);
  if(!p||p.ambienceOnly)return undefined;
  const tracks=p.tracks.flatMap(id=>{const t=this.config.tracks.find(t=>t.id===id);return t&&!excluded.has(t.id)?[t]:[];});
  if(!tracks.length){
   const fallback=this.config.profiles.find(f=>f.id===this.config.fallback&&f.id!==p.id);
   if(!fallback||fallback.ambienceOnly)return undefined;
   const available=fallback.tracks.find(id=>!excluded.has(id));
   const track=this.config.tracks.find(t=>t.id===available);
   if(track){this.history.push(track.id);this.trackSince=now;}
   return track;
  }
  const recent=new Set(this.config.history>0?this.history.slice(-this.config.history):[]);
  const eligible=tracks.filter(t=>!recent.has(t.id));const pool=eligible.length?eligible:tracks;
  let chosen:MusicTrack|undefined;
  if(p.selection==='sequential'){chosen=tracks[this.cursor++%tracks.length];}
  else if(p.selection==='shuffle'){
   if(!this.shuffle.length){this.shuffle=pool.map(t=>t.id);for(let i=this.shuffle.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[this.shuffle[i],this.shuffle[j]]=[this.shuffle[j]!,this.shuffle[i]!];}}
   const id=this.shuffle.shift();chosen=tracks.find(t=>t.id===id);
  }else{
   let roll=this.random()*pool.reduce((n,t)=>n+Math.max(.001,t.weight),0);
   chosen=pool.find(t=>(roll-=Math.max(.001,t.weight))<=0)??pool.at(-1);
  }
  if(chosen){this.history.push(chosen.id);this.history=this.history.slice(-Math.max(1,this.config.history));this.trackSince=now;}
  return chosen;
 }
 get profileId(){return this.current;}
}
export function validateMusicConfig(value:unknown):value is MusicConfig{
 if(!value||typeof value!=='object')return false;
 const c=value as MusicConfig,n=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 const weather=['clear','cloudy','overcast','lightRain','heavyRain','storm','fog','snow'],periods=['dawn','morning','midday','afternoon','golden','dusk','night'];
 return c.version===1&&Array.isArray(c.tracks)&&c.tracks.length>0&&c.tracks.every(t=>t&&typeof t.id==='string'&&typeof t.name==='string'&&typeof t.url==='string'&&/^\/audio\/[\w.-]+\.(mp3|m4a|ogg|wav)$/i.test(t.url)&&typeof t.artist==='string'&&typeof t.license==='string'&&typeof t.source==='string'&&typeof t.mood==='string'&&n(t.duration,0,86400)&&n(t.weight,0,100)&&n(t.volume,0,1)&&n(t.intensity,0,1)&&typeof t.loop==='boolean')
 &&new Set(c.tracks.map(t=>t.id)).size===c.tracks.length&&Array.isArray(c.profiles)&&c.profiles.length>0
 &&c.profiles.every(p=>p&&typeof p.id==='string'&&n(p.priority,-100,100)&&n(p.volume,0,1)&&['weighted','sequential','shuffle'].includes(p.selection)&&Array.isArray(p.tracks)&&p.tracks.every(id=>c.tracks.some(t=>t.id===id))&&(!p.weather||Array.isArray(p.weather)&&p.weather.every(w=>weather.includes(w)))&&(!p.periods||Array.isArray(p.periods)&&p.periods.every(v=>periods.includes(v))))
 &&new Set(c.profiles.map(p=>p.id)).size===c.profiles.length&&c.profiles.some(p=>p.id===c.fallback)&&n(c.fadeSeconds,0,30)&&n(c.stabilitySeconds,0,300)&&n(c.minProfileSeconds,0,600)&&n(c.minTrackSeconds,0,600)&&n(c.silenceMin,0,600)&&n(c.silenceMax,c.silenceMin,600)&&n(c.history,0,20);
}
