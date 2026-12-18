import * as THREE from 'three';
import {sampleAtmosphere,sampleTerrainHeight,type WorldGraph,type WeatherMode} from '@hexlands/world';

/** Shared world-space field for cloud placement and precipitation shaders. */
export function createWeatherField(world:WorldGraph){
 const tiles=Object.values(world.tiles),xs=tiles.map(t=>1.5*t.q),ys=tiles.map(t=>Math.sqrt(3)*(t.r+t.q/2));
 const minX=Math.min(...xs)-3,minY=Math.min(...ys)-3,width=Math.max(...xs)+3-minX,height=Math.max(...ys)+3-minY;
 const resolution=24,data=new Uint8Array(resolution*resolution*4);
 const texture=new THREE.DataTexture(data,resolution,resolution,THREE.RGBAFormat);
 texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;
 const water=tiles.filter(t=>t.terrainId==='lake').map(t=>({x:1.5*t.q,y:Math.sqrt(3)*(t.r+t.q/2)}));
 const terrain=Array.from({length:resolution*resolution},(_,i)=>{
  const x=minX+(i%resolution+.5)/resolution*width,y=minY+(Math.floor(i/resolution)+.5)/resolution*height;
  const elevation=sampleTerrainHeight(world,x,y);
  const distance=Math.min(...water.map(p=>Math.hypot(x-p.x,y-p.y)),Infinity);
  return {x,y,elevation,coastal:Math.max(0,1-distance/4)};
 });
 let previousTime=NaN,previousSeed=world.seed,previousMode:WeatherMode|undefined,hasPrecipitation=false;
 return {texture,bounds:new THREE.Vector4(minX,minY,width,height),
  get hasPrecipitation(){return hasPrecipitation;},
  update(time:number,mode:WeatherMode,seed=world.seed){
   if(mode===previousMode&&seed===previousSeed&&Math.abs(time-previousTime)<.005)return;
   previousTime=time;previousMode=mode;previousSeed=seed;
   hasPrecipitation=false;
   terrain.forEach((p,i)=>{
    const s=sampleAtmosphere(seed,p,time,mode,p);
    if(s.precipitationIntensity>.01)hasPrecipitation=true;
    data.set([Math.round((s.precipitation==='rain'?s.precipitationIntensity:0)*255),Math.round(s.cloudCoverage*255),
     Math.round(s.cloudDarkness*255),Math.round((s.precipitation==='snow'?s.precipitationIntensity:0)*255)],i*4);
   });
   texture.needsUpdate=true;
  },
  dispose(){texture.dispose();}
 };
}
