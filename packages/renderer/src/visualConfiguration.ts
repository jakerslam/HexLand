export const ART_CAMERA_PRESETS={
 gameplay:{tilt:24,rotation:18},
 studio:{tilt:34,rotation:22},
 overhead:{tilt:0,rotation:0},
} as const;

export const ART_LIGHTING_PRESETS={
 daylight:{direction:315,intensity:2.15,ambient:.72,shadows:true,background:'#5797b3'},
 warmEvening:{direction:255,intensity:2.35,ambient:.58,shadows:true,background:'#bd8b67'},
 overcast:{direction:315,intensity:1.05,ambient:1.08,shadows:false,background:'#84959c'},
} as const;

export const ROAD_ART={width:.16,surfaceLift:.02,railWidth:.012,junctionRadiusScale:.82} as const;
