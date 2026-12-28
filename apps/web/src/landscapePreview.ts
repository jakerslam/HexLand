import {TERRAIN_TRANSITION_PRESETS,type TerrainTransitionSettings} from '@hexlands/world';

// Reuse Terrain Studio's established natural profile in actual play. Never
// change the default, saved settings, or protected alpha presentation.
export function playableLandscapeTransitions(amount:number,devTools:boolean,search:string):TerrainTransitionSettings {
 const preview=devTools&&new URLSearchParams(search).get('landscapeBlendPreview')==='1';
 const profile=preview?TERRAIN_TRANSITION_PRESETS.natural:TERRAIN_TRANSITION_PRESETS.classic;
 return {...profile,enabled:amount>0,width:profile.width*amount/75};
}
