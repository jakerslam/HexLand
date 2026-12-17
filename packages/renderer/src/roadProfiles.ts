/** Presentation only. Classic always uses the cobblestone profile. */
export const ROAD_PROFILES = {
 footpath:{name:'Footpath',base:'#ad9266',detail:'#92784f',stone:false},
 dirt:{name:'Dirt road',base:'#b68a56',detail:'#90673f',stone:false},
 gravel:{name:'Gravel road',base:'#938879',detail:'#b2a696',stone:true},
 cobblestone:{name:'Cobblestone road',base:'#655448',detail:'#8c6240',stone:true},
 paved:{name:'Paved road',base:'#777e86',detail:'#aeb4ba',stone:true},
} as const;
export type RoadProfileId=keyof typeof ROAD_PROFILES;
