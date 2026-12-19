import * as THREE from 'three';
import type {WorldGraph} from '@hexlands/world';
import {coastalDetailSites} from '../water/coastalDetails';
import {intersectsDock,type DockIndex} from '../aquatic/docks';
import {coastalTileShape,coastlineForWorld,COASTAL_BEACH_WIDTH} from '../terrain/transitions/coastline';
import type {NavigationRecovery,NavigationRoute,NavigationState,VesselConfig} from './types';
import {angleDifference,sailingPropulsion} from './sailingPhysics';
import {createVesselState,stepVessel} from './vesselMotion';
import {closestApproach} from './collisionAvoidance';
import type {VesselState} from './types';

type Point={x:number;y:number};
type Polygon={points:Point[];minX:number;maxX:number;minY:number;maxY:number};
export interface NavigableWater {land:Polygon[];beach:Polygon[];routeRadius:number;worldSeed:number;spatialIndex?:Map<string,Polygon[]>;docks?:DockIndex;rocks?:Map<string,{x:number;y:number;radius:number;top:number}[]>}
const waterCache=new WeakMap<WorldGraph,Map<number,NavigableWater>>();

const makePolygon=(points:Point[]):Polygon=>({points,minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minY:Math.min(...points.map(p=>p.y)),maxY:Math.max(...points.map(p=>p.y))});
function pointInPolygon(point:Point,polygon:Polygon){let inside=false;for(let i=0,j=polygon.points.length-1;i<polygon.points.length;j=i++){const a=polygon.points[i]!,b=polygon.points[j]!;if((a.y>point.y)!==(b.y>point.y)&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
function segmentDistance(point:Point,a:Point,b:Point){const dx=b.x-a.x,dy=b.y-a.y,t=THREE.MathUtils.clamp(((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(point.x-a.x-dx*t,point.y-a.y-dy*t);}
function polygonDistance(point:Point,polygon:Polygon){let nearest=Infinity;for(let index=0;index<polygon.points.length;index++)nearest=Math.min(nearest,segmentDistance(point,polygon.points[index]!,polygon.points[(index+1)%polygon.points.length]!));return nearest;}

/** Build once per world from the same rounded shoreline samples used by terrain and beach meshes. */
export function buildNavigableWater(world:WorldGraph,beachWidth=COASTAL_BEACH_WIDTH):NavigableWater{
 const cached=waterCache.get(world)?.get(beachWidth);if(cached)return cached;
 const land:Polygon[]=[];let routeRadius=0;
 for(const tile of Object.values(world.tiles)){
  const center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)};routeRadius=Math.max(routeRadius,Math.hypot(center.x,center.y));
  if(tile.terrainId==='lake')continue;
  const points=coastalTileShape(world,tile.id).extractPoints(2).shape.slice(0,-1).map(p=>({x:p.x+center.x,y:p.y+center.y}));land.push(makePolygon(points));
 }
 const beach:Polygon[]=[];
 for(const section of coastlineForWorld(world).sections)for(let index=0;index<section.length-1;index++){
  const a=section[index]!,b=section[index+1]!;
  beach.push(makePolygon([{x:a.x,y:a.y},{x:b.x,y:b.y},{x:b.x+b.normal.x*beachWidth,y:b.y+b.normal.y*beachWidth},{x:a.x+a.normal.x*beachWidth,y:a.y+a.normal.y*beachWidth}]));
 }
 const spatialIndex=new Map<string,Polygon[]>();
 for(const polygon of [...land,...beach])for(let x=Math.floor(polygon.minX-.5);x<=Math.floor(polygon.maxX+.5);x++)for(let y=Math.floor(polygon.minY-.5);y<=Math.floor(polygon.maxY+.5);y++){const key=`${x},${y}`,cell=spatialIndex.get(key)??[];cell.push(polygon);spatialIndex.set(key,cell);}
 // The shoreline renderer and navigation use the same generated stone sites.
 const rocks=new Map<string,{x:number;y:number;radius:number;top:number}[]>();
 for(const site of coastalDetailSites(world)){
  const rock={x:site.x,y:site.y,radius:.095*site.scale,top:site.z+.13*site.scale};
  for(let x=Math.floor(rock.x-rock.radius-.5);x<=Math.floor(rock.x+rock.radius+.5);x++)for(let y=Math.floor(rock.y-rock.radius-.5);y<=Math.floor(rock.y+rock.radius+.5);y++){
   const key=x+','+y,list=rocks.get(key)??[];list.push(rock);rocks.set(key,list);
  }
 }
 const result={land,beach,rocks,routeRadius:routeRadius+2.75,worldSeed:world.seed,spatialIndex},widths=waterCache.get(world)??new Map<number,NavigableWater>();widths.set(beachWidth,result);waterCache.set(world,widths);return result;
}

export function isNavigablePoint(water:NavigableWater,point:Point,clearance=0,depth?:number){
 if(intersectsDock(water.docks,point,clearance,depth))return false;
 const rocks=water.rocks?.get(Math.floor(point.x)+','+Math.floor(point.y));
 if(rocks&&rocks.some(rock=>(depth===undefined||-depth<=rock.top+.025)&&Math.hypot(point.x-rock.x,point.y-rock.y)<rock.radius+clearance))return false;
 const polygons=water.spatialIndex&&clearance<=.5?(water.spatialIndex.get(`${Math.floor(point.x)},${Math.floor(point.y)}`)??[]):[...water.land,...water.beach];
 for(const polygon of polygons){if(point.x<polygon.minX-clearance||point.x>polygon.maxX+clearance||point.y<polygon.minY-clearance||point.y>polygon.maxY+clearance)continue;if(pointInPolygon(point,polygon)||clearance>0&&polygonDistance(point,polygon)<clearance)return false;}
 return true;
}

export function coastlineClearance(water:NavigableWater,point:Point){let distance=Infinity;for(const polygon of [...water.land,...water.beach])distance=Math.min(distance,pointInPolygon(point,polygon)?0:polygonDistance(point,polygon));return distance;}

export function hullSamples(position:Point,heading:number,config:Pick<VesselConfig,'hullLength'|'hullWidth'>){
 const forward={x:Math.cos(heading),y:Math.sin(heading)},side={x:-forward.y,y:forward.x},samples:Point[]=[];
 for(const along of [-.5,-.25,0,.25,.5])for(const across of [-.5,0,.5])samples.push({x:position.x+forward.x*config.hullLength*along+side.x*config.hullWidth*across,y:position.y+forward.y*config.hullLength*along+side.y*config.hullWidth*across});
 return samples;
}

/** Check a conservative oriented hull throughout the swept pose, not just its center. */
export function sweptHullIsNavigable(water:NavigableWater,from:Point,fromHeading:number,to:Point,toHeading:number,config:Pick<VesselConfig,'hullLength'|'hullWidth'|'safetyMargin'>){
 const distance=Math.hypot(to.x-from.x,to.y-from.y),rotation=Math.abs(angleDifference(fromHeading,toHeading)),steps=Math.max(1,Math.ceil(distance/.075),Math.ceil(rotation/.065));
 for(let step=0;step<=steps;step++){const t=step/steps,heading=fromHeading+angleDifference(fromHeading,toHeading)*t,pose={x:THREE.MathUtils.lerp(from.x,to.x,t),y:THREE.MathUtils.lerp(from.y,to.y,t)};for(const sample of hullSamples(pose,heading,config))if(!isNavigablePoint(water,sample,config.safetyMargin))return false;}
 return true;
}

export function createIslandCircuit(water:NavigableWater,direction:1|-1,phase=0,count=20):NavigationRoute{
 const seedPhase=((water.worldSeed>>>0)%1009)/1009*Math.PI*2;
 const waypoints=Array.from({length:count},(_,index)=>{
  const angle=seedPhase+phase+direction*Math.PI*2*index/count,dx=Math.cos(angle),dy=Math.sin(angle);let coastRadius=0;
  // Intersect the ray with the actual beach and terrain outline. The offshore
  // lane follows the island instead of placing ships beyond the screen edges.
  for(const polygon of [...water.land,...water.beach])for(let i=0;i<polygon.points.length;i++){
   const a=polygon.points[i]!,b=polygon.points[(i+1)%polygon.points.length]!,ex=b.x-a.x,ey=b.y-a.y,den=dx*ey-dy*ex;if(Math.abs(den)<1e-8)continue;
   const distance=(a.x*ey-a.y*ex)/den,along=(a.x*dy-a.y*dx)/den;if(distance>=0&&along>=0&&along<=1)coastRadius=Math.max(coastRadius,distance);
  }
  const radius=coastRadius?coastRadius+1.9:water.routeRadius;return{x:dx*radius,y:dy*radius};
 });
 return{direction,radius:Math.max(...waypoints.map(point=>Math.hypot(point.x,point.y))),waypoints};
}

export function closestRouteIndex(route:NavigationRoute,point:Point){let best=0,distance=Infinity;route.waypoints.forEach((waypoint,index)=>{const next=route.waypoints[(index+1)%route.waypoints.length]!,dx=next.x-waypoint.x,dy=next.y-waypoint.y,t=THREE.MathUtils.clamp(((point.x-waypoint.x)*dx+(point.y-waypoint.y)*dy)/(dx*dx+dy*dy||1),0,1),candidate=Math.hypot(point.x-waypoint.x-dx*t,point.y-waypoint.y-dy*t);if(candidate<distance){distance=candidate;best=index;}});return best;}

export function routeLookahead(route:NavigationRoute,position:Point,index:number,lookahead:number){
 // Project onto the route so a missed arrival circle cannot make a ship turn
 // back toward a waypoint it has already passed.
 let segment=(index+route.waypoints.length-1)%route.waypoints.length,projection=position,nearest=Infinity;
 for(let candidate=0;candidate<route.waypoints.length;candidate++){const a=route.waypoints[candidate]!,b=route.waypoints[(candidate+1)%route.waypoints.length]!,dx=b.x-a.x,dy=b.y-a.y,t=THREE.MathUtils.clamp(((position.x-a.x)*dx+(position.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1),point={x:a.x+dx*t,y:a.y+dy*t},distance=Math.hypot(position.x-point.x,position.y-point.y);if(distance<nearest-1e-8){nearest=distance;segment=candidate;projection=point;}}
 const nextIndex=(segment+1)%route.waypoints.length;
 let remaining=Math.max(.25,lookahead),cursorIndex=nextIndex,from=projection;
 for(let attempts=0;attempts<route.waypoints.length+1;attempts++){const target=route.waypoints[cursorIndex]!,length=Math.hypot(target.x-from.x,target.y-from.y);if(length>=remaining){const t=remaining/Math.max(length,1e-6);return{point:{x:from.x+(target.x-from.x)*t,y:from.y+(target.y-from.y)*t},waypointIndex:nextIndex};}remaining-=length;from=target;cursorIndex=(cursorIndex+1)%route.waypoints.length;}
 return{point:route.waypoints[nextIndex]!,waypointIndex:nextIndex};
}

export function desiredRouteHeading(route:NavigationRoute,position:Point,heading:number,routeIndex:number,lookahead:number){const target=routeLookahead(route,position,routeIndex,lookahead);return{heading:Math.atan2(target.point.y-position.y,target.point.x-position.x),waypointIndex:target.waypointIndex};}

export function routeDistance(route:NavigationRoute,position:Point,index:number){return Math.hypot(route.waypoints[index]!.x-position.x,route.waypoints[index]!.y-position.y);}

export function chooseWindFeasibleHeading(candidates:readonly number[],preferred:number,windTravelDirection:number,windNoGoAngle:number){
 const source=windTravelDirection+Math.PI,feasible=candidates.filter(heading=>Math.abs(angleDifference(source,heading))>=windNoGoAngle+.08);return(feasible.length?feasible:candidates).slice().sort((a,b)=>Math.abs(angleDifference(a,preferred))-Math.abs(angleDifference(b,preferred)))[0]??preferred;
}

export interface NavigationObstacle {x:number;y:number;vx?:number;vy?:number;radius:number;id:string;motion?:VesselState}
export interface HeadingChoice {heading:number;safe:boolean;state:NavigationState;minimumClearance:number}

/** Predict a slow, inertial turn and swept hull for several seconds before accepting a steering command. */
function predictHeading(water:NavigableWater,motion:VesselState,heading:number,windDirection:number,obstacles:readonly NavigationObstacle[],config:VesselConfig,horizon=2+Math.PI/(2*config.maxTurnRate)+Math.hypot(motion.velocityX,motion.velocityY)/Math.max(.01,config.forwardDrag)*.5){
 const forecast={...motion},step=.1,others=obstacles.map(obstacle=>({...obstacle,forecast:obstacle.motion?{...obstacle.motion}:null}));let minimumClearance=Infinity;
 for(let elapsed=0;elapsed<horizon;elapsed+=step){const from={x:forecast.x,y:forecast.y},fromHeading=forecast.heading;stepVessel(forecast,heading,windDirection,.72,.05,config);stepVessel(forecast,heading,windDirection,.72,.05,config);const forecastConfig={...config,safetyMargin:config.safetyMargin+.18*Math.min(1,elapsed/2)};if(!sweptHullIsNavigable(water,from,fromHeading,forecast,forecast.heading,forecastConfig))return{safe:false,minimumClearance:0,reason:'coast' as const,time:elapsed};
  for(const obstacle of others){if(obstacle.forecast){const target=obstacle.forecast.desiredHeading;stepVessel(obstacle.forecast,target,windDirection,.72,.05,config);stepVessel(obstacle.forecast,target,windDirection,.72,.05,config);}const ox=obstacle.forecast?.x??obstacle.x+(obstacle.vx??0)*(elapsed+step),oy=obstacle.forecast?.y??obstacle.y+(obstacle.vy??0)*(elapsed+step),clearance=Math.hypot(forecast.x-ox,forecast.y-oy)-obstacle.radius-config.hullLength*.5-config.safetyMargin;minimumClearance=Math.min(minimumClearance,clearance);if(clearance<0)return{safe:false,minimumClearance:clearance,reason:'vessel' as const,time:elapsed};}
 }
 return{safe:true,minimumClearance};
}

/** One prioritized steering decision, with stable passing preference and a route-following score. */
export function chooseNavigationHeading(water:NavigableWater,motion:VesselState,preferred:number,windDirection:number,obstacles:readonly NavigationObstacle[],config:VesselConfig,passingSide:1|-1,heldHeading?:number):HeadingChoice{
 if(heldHeading!==undefined){const held=predictHeading(water,motion,heldHeading,windDirection,obstacles,config);if(held.safe)return{heading:heldHeading,safe:true,state:'AvoidingCollision',minimumClearance:held.minimumClearance};}
 const offsets=[0,passingSide*.2,-passingSide*.2,passingSide*.42,-passingSide*.42,passingSide*.72,-passingSide*.72,passingSide*1.12,-passingSide*1.12,passingSide*1.62,-passingSide*1.62,Math.PI];
 // Include close-hauled headings on both sides of the no-go zone. These
 // let the rudder start a tack without demanding a turn through the wind.
 const source=windDirection+Math.PI,closeHauled=config.upwindNoGoAngle+.28,headings=[...offsets.map(offset=>preferred+offset),source+passingSide*closeHauled,source-passingSide*closeHauled];
 const candidates=headings.map((heading,index)=>{const wind=sailingPropulsion(heading,windDirection,.72,config);return{heading,index,wind,score:Math.abs(angleDifference(preferred,heading))+Math.abs(angleDifference(motion.heading,heading))*.7+(index%2===1?.025:0)};}).sort((a,b)=>(a.wind<.18?1:0)-(b.wind<.18?1:0)||a.score-b.score);
 const direct=predictHeading(water,motion,preferred,windDirection,obstacles,config);
 for(const candidate of candidates){const forecast=candidate.index===0?direct:predictHeading(water,motion,candidate.heading,windDirection,obstacles,config);if(forecast.safe)return{heading:candidate.heading,safe:true,state:direct.safe?'Cruising':direct.reason==='coast'?'ApproachingCoast':'AvoidingCollision',minimumClearance:forecast.minimumClearance};}
 // All candidates approach an obstacle. Select the heading with the largest
 // conservative clearance; the caller keeps propulsion low while escaping.
 const recovery=candidates.map(({heading,index})=>({heading,index,...predictHeading(water,motion,heading,windDirection,obstacles,config)})).sort((a,b)=>(b.time??Infinity)-(a.time??Infinity)||b.minimumClearance-a.minimumClearance||a.index-b.index)[0]!;
 return{heading:recovery.heading,safe:false,state:'Recovering',minimumClearance:recovery.minimumClearance};
}

export interface NavigationMetrics {rejectedCoastMoves:number;rejectedVesselMoves:number;emergencyCorrections:number;maximumTurnRate:number;speedSum:number;samples:number}
export const NAVIGATION_FIXED_STEP=1/30;
/** Retain substep time across frames; cap catch-up after a suspended tab. */
export function advanceNavigationTime(accumulator:number,elapsed:number,step:(dt:number,remaining:number)=>void){
 let remaining=Math.min(.5,accumulator+Math.max(0,elapsed));while(remaining+1e-10>=NAVIGATION_FIXED_STEP){remaining-=NAVIGATION_FIXED_STEP;step(NAVIGATION_FIXED_STEP,Math.max(0,remaining));}return Math.max(0,remaining);
}
export interface NavigationPilot {
 motion:VesselState;route:NavigationRoute;routeIndex:number;state:NavigationState;targetHeading:number;avoidUntil:number;nextPlanAt:number;plannedSafe:boolean;recovery:NavigationRecovery;recoveryHeading:number;lastSafeX:number;lastSafeY:number;metrics:NavigationMetrics;baseRouteRadius:number;targetRouteRadius:number;nextDestinationAt:number;variationState:number;
}

/** Pick a hull-safe route point, including clearance from stationary ships. */
export function createNavigationPilot(water:NavigableWater,route:NavigationRoute,preferredIndex:number,initialSpeed:number,obstacles:readonly NavigationObstacle[],config:VesselConfig):NavigationPilot|null{
 for(let offset=0;offset<route.waypoints.length;offset++){
  const index=(preferredIndex+offset)%route.waypoints.length,start=route.waypoints[index]!,next=route.waypoints[(index+1)%route.waypoints.length]!,heading=Math.atan2(next.y-start.y,next.x-start.x);
  if(!sweptHullIsNavigable(water,start,heading,start,heading,config)||obstacles.some(obstacle=>Math.hypot(start.x-obstacle.x,start.y-obstacle.y)<obstacle.radius+config.hullLength*.5+config.safetyMargin))continue;
  return{motion:createVesselState(start.x,start.y,heading,initialSpeed),route,routeIndex:index,state:'Cruising',targetHeading:heading,avoidUntil:0,nextPlanAt:0,plannedSafe:true,recovery:{startedAt:0,startX:start.x,startY:start.y,lastProgressAt:0,lastProgressDistance:0,lastX:start.x,lastY:start.y,recoveryUntil:0,stuckEvents:0,successfulRecoveries:0,failedRecoveries:0},recoveryHeading:heading,lastSafeX:start.x,lastSafeY:start.y,baseRouteRadius:route.radius,targetRouteRadius:route.radius,nextDestinationAt:65,variationState:((water.worldSeed^Math.imul(index+1,0x9e3779b1)^route.direction)>>>0)||1,metrics:{rejectedCoastMoves:0,rejectedVesselMoves:0,emergencyCorrections:0,maximumTurnRate:0,speedSum:0,samples:0}};
 }
 return null;
}

/** Plan from a shared snapshot, then integrate every vessel with the same bounded time step. */
export function stepNavigationFleet(water:NavigableWater,pilots:NavigationPilot[],ports:readonly NavigationObstacle[],windDirection:number,seconds:number,dt:number,config:VesselConfig,windStrength=.72){
 const decisions=pilots.map(pilot=>{
  if(!pilot.metrics.samples)pilot.nextDestinationAt=seconds+65+(pilot.variationState%35);
  if(seconds>=pilot.nextDestinationAt){pilot.variationState^=pilot.variationState<<13;pilot.variationState^=pilot.variationState>>>17;pilot.variationState^=pilot.variationState<<5;const variation=(pilot.variationState>>>0)/0x1_0000_0000;pilot.targetRouteRadius=pilot.baseRouteRadius+(variation<.4?0:.35+variation*.9);pilot.nextDestinationAt=seconds+65+variation*35;}
  const radiusDelta=THREE.MathUtils.clamp(pilot.targetRouteRadius-pilot.route.radius,-.012*dt,.012*dt);if(Math.abs(radiusDelta)>1e-8){const scale=(pilot.route.radius+radiusDelta)/pilot.route.radius;for(const point of pilot.route.waypoints){point.x*=scale;point.y*=scale;}pilot.route.radius+=radiusDelta;}
  const motion=pilot.motion,recovery=pilot.recovery,target=desiredRouteHeading(pilot.route,motion,motion.heading,pilot.routeIndex,Math.max(1.4,Math.hypot(motion.velocityX,motion.velocityY)*7+config.maxSpeed/config.maxTurnRate*.35));pilot.routeIndex=target.waypointIndex;
  const moving=pilots.filter(other=>other!==pilot).map(other=>({x:other.motion.x,y:other.motion.y,vx:other.motion.velocityX,vy:other.motion.velocityY,motion:other.motion,radius:config.collisionClearance*.5,id:'vessel'}));
  moving.sort((a,b)=>{const own={x:motion.x,y:motion.y,vx:motion.velocityX,vy:motion.velocityY};return closestApproach(own,{x:a.x,y:a.y,vx:a.vx,vy:a.vy},12).time-closestApproach(own,{x:b.x,y:b.y,vx:b.vx,vy:b.vy},12).time;});
  const obstacles=[...ports,...moving];
  if(!pilot.metrics.samples){recovery.lastProgressAt=seconds;recovery.lastProgressDistance=routeDistance(pilot.route,motion,pilot.routeIndex);}
  if(seconds-recovery.lastProgressAt>=5){
   const progress=routeDistance(pilot.route,motion,pilot.routeIndex),traveled=Math.hypot(motion.x-recovery.lastX,motion.y-recovery.lastY),gain=recovery.lastProgressDistance-progress;
   if(recovery.startedAt&&seconds>=recovery.recoveryUntil){const escaped=Math.hypot(motion.x-recovery.startX,motion.y-recovery.startY);if(escaped>=.35){recovery.successfulRecoveries++;recovery.startedAt=0;pilot.state='Cruising';pilot.routeIndex=(closestRouteIndex(pilot.route,motion)+1)%pilot.route.waypoints.length;}else{recovery.failedRecoveries++;recovery.startedAt=seconds;recovery.startX=motion.x;recovery.startY=motion.y;recovery.recoveryUntil=seconds+12;pilot.recoveryHeading+=Math.PI*.65;pilot.nextPlanAt=0;}}
   else if(traveled<.14&&gain<.1&&Math.hypot(motion.velocityX,motion.velocityY)<.045&&!recovery.startedAt){recovery.stuckEvents++;recovery.startedAt=seconds;recovery.startX=motion.x;recovery.startY=motion.y;recovery.recoveryUntil=seconds+12;pilot.recoveryHeading=Math.atan2(motion.y,motion.x)+((recovery.stuckEvents+pilot.route.direction)%2?1:-1)*.72;pilot.state='Recovering';pilot.avoidUntil=0;pilot.nextPlanAt=0;}
   recovery.lastProgressAt=seconds;recovery.lastProgressDistance=progress;recovery.lastX=motion.x;recovery.lastY=motion.y;
  }
  if(seconds>=pilot.nextPlanAt){
   const preferred=seconds<recovery.recoveryUntil?pilot.recoveryHeading:target.heading,held=seconds>=recovery.recoveryUntil&&seconds<pilot.avoidUntil?pilot.targetHeading:undefined,choice=chooseNavigationHeading(water,motion,preferred,windDirection,obstacles,config,-1,held);
   pilot.targetHeading=choice.heading;pilot.plannedSafe=choice.safe;pilot.state=seconds<recovery.recoveryUntil||!choice.safe?'Recovering':choice.state;
   if(choice.state==='AvoidingCollision'&&seconds>=pilot.avoidUntil||choice.state==='ApproachingCoast')pilot.avoidUntil=seconds+2.2;
   pilot.nextPlanAt=seconds+.4;
  }
  return{pilot,obstacles};
 });
 for(const {pilot,obstacles} of decisions){
  const previous={...pilot.motion},motion=pilot.motion;motion.propulsion=seconds<pilot.recovery.recoveryUntil?.32:pilot.plannedSafe?.62:.12;stepVessel(motion,pilot.targetHeading,windDirection,windStrength,dt,config);
  const coastSafe=sweptHullIsNavigable(water,previous,previous.heading,motion,motion.heading,config),vesselSafe=obstacles.every(obstacle=>Math.hypot(motion.x-(obstacle.x+(obstacle.vx??0)*dt),motion.y-(obstacle.y+(obstacle.vy??0)*dt))>=obstacle.radius+config.hullLength*.5+config.safetyMargin);
  if(coastSafe&&vesselSafe){pilot.lastSafeX=motion.x;pilot.lastSafeY=motion.y;}
  else{
   // Brake translation while allowing a safe, inertial turn in place. Rolling
   // back the whole pose here would lock the rudder forever against a coast.
   const turn={...previous,velocityX:0,velocityY:0,propulsion:.12},escape=Math.atan2(previous.y,previous.x);stepVessel(turn,escape,windDirection,windStrength,dt,config);
   Object.assign(motion,previous);if(sweptHullIsNavigable(water,previous,previous.heading,previous,turn.heading,config)){motion.heading=turn.heading;motion.angularVelocity=turn.angularVelocity;}
   motion.velocityX*=.55;motion.velocityY*=.55;motion.propulsion=.08;pilot.state='Recovering';if(seconds>=pilot.recovery.recoveryUntil)pilot.recovery.recoveryUntil=seconds+2;pilot.recoveryHeading=escape;pilot.avoidUntil=0;pilot.nextPlanAt=0;if(!coastSafe)pilot.metrics.rejectedCoastMoves++;if(!vesselSafe)pilot.metrics.rejectedVesselMoves++;
  }
  pilot.metrics.maximumTurnRate=Math.max(pilot.metrics.maximumTurnRate,Math.abs(motion.angularVelocity));pilot.metrics.speedSum+=Math.hypot(motion.velocityX,motion.velocityY);pilot.metrics.samples++;
 }
}
