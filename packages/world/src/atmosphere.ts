import {weatherForDay,type WeatherMode} from './weather';

export interface AtmospherePosition {x:number;y:number}
export interface AtmosphereTerrain {
 elevation?:number;
 /** Proximity to water, from zero to one. */
 coastal?:number;
 /** Terrain exposure to the prevailing wind, from -1 to 1. */
 exposure?:number;
}
export interface AtmosphericState {
 season:'summer'|'autumn'|'winter'|'spring';
 temperature:number;groundTemperature:number;humidity:number;pressure:number;
 windDirection:number;windSpeed:number;gust:number;cloudCoverage:number;cloudDensity:number;cloudDarkness:number;
 precipitation:'none'|'rain'|'snow';precipitationIntensity:number;visibility:number;
 stormIntensity:number;surfaceMoisture:number;snowAccumulation:number;
}
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
function hash(seed:number,x:number,y:number){
 let h=Math.imul(x,374761393)^Math.imul(y,668265263)^seed;
 h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;
}
/** Bilinear interpolation of a seeded, low resolution atmospheric lattice. */
function field(seed:number,x:number,y:number){
 const ix=Math.floor(x),iy=Math.floor(y),u=smooth(x-ix),v=smooth(y-iy);
 return mix(mix(hash(seed,ix,iy),hash(seed,ix+1,iy),u),
  mix(hash(seed,ix,iy+1),hash(seed,ix+1,iy+1),u),v);
}
/**
 * Pure world-space weather. Time is measured in simulation days, including
 * fractions. The moving lattice is independent of frame rate and hex borders.
 * Terrain values are supplied by the caller so the field remains reusable.
 */
export function sampleAtmosphere(seed:number,position:AtmospherePosition,days:number,
 mode:WeatherMode='daily',terrain:AtmosphereTerrain={}):AtmosphericState{
 const time=Number.isFinite(days)?Math.max(0,days):0;
 const day=Math.floor(time),fraction=time-day;
 const current=weatherForDay(seed,day+1,mode),next=weatherForDay(seed,day+2,mode);
 const transition=smooth((fraction-.72)/.28);
 const cover=mix(current.config.cloudCover,next.config.cloudCover,transition);
 const rain=mix(current.config.rain,next.config.rain,transition);
 const wind=mix(current.wind,next.wind,transition);
 const x=position.x/7-time*.65,y=position.y/7-time*.24;
 const pressure=field(seed^0x4172,x,y);
 const detail=field(seed^0x7819,x*2.1+time*.09,y*2.1);
 const system=smooth((pressure*.78+detail*.22-.27)/.48);
 const elevation=terrain.elevation??0,coastal=clamp(terrain.coastal??0);
 const exposure=Math.max(-1,Math.min(1,terrain.exposure??0));
 const localCover=mode==='daily'?clamp(cover+(system-.5)*.65):cover;
 const precipitationIntensity=mode==='daily'?clamp(rain*smooth((system-.22)/.58)*(1+Math.max(0,exposure)*.12)):rain;
 const seasonPhase=((time%32)+32)%32/8;
 const season=(['summer','autumn','winter','spring'] as const)[Math.floor(seasonPhase)]!;
 const temperature=12+10*Math.cos(time*Math.PI/16)+5*(field(seed^0x8121,position.x/13,position.y/13)-.5)
  -Math.max(0,elevation)*4+Math.sin(time*Math.PI*2)*2;
 return {season,temperature,groundTemperature:temperature+1.5*(1-localCover),
  humidity:clamp(.32+localCover*.39+coastal*.17+precipitationIntensity*.14),
  pressure:1-system*.6,windDirection:Math.atan2(.24,.65),
  windSpeed:wind*(.83+.34*system)*(1+exposure*.15),
  gust:precipitationIntensity*.35,cloudCoverage:localCover,cloudDensity:clamp(localCover*.8+system*.2),
  cloudDarkness:clamp(mix(current.config.cloudDarkness,next.config.cloudDarkness,transition)+(localCover-cover)*.5),
  precipitation:precipitationIntensity<.01?'none':temperature<0?'snow':'rain',
  precipitationIntensity,visibility:clamp(1-precipitationIntensity*.42-localCover*.12),
  stormIntensity:mode==='rainfall'?0:precipitationIntensity,surfaceMoisture:precipitationIntensity,
  snowAccumulation:temperature<0?precipitationIntensity:0};
}
