export const MAX_DRIFTING_CLOUDS=40;
export const MIN_RAIN_CLOUD_ALTITUDE=.5;
export interface RainCloud {
 x:number;y:number;altitude:number;radiusX:number;radiusY:number;precipitation:number;
}

/** Pack two RGBA rows for a fixed-size, nearest-filtered cloud data texture. */
export function packRainClouds(data:Float32Array,clouds:readonly RainCloud[],result={count:0,active:0}){
 if(data.length!==MAX_DRIFTING_CLOUDS*8)throw new RangeError('Invalid rain cloud buffer capacity');
 let count=0,active=0;
 for(let i=0;i<MAX_DRIFTING_CLOUDS;i++){
  const c=clouds[i],valid=!!c&&Number.isFinite(c.x)&&Number.isFinite(c.y)&&Number.isFinite(c.altitude)
   &&Number.isFinite(c.radiusX)&&Number.isFinite(c.radiusY)&&Number.isFinite(c.precipitation)
   &&c.altitude>=MIN_RAIN_CLOUD_ALTITUDE&&c.radiusX>0&&c.radiusY>0;
  const p=i*4,f=(MAX_DRIFTING_CLOUDS+i)*4;
  if(valid&&c){
   const intensity=Math.max(0,Math.min(1,c.precipitation));
   data[p]=c.x;data[p+1]=c.y;data[p+2]=c.altitude;data[p+3]=intensity;
   data[f]=c.radiusX;data[f+1]=c.radiusY;data[f+2]=1;data[f+3]=0;
   count=i+1;if(intensity>.001)active++;
  }else{
   // Inactive slots remain safe even if a shader samples them.
   data[p]=0;data[p+1]=0;data[p+2]=1;data[p+3]=0;
   data[f]=1;data[f+1]=1;data[f+2]=0;data[f+3]=0;
  }
 }
 result.count=count;result.active=active;return result;
}
