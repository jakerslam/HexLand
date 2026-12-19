import {Color,MathUtils} from 'three';

/** Shared forest-floor pigment beneath the mountain pines. */
export const FOOTHILL_TURF='#365d39';
export const foothillTurfColor=()=>new Color(FOOTHILL_TURF);

/** Grass covers the low apron, tapering away on high or steep exposed rock. */
export function foothillGrass(altitude:number,slope:number){
 return (1-MathUtils.smoothstep(altitude,.5,1.05))*(1-MathUtils.smoothstep(slope,.55,1.4));
}
