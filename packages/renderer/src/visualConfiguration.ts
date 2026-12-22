export const ART_CAMERA_PRESETS={
 gameplay:{tilt:24,rotation:18},
 studio:{tilt:34,rotation:22},
 overhead:{tilt:0,rotation:0},
} as const;

export const ART_LIGHTING_PRESETS={
 daylight:{direction:315,intensity:1.65,ambient:.78,light:'#fff9ed',sky:'#e3f1fb',ground:'#8c8170',shadows:true,shadowIntensity:.32,background:'#a9d3e1'},
 softDaylight:{direction:315,intensity:1.18,ambient:.94,light:'#fffdf7',sky:'#edf4f4',ground:'#a7a294',shadows:true,shadowIntensity:.18,background:'#c7d9d8'},
 warmAfternoon:{direction:255,intensity:1.55,ambient:.72,light:'#ffe2b8',sky:'#f5e6d0',ground:'#88725f',shadows:true,shadowIntensity:.3,background:'#d8b99c'},
 materialInspection:{direction:315,intensity:1.1,ambient:1.02,light:'#ffffff',sky:'#f4f5f1',ground:'#a4a39a',shadows:false,shadowIntensity:0,background:'#d9e3e3'},
 formStudy:{direction:238,intensity:1.8,ambient:.58,light:'#ffe9ca',sky:'#dceaf1',ground:'#716b5b',shadows:true,shadowIntensity:.48,background:'#b7d1d5'},
 // Legacy keys remain aliases so saved presets from the previous Art Studio
 // version continue to load without being rewritten.
 warmEvening:{direction:255,intensity:1.55,ambient:.72,light:'#ffe2b8',sky:'#f5e6d0',ground:'#88725f',shadows:true,shadowIntensity:.3,background:'#d8b99c'},
 overcast:{direction:315,intensity:1.08,ambient:.98,light:'#ffffff',sky:'#e9f0f0',ground:'#9c9b91',shadows:false,shadowIntensity:0,background:'#c5d1d1'},
} as const;

/** Board-plane directions in degrees from +X toward +Y; sun and wind are independent. */
export const WORLD_MOTION_DIRECTIONS={sun:315,wind:28} as const;
/** Shared opacity for 2D board markers such as number tokens and port labels. */
export const MAP_INDICATOR_OPACITY=.78;

export type ArtLightingPreset=keyof typeof ART_LIGHTING_PRESETS;

export const ROAD_ART={width:.36,surfaceLift:.02,railWidth:.02,junctionRadiusScale:.95} as const;
