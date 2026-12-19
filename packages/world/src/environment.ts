import {WEATHER_IDS,type WeatherMode} from './weather';
import {bearingVector,normalizeBearing,oppositeBearing,signedBearingDifference,type Point2} from './orientation';

export type EnvironmentPreset='living'|'calm'|'breezy'|'golden'|'inspection';
export const LIGHTING_SCENES=['live','morning','midday','overcast','rainfall','golden','twilight','night','storm'] as const;
export type LightingScene=typeof LIGHTING_SCENES[number];
export const LIGHTING_SCENE_PHASE:Record<Exclude<LightingScene,'live'>,number>={
 morning:.32,midday:.5,overcast:.62,rainfall:.6,golden:.68,twilight:.72,night:0,storm:.63
};
export interface EnvironmentConfig {
 lightingScene:LightingScene;
 weatherMode:WeatherMode; preset:EnvironmentPreset; dynamicSun:boolean; dynamicWind:boolean; reducedMotion:boolean;
 lightningIntensity:number; thunderVolume:number;
 sunPower:number; ambientPower:number; warmth:number; shadowStrength:number; shadowHz:number; shadowResolution:number;
 speed:number; cycleSeconds:number; solarStart:number; solarElevation:number; minElevation:number; maxElevation:number; rotation:1|-1;
 windOrigin:number; prevailingWind:number; minWind:number; maxWind:number; variation:number; changeSeconds:number; intensitySeconds:number; maxTurnRate:number;
 gustSeconds:number; gustInterval:number; gustStrength:number; calmProbability:number; calmSeconds:number; seed:number;
}
export const ENVIRONMENT_DEFAULTS:EnvironmentConfig={lightingScene:'live',weatherMode:'daily',preset:'living',dynamicSun:true,dynamicWind:true,reducedMotion:false,lightningIntensity:1,thunderVolume:1,sunPower:1,ambientPower:1,warmth:1,shadowStrength:.32,shadowHz:10,shadowResolution:2048,speed:1,cycleSeconds:900,solarStart:135,solarElevation:50,minElevation:28,maxElevation:72,rotation:1,windOrigin:242,prevailingWind:242,minWind:.35,maxWind:1,variation:55,changeSeconds:75,intensitySeconds:50,maxTurnRate:2,gustSeconds:9,gustInterval:48,gustStrength:.22,calmProbability:.14,calmSeconds:20,seed:42851};
export const ENVIRONMENT_PRESETS:Record<EnvironmentPreset,Partial<EnvironmentConfig>>={
 living:{},calm:{dynamicSun:false,dynamicWind:false,solarStart:315,solarElevation:55,minWind:.2,maxWind:.2,windOrigin:62},
 breezy:{windOrigin:135,prevailingWind:135,minWind:.7,maxWind:1,gustStrength:.3},
 golden:{dynamicSun:false,solarStart:255,solarElevation:30,minWind:.4,maxWind:.6},
 inspection:{dynamicSun:false,dynamicWind:false,solarStart:315,solarElevation:60,minWind:.5,maxWind:.5}
};
export function environmentPreset(preset:EnvironmentPreset):EnvironmentConfig{return{...ENVIRONMENT_DEFAULTS,...ENVIRONMENT_PRESETS[preset],preset};}
export function normalizeEnvironment(raw:Partial<EnvironmentConfig>={}):EnvironmentConfig{
 const d=ENVIRONMENT_DEFAULTS,c={...d,...raw},num=(v:number,f:number,min:number,max:number)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):f;
 const minElevation=num(c.minElevation,d.minElevation,5,85),minWind=num(c.minWind,d.minWind,0,2);
 return {...c,lightingScene:LIGHTING_SCENES.includes(c.lightingScene)?c.lightingScene:'live',weatherMode:c.weatherMode==='daily'||WEATHER_IDS.includes(c.weatherMode as never)?c.weatherMode:'daily',preset:c.preset in ENVIRONMENT_PRESETS?c.preset:'living',dynamicSun:!!c.dynamicSun,dynamicWind:!!c.dynamicWind,reducedMotion:!!c.reducedMotion,
 lightningIntensity:num(c.lightningIntensity,1,0,1),thunderVolume:num(c.thunderVolume,1,0,1),
 sunPower:num(c.sunPower,1,0,3),ambientPower:num(c.ambientPower,1,0,3),warmth:num(c.warmth,1,0,2),shadowStrength:num(c.shadowStrength,.32,0,1),shadowHz:num(c.shadowHz,10,1,30),shadowResolution:[1024,2048,3072].includes(c.shadowResolution)?c.shadowResolution:2048,
 speed:num(c.speed,1,0,20),cycleSeconds:num(c.cycleSeconds,900,30,86400),solarStart:normalizeBearing(num(c.solarStart,315,-36000,36000)),solarElevation:num(c.solarElevation,48,5,85),minElevation,maxElevation:num(c.maxElevation,72,minElevation,85),rotation:c.rotation===-1?-1:1,
 windOrigin:normalizeBearing(num(c.windOrigin,62,-36000,36000)),prevailingWind:normalizeBearing(num(c.prevailingWind,62,-36000,36000)),minWind,maxWind:num(c.maxWind,1,minWind,2),variation:num(c.variation,55,0,180),changeSeconds:num(c.changeSeconds,75,10,3600),intensitySeconds:num(c.intensitySeconds,50,5,3600),maxTurnRate:num(c.maxTurnRate,2,.01,30),gustSeconds:num(c.gustSeconds,9,1,300),gustInterval:num(c.gustInterval,48,5,3600),gustStrength:num(c.gustStrength,.22,0,1),calmProbability:num(c.calmProbability,.14,0,1),calmSeconds:num(c.calmSeconds,20,1,300),seed:num(c.seed,42851,0,4294967295)>>>0};
}
function hash(seed:number,index:number){let x=(seed^Math.imul(index+1,0x9e3779b1))>>>0;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);return((x^(x>>>15))>>>0)/4294967296;}
const smooth=(t:number)=>t*t*(3-2*t);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export interface EnvironmentalSample {
 time:number; phase:number; solarBearing:number; solarElevation:number; sunDirection:{x:number;y:number;z:number};
 sunIntensity:number; sunColor:string; ambientIntensity:number; skyColor:string; groundColor:string;
 windOrigin:number; windTravel:number; windVelocity:Point2; baseWind:number; gust:number; windIntensity:number;
}
export function sampleEnvironment(time:number,input:EnvironmentConfig=ENVIRONMENT_DEFAULTS):EnvironmentalSample{
 const c=input,phase=((time/c.cycleSeconds)%1+1)%1,angle=phase*Math.PI*2;
 const startFraction=c.maxElevation===c.minElevation?.5:Math.max(0,Math.min(1,(c.solarElevation-c.minElevation)/(c.maxElevation-c.minElevation)));
 const elevation=c.dynamicSun?mix(c.minElevation,c.maxElevation,(1+Math.sin(angle+Math.asin(2*startFraction-1)))/2):c.solarElevation;
 const bearing=normalizeBearing(c.solarStart+(c.dynamicSun?phase*360*c.rotation:0)),v=bearingVector(bearing),el=elevation*Math.PI/180;
 const warmth=Math.max(0,Math.min(1,(70-elevation)/45*c.warmth)),color=(a:number,b:number)=>Math.round(mix(a,b,warmth));
 const initialDifference=signedBearingDifference(c.windOrigin,c.prevailingWind);
 const settling=Math.abs(initialDifference)<.001?0:Math.max(c.changeSeconds,1.5*Math.abs(initialDifference)/c.maxTurnRate);
 const elapsed=Math.max(0,time-settling),slot=elapsed/c.changeSeconds,index=Math.floor(slot),t=smooth(slot-index);
 // Smoothstep peaks at 1.5 times the average rate. Adjacent offsets
 // differ by at most twice spread, which keeps the turn rate bounded.
 const spread=Math.min(c.variation,c.maxTurnRate*c.changeSeconds/3);
 const target=(i:number)=>i===0?0:(hash(c.seed,i*3)-.5)*2*spread;
 const offset=mix(target(index),target(index+1),t);
 const origin=normalizeBearing(!c.dynamicWind?c.windOrigin:time<settling?c.windOrigin+initialDifference*smooth(Math.max(0,time)/settling):c.prevailingWind+offset);
 const intensitySlot=time/c.intensitySeconds,intensityIndex=Math.floor(intensitySlot),intensityT=smooth(intensitySlot-intensityIndex);
 const base=c.dynamicWind?mix(c.minWind,c.maxWind,mix(hash(c.seed+1,intensityIndex),hash(c.seed+1,intensityIndex+1),intensityT)):(c.minWind+c.maxWind)/2;
 const gs=Math.floor(time/c.gustInterval),gt=(time-gs*c.gustInterval)/Math.min(c.gustSeconds,c.gustInterval);
 const gust=c.dynamicWind&&gt<1?Math.sin(Math.PI*Math.max(0,gt))**2*c.gustStrength*(.55+.45*hash(c.seed+3,gs)):0;
 const calmPeriod=Math.max(c.calmSeconds*2,c.changeSeconds),cs=Math.floor(time/calmPeriod),ct=(time-cs*calmPeriod)/c.calmSeconds;
 const calm=c.dynamicWind&&hash(c.seed+7,cs)<c.calmProbability&&ct<1?Math.sin(Math.PI*Math.max(0,ct))**2:0;
 const intensity=Math.max(0,Math.min(2,(base+gust)*(1-calm))),travel=oppositeBearing(origin),w=bearingVector(travel);
 return{time,phase,solarBearing:bearing,solarElevation:elevation,sunDirection:{x:v.x*Math.cos(el),y:v.y*Math.cos(el),z:Math.sin(el)},sunIntensity:(1.35+.35*(1-warmth))*c.sunPower,sunColor:'#'+[color(255,255),color(251,224),color(243,184)].map(n=>n.toString(16).padStart(2,'0')).join(''),ambientIntensity:(.78+.12*warmth)*c.ambientPower,skyColor:'#e3f1fb',groundColor:'#8c8170',windOrigin:origin,windTravel:travel,windVelocity:{x:w.x*intensity,y:w.y*intensity},baseWind:base,gust,windIntensity:intensity};
}
/** Frame time is capped so restoring a hidden tab never jumps the environment. */
export class EnvironmentClock{
 time=0;
 advance(delta:number,config:EnvironmentConfig,paused=false){if(!paused&&Number.isFinite(delta))this.time+=Math.max(0,Math.min(.1,delta))*config.speed*(config.reducedMotion?.15:1);return this.time;}
 seek(seconds:number){this.time=Number.isFinite(seconds)?Math.max(0,seconds):0;}
}
/** Exponential response with a shortest angle path. */
export function respondBearing(current:number,target:number,delta:number,seconds:number){return normalizeBearing(current+signedBearingDifference(current,target)*(1-Math.exp(-Math.max(0,delta)/Math.max(.01,seconds))));}
export function sampleWindAt(_position:Point2,state:EnvironmentalSample){return state.windVelocity;}
