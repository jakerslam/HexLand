import {MathUtils} from 'three';

/** Grass covers the low apron, tapering away on high or steep exposed rock. */
export function foothillGrass(altitude:number,slope:number){
 return (1-MathUtils.smoothstep(altitude,.5,1.05))*(1-MathUtils.smoothstep(slope,.55,1.4));
}
