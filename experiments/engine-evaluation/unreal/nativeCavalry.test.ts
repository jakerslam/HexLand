import test from 'node:test';
import assert from 'node:assert/strict';
import {cavalryPlacement,cavalryRoadPath,NATIVE_CAVALRY_REFERENCE_CM} from './nativeCavalry';
import {createCitiesScenario,commandRejectionReason,dispatch} from '../../../packages/engine/src/index';
import {knightDestinations} from '../../../packages/engine/src/citiesMilitary';

test('mounted rider and horse share the authored rig origin and scale',()=>{
 const frame=cavalryPlacement(2,3,.1,true);
 assert.deepEqual(frame.horse,{x:2,y:3,z:.1});
 assert.deepEqual(frame.rider,frame.horse);
 assert.equal(frame.scaleReference,NATIVE_CAVALRY_REFERENCE_CM);
});

test('native cavalry follows the validated owned-road route',()=>{
 let state=createCitiesScenario('Knight movement',123);
 const knight=Object.values(state.citiesKnights!.knights)[0]!;
 // Extend the existing road past the adjacent friendly building.
 for(let i=0;i<4&&!knightDestinations(state,knight).length;i++){
  const connected=new Set([knight.nodeId]);
  for(let pass=0;pass<8;pass++)for(const r of Object.values(state.roads)){
   if(r.ownerId!==knight.ownerId)continue;
   const e=state.world.connections[r.connectionId]!;
   if(connected.has(e.fromNodeId)||connected.has(e.toNodeId)){connected.add(e.fromNodeId);connected.add(e.toNodeId);}
  }
  const command=Object.values(state.world.connections).filter(e=>connected.has(e.fromNodeId)||connected.has(e.toNodeId))
   .map(e=>({type:'buildRoad' as const,playerId:knight.ownerId,connectionId:e.id}))
   .find(c=>!commandRejectionReason(state,c));
  assert.ok(command);
  const result=dispatch(state,command);assert.ok(result.ok);state=result.state;
 }
 const target=knightDestinations(state,knight)[0]!;
 assert.ok(target);
 assert.equal(commandRejectionReason(state,{type:'moveKnight',playerId:knight.ownerId,knightId:knight.id,nodeId:target}),undefined);
 const path=cavalryRoadPath(state,knight.ownerId,knight.nodeId,target);
 assert.equal(path[0],knight.nodeId);
 assert.equal(path.at(-1),target);
 for(let i=1;i<path.length;i++)assert.ok(Object.values(state.roads).some(r=>{
  const edge=state.world.connections[r.connectionId]!;
  return r.ownerId===knight.ownerId&&[edge.fromNodeId,edge.toNodeId].includes(path[i-1]!)&&[edge.fromNodeId,edge.toNodeId].includes(path[i]!);
 }));
});

test('dismounted rider is beside the horse and lowered to the ground',()=>{
 const frame=cavalryPlacement(2,3,.1,false);
 assert.ok(frame.horse.x<2&&frame.rider.x>2);
 assert.ok(frame.rider.z<0);
 assert.ok(frame.rider.x-2<.2&&.1-frame.rider.z<.3);
 assert.equal(frame.horse.z,.1);
 const slope=cavalryPlacement(2,3,.1,false,(x)=>x*.1);
 assert.ok(Math.abs(slope.rider.z-(slope.rider.x*.1-.138*580/NATIVE_CAVALRY_REFERENCE_CM))<1e-9);
});
