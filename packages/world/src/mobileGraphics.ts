import type {GraphicsProfile} from './graphicsQuality';

/** Bound GPU allocations on touch devices, including landscape viewports. */
export function touchGraphicsProfile(profile:GraphicsProfile):GraphicsProfile{
 return {...profile,pixelRatioCap:Math.min(profile.pixelRatioCap,1.5),
  renderScale:Math.min(profile.renderScale,1),shadowResolution:Math.min(profile.shadowResolution,1024),
  shadowHz:Math.min(profile.shadowHz,6),water:profile.water==='ultra'?'medium':profile.water};
}
