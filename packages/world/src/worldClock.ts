import {bearingVector} from './orientation';
/** Simulation minutes are independent of animation and wall-clock time. */
export type WorldClockMode='turn'|'round'|'continuous'|'frozen';
export interface WorldClockConfig {startMinute:number;minutesPerTurn:number;minutesPerRound:number;dayMinutes:number;mode:WorldClockMode}
export interface WorldClockState {version:1;elapsedMinutes:number;config:WorldClockConfig}
export const DEFAULT_WORLD_CLOCK:WorldClockConfig={startMinute:480,minutesPerTurn:60,minutesPerRound:240,dayMinutes:1440,mode:'turn'};
export function createWorldClock(config:Partial<WorldClockConfig>={}):WorldClockState{
 const c={...DEFAULT_WORLD_CLOCK,...config};
 if(!['turn','round','continuous','frozen'].includes(c.mode)||!Number.isFinite(c.startMinute)||!Number.isFinite(c.dayMinutes)||c.dayMinutes<=0||!Number.isFinite(c.minutesPerTurn)||c.minutesPerTurn<0||!Number.isFinite(c.minutesPerRound)||c.minutesPerRound<0)throw new RangeError('Invalid world clock configuration');
 return {version:1,elapsedMinutes:0,config:c};
}
export type WorldClockEvent={type:'turnCompleted'|'roundCompleted'}|{type:'previewElapsed';minutes:number};
export function advanceWorldClock(clock:WorldClockState,event:WorldClockEvent):WorldClockState{
 const c=clock.config;
 const amount=event.type==='turnCompleted'&&c.mode==='turn'?c.minutesPerTurn:event.type==='roundCompleted'&&c.mode==='round'?c.minutesPerRound:event.type==='previewElapsed'&&c.mode==='continuous'&&Number.isFinite(event.minutes)?Math.max(0,event.minutes):0;
 return amount?{...clock,elapsedMinutes:clock.elapsedMinutes+amount}:clock;
}
export function worldClockReading(clock:WorldClockState){
 const {dayMinutes,startMinute}=clock.config,total=startMinute+clock.elapsedMinutes;
 const day=Math.floor(total/dayMinutes),minute=((total%dayMinutes)+dayMinutes)%dayMinutes;
 return {day:day+1,minute,phase:minute/dayMinutes};
}
export type WorldLightingMode='fixed'|'daylight'|'dayNight';
/** Solar presentation only. The clock remains unchanged by graphics settings. */
export function worldSolarLighting(phase:number,mode:WorldLightingMode){
 const t=((phase%1)+1)%1,angle=(t-.5)*Math.PI*2;
 const elevation=mode==='fixed'?50:mode==='daylight'?50+22*Math.cos(angle):65*Math.cos(angle);
 const bearing=mode==='fixed'?135:(90+t*360)%360,v=bearingVector(bearing),e=elevation*Math.PI/180;
 const daylight=mode==='dayNight'?Math.max(0,Math.min(1,(elevation+8)/20)):1;
 const warm=mode==='fixed'?.15:Math.max(0,Math.min(1,(38-elevation)/38))*daylight;
 const channel=(a:number,b:number,amount=warm)=>Math.round(a+(b-a)*amount).toString(16).padStart(2,'0');
 const night=1-daylight;
 return {solarBearing:bearing,solarElevation:elevation,sunDirection:{x:v.x*Math.cos(e),y:v.y*Math.cos(e),z:Math.sin(e)},
  sunIntensity:1.65*daylight,sunColor:'#'+channel(255,255)+channel(251,218)+channel(243,175),
  ambientIntensity:.36+.42*daylight,skyColor:'#'+channel(227,158,night)+channel(241,189,night)+channel(251,232,night),groundColor:'#8c8170'};
}

/** A stylized moon opposite the sun, used only by the day/night presentation. */
export function worldMoonLighting(phase:number){
 const sun=worldSolarLighting(phase,'dayNight');
 const strength=Math.max(0,Math.min(1,(-sun.solarElevation-2)/28));
 const direction={x:-sun.sunDirection.x,y:-sun.sunDirection.y,z:Math.max(.08,-sun.sunDirection.z)};
 const length=Math.hypot(direction.x,direction.y,direction.z);
 return {direction:{x:direction.x/length,y:direction.y/length,z:direction.z/length},intensity:.32*strength,color:'#a9caff'};
}
