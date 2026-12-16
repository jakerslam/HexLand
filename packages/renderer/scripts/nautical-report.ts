import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {generateWorld} from '../../world/src/index';
import {buildNavigableWater,createIslandCircuit,createNavigationPilot,stepNavigationFleet,sweptHullIsNavigable,type NavigableWater,type NavigationPilot,type NavigationObstacle} from '../src/nautical/navigation';
import {CLASSIC_SAILBOAT as config} from '../src/nautical/vesselConfig';
import {angleDifference} from '../src/nautical/sailingPhysics';

const generation={terrainCounts:{forest:4,clay:3,mountain:3,farmland:4,pasture:4,desert:1},productivityWeights:{5:1}};
const output=resolve('docs/nautical');mkdirSync(output,{recursive:true});
const dt=1/30;
const totals={scenarios:0,secondsPerScenario:120,coastlineCollisions:0,vesselCollisions:0,stuckEvents:0,successfulRecoveries:0,failedRecoveries:0,emergencyCorrections:0,rejectedCoastMoves:0,rejectedVesselMoves:0,maximumTurnRate:0,averageCruisingSpeed:0};let speedSum=0,samples=0;
const followUps:{seed:number;pendingAt120:number;resolved:number;failed:number;pendingAt150:number}[]=[];
for(let seed=1;seed<=100;seed++){
 const water=buildNavigableWater(generateWorld(seed,2,generation)),pilots=[createNavigationPilot(water,createIslandCircuit(water,1),0,.1,[],config)!,createNavigationPilot(water,createIslandCircuit(water,-1,Math.PI),0,.1,[],config)!];
 for(let tick=0;tick<120/dt;tick++){
  stepNavigationFleet(water,pilots,[],seed*.37,tick*dt,dt,config);
  for(const p of pilots)if(!sweptHullIsNavigable(water,p.motion,p.motion.heading,p.motion,p.motion.heading,config))totals.coastlineCollisions++;
  if(Math.hypot(pilots[0]!.motion.x-pilots[1]!.motion.x,pilots[0]!.motion.y-pilots[1]!.motion.y)<config.hullLength)totals.vesselCollisions++;
 }
 totals.scenarios++;
 for(const p of pilots){totals.stuckEvents+=p.recovery.stuckEvents;totals.successfulRecoveries+=p.recovery.successfulRecoveries;totals.failedRecoveries+=p.recovery.failedRecoveries;totals.emergencyCorrections+=p.metrics.emergencyCorrections;totals.rejectedCoastMoves+=p.metrics.rejectedCoastMoves;totals.rejectedVesselMoves+=p.metrics.rejectedVesselMoves;totals.maximumTurnRate=Math.max(totals.maximumTurnRate,p.metrics.maximumTurnRate);speedSum+=p.metrics.speedSum;samples+=p.metrics.samples;}
 const pendingAt120=pilots.filter(p=>p.recovery.startedAt!==0).length;
 if(pendingAt120){const successes=pilots.reduce((n,p)=>n+p.recovery.successfulRecoveries,0),failures=pilots.reduce((n,p)=>n+p.recovery.failedRecoveries,0);for(let tick=120/dt;tick<150/dt;tick++)stepNavigationFleet(water,pilots,[],seed*.37,tick*dt,dt,config);followUps.push({seed,pendingAt120,resolved:pilots.reduce((n,p)=>n+p.recovery.successfulRecoveries,0)-successes,failed:pilots.reduce((n,p)=>n+p.recovery.failedRecoveries,0)-failures,pendingAt150:pilots.filter(p=>p.recovery.startedAt!==0).length});}
}
// A rejected move never enters the obstacle. Count actual accepted overlaps separately.
totals.averageCruisingSpeed=speedSum/samples;
writeFileSync(resolve(output,'seeded-results.json'),JSON.stringify({...totals,recoveryFollowUps:followUps},null,2)+'\n');

