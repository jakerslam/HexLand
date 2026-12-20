import {DEFAULT_GEOGRAPHY,type WorldGraph} from '../../../packages/world/src/index';

export type RegionalPoint=[number,number,number];
/** Project the presentation chart onto the tangent sphere. Board IDs and coordinates remain unchanged. */
export function projectRegionalPoint(world:WorldGraph,x:number,y:number,z:number):RegionalPoint{
 const binding=world.sphericalRegion;
 if(!binding)return [x,y,z];
 const radius=binding.radiusMeters/(world.geographicalLayers?.config.metersPerBoardUnit??DEFAULT_GEOGRAPHY.metersPerBoardUnit);
 const length=Math.hypot(radius,x,y),scale=(radius+z)/length;
 return [x*scale,y*scale,radius*scale-radius];
}
export function regionalNormal(world:WorldGraph,x:number,y:number):RegionalPoint{
 if(!world.sphericalRegion)return [0,0,1];
 const radius=world.sphericalRegion.radiusMeters/(world.geographicalLayers?.config.metersPerBoardUnit??DEFAULT_GEOGRAPHY.metersPerBoardUnit);
 const length=Math.hypot(radius,x,y);return [x/length,y/length,radius/length];
}
export function projectPlacement<T extends {x:number;y:number;z:number}>(world:WorldGraph,p:T){
 if(!world.sphericalRegion)return p;
 const [x,y,z]=projectRegionalPoint(world,p.x,p.y,p.z);
 return {...p,x,y,z,normal:regionalNormal(world,p.x,p.y)};
}
