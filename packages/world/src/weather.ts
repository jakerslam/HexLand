/** Daily visual weather is derived from the world seed and simulation day. */
export const WEATHER_IDS=['clear','slightlyCloudy','overcast','rainfall','rainstorm'] as const;
export type WeatherId=typeof WEATHER_IDS[number];
export type WeatherMode='daily'|WeatherId;
export interface WeatherConfig {
 label:string;cloudCover:number;cloudDarkness:number;rain:number;windMin:number;windMax:number;
}
export const WEATHER_CONFIGS:Record<WeatherId,WeatherConfig>={
 clear:{label:'Clear',cloudCover:0,cloudDarkness:0,rain:0,windMin:.18,windMax:.48},
 slightlyCloudy:{label:'Slightly cloudy',cloudCover:.28,cloudDarkness:.04,rain:0,windMin:.35,windMax:.72},
 overcast:{label:'Overcast',cloudCover:.82,cloudDarkness:.56,rain:0,windMin:.48,windMax:.95},
 rainfall:{label:'Gentle rainfall',cloudCover:.78,cloudDarkness:.38,rain:.36,windMin:.35,windMax:.7},
 rainstorm:{label:'Rainstorm',cloudCover:1,cloudDarkness:.88,rain:1,windMin:.85,windMax:1.35}
};
function weatherHash(seed:number,day:number){
 let n=(seed^Math.imul(day,0x9e3779b1))>>>0;
 n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97);
 return ((n^(n>>>15))>>>0)/4294967296;
}
export function weatherForDay(seed:number,day:number,mode:WeatherMode='daily'):{id:WeatherId;config:WeatherConfig;wind:number}{
 const value=weatherHash(seed,Math.max(1,Math.floor(day)));
 const id=mode!=='daily'&&WEATHER_IDS.includes(mode)?mode:value<.25?'clear':value<.60?'slightlyCloudy':value<.85?'overcast':'rainstorm';
 const config=WEATHER_CONFIGS[id],variation=weatherHash(seed^0x5bd1e995,Math.max(1,Math.floor(day)));
 return {id,config,wind:config.windMin+(config.windMax-config.windMin)*variation};
}