type Frame={x:number;y:number;heading:number};
function recording(name:string,water:NavigableWater,pilots:NavigationPilot[],duration:number,ports:NavigationObstacle[]=[],stallUntil=0){
 const frames:Frame[][]=pilots.map(()=>[]);
 for(let tick=0;tick<=duration/dt;tick++){
  if(tick%15===0)pilots.forEach((pilot,index)=>frames[index]!.push({x:pilot.motion.x,y:pilot.motion.y,heading:pilot.motion.heading}));
  stepNavigationFleet(water,pilots,ports,.37,tick*dt,dt,tick*dt<stallUntil?{...config,acceleration:0}:config);
 }
 const radius=Math.max(5,...frames.flat().map(p=>Math.max(Math.abs(p.x),Math.abs(p.y))))+1.1,scale=560/(radius*2),px=(x:number)=>300+x*scale,py=(y:number)=>300-y*scale,point=(p:{x:number;y:number})=>`${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`;
 const terrain=water.land.map(p=>`<polygon points="${p.points.map(point).join(' ')}" fill="#74905d" stroke="#59754d" stroke-width="1"/>`).join(''),beach=water.beach.map(p=>`<polygon points="${p.points.map(point).join(' ')}" fill="#dfc582"/>`).join('');
 const markers=ports.map(p=>`<circle cx="${px(p.x)}" cy="${py(p.y)}" r="${p.radius*scale}" fill="#826249" stroke="#493828"/>`).join('');
 const ships=frames.map((track,index)=>{
  let angle=track[0]!.heading;const angles=track.map((p,i)=>{if(i)angle+=angleDifference(angle,p.heading);return -angle*180/Math.PI;});
  const positions=track.map(p=>`${px(p.x).toFixed(2)} ${py(p.y).toFixed(2)}`).join(';'),rotations=angles.map(a=>a.toFixed(2)).join(';'),times=track.map((_,i)=>(i/(track.length-1)).toFixed(6)).join(';'),color=index?'#e49851':'#f6db8c';
  return `<polyline points="${track.map(point).join(' ')}" fill="none" stroke="${color}" stroke-opacity=".42" stroke-width="1.4"/><g><animateTransform attributeName="transform" type="translate" values="${positions}" keyTimes="${times}" dur="${duration}s" repeatCount="indefinite"/><g><animateTransform attributeName="transform" type="rotate" values="${rotations}" keyTimes="${times}" dur="${duration}s" repeatCount="indefinite"/><g transform="scale(${scale})"><path d="M .44 0 L .2 -.18 L -.44 -.14 L -.44 .14 L .2 .18 Z" fill="#71482e" stroke="#382b23" stroke-width=".035"/><path d="M -.1 -.24 L .19 0 L -.1 .24 Z" fill="${color}" stroke="#735533" stroke-width=".025"/></g></g></g>`;
 }).join('');
 const title=name.replaceAll('-',' ');
 writeFileSync(resolve(output,`${name}.svg`),`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="640" viewBox="0 0 600 640"><title>${title} — recorded navigation playback</title><rect width="600" height="640" fill="#477f9b"/><g>${terrain}${beach}${markers}${ships}</g><text x="20" y="625" fill="white" font-family="sans-serif" font-size="17">${title} · ${duration}s simulation</text></svg>`);
}
const world=generateWorld(42851,2,generation),water=buildNavigableWater(world);
recording('cruising',water,[createNavigationPilot(water,createIslandCircuit(water,1),0,.1,[],config)!,createNavigationPilot(water,createIslandCircuit(water,-1,Math.PI),0,.1,[],config)!],60);
const coastRoute={direction:1 as const,radius:4,waypoints:[{x:-4,y:0},{x:4,y:0},{x:4,y:4},{x:-4,y:4}]};
recording('coastline-avoidance',water,[createNavigationPilot(water,coastRoute,0,.12,[],config)!],70);
const open: NavigableWater={land:[],beach:[],routeRadius:10,worldSeed:42,spatialIndex:new Map()};
const straight=(x:number,direction:1|-1)=>({direction,radius:5,waypoints:[{x,y:0},{x:-x,y:0},{x:-x,y:5},{x,y:5}]});
recording('vessel-avoidance',open,[createNavigationPilot(open,straight(-4,1),0,.17,[],config)!,createNavigationPilot(open,straight(4,-1),0,.17,[],config)!],65);
recording('stall-recovery',open,[createNavigationPilot(open,straight(-4,1),0,0,[],config)!],45,[],6);
console.log(JSON.stringify(totals,null,2));
