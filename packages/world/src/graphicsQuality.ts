export type GraphicsPreset='low'|'medium'|'high'|'ultra'|'custom';
export interface GraphicsProfile {water:'low'|'medium'|'high'|'ultra';pixelRatioCap:number;renderScale:number;shadowResolution:number;shadowHz:number;actorUpdateHz:number}
export const GRAPHICS_PROFILES:Record<Exclude<GraphicsPreset,'custom'>,GraphicsProfile>={
 low:{water:'low',pixelRatioCap:1.25,renderScale:.85,shadowResolution:1024,shadowHz:3,actorUpdateHz:12},
 medium:{water:'medium',pixelRatioCap:1.75,renderScale:1,shadowResolution:1024,shadowHz:6,actorUpdateHz:20},
 high:{water:'high',pixelRatioCap:2.5,renderScale:1.25,shadowResolution:2048,shadowHz:10,actorUpdateHz:60},
 ultra:{water:'ultra',pixelRatioCap:3,renderScale:1.5,shadowResolution:3072,shadowHz:15,actorUpdateHz:60},
};
export function graphicsProfile(preset:GraphicsPreset,water:GraphicsProfile['water']='high'):GraphicsProfile{
 return preset==='custom'?{...GRAPHICS_PROFILES.high,water}: {...GRAPHICS_PROFILES[preset]};
}
export function graphicsPixelRatio(deviceRatio:number,profile:GraphicsProfile){return Math.max(.5,Math.min(profile.pixelRatioCap,deviceRatio*profile.renderScale));}

/** Bounded resolution feedback. Long pauses are excluded from frame estimates. */
export class AdaptiveResolution {
 scale=1;
 private elapsed=0;
 private frames=0;
 private healthyWindows=0;
 reset(){this.scale=1;this.elapsed=0;this.frames=0;this.healthyWindows=0;}
 update(frameSeconds:number){
  if(!Number.isFinite(frameSeconds)||frameSeconds<=0||frameSeconds>.25){this.elapsed=0;this.frames=0;this.healthyWindows=0;return this.scale;}
  this.elapsed+=frameSeconds;this.frames++;
  if(this.elapsed<2)return this.scale;
  const average=this.elapsed/this.frames;this.elapsed=0;this.frames=0;
  if(average>1/42){this.scale=Math.max(.65,Math.round((this.scale-.1)*100)/100);this.healthyWindows=0;}
  else if(average<1/55){if(++this.healthyWindows>=3){this.scale=Math.min(1,Math.round((this.scale+.05)*100)/100);this.healthyWindows=0;}}
  else this.healthyWindows=0;
  return this.scale;
 }
}
