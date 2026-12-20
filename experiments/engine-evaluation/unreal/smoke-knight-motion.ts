import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {createCitiesScenario,dispatch,commandRejectionReason} from '../../../packages/engine/src/index';
import {knightDestinations} from '../../../packages/engine/src/citiesMilitary';

const base=process.env.HEX_BRIDGE_URL??'http://127.0.0.1:47933';
async function post(path:string,body:unknown){
 const response=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 const data=await response.json() as any;
 if(!response.ok)throw Error(path+': '+JSON.stringify(data));
 return data;
}
async function main(){
let state=createCitiesScenario('Knight movement',123);
const knight=Object.values(state.citiesKnights!.knights)[0]!;
let session=await post('/session',{mode:'citiesKnights',scenario:'Knight movement',seed:123,radius:3,
 nativeAutoplay:process.env.HEX_SAVE_KNIGHT_FIXTURE==='1'});
const id=session.id;
let roads=0;
while(!knightDestinations(state,knight).length&&roads<4){
 const connected=new Set([knight.nodeId]);
 for(let pass=0;pass<8;pass++)for(const road of Object.values(state.roads)){
  if(road.ownerId!==knight.ownerId)continue;
  const edge=state.world.connections[road.connectionId]!;
  if(connected.has(edge.fromNodeId)||connected.has(edge.toNodeId)){connected.add(edge.fromNodeId);connected.add(edge.toNodeId);}
 }
 const command=Object.values(state.world.connections).filter(e=>connected.has(e.fromNodeId)||connected.has(e.toNodeId))
  .map(e=>({type:'buildRoad' as const,playerId:knight.ownerId,connectionId:e.id}))
  .find(c=>!commandRejectionReason(state,c));
 assert.ok(command);
 const result=dispatch(state,command);assert.ok(result.ok);state=result.state;
 session=await post('/command',{id,command});roads++;
}
const nodeId=knightDestinations(state,knight)[0];assert.ok(nodeId);
if(process.env.HEX_SAVE_KNIGHT_FIXTURE==='1')await post('/profile-save',{id});
const command={type:'moveKnight' as const,playerId:knight.ownerId,knightId:knight.id,nodeId};
assert.ok(session.choices.some((c:any)=>c.command.type==='moveKnight'&&c.command.nodeId===nodeId));
const moved=await post('/command',{id,command});
assert.equal(moved.motionPaths.length,2);
for(const path of moved.motionPaths){
 assert.ok(path.points.length>=2&&path.travelAnimation&&path.idleAnimation);
 assert.equal(path.duration,1.25);
 }
const report={seed:123,roads,motionPaths:moved.motionPaths.map((p:any)=>({id:p.id,points:p.points.length,
 travelAnimation:p.travelAnimation,idleAnimation:p.idleAnimation})),validated:true};
console.log(JSON.stringify(report));
if(process.env.HEX_MATCH_REPORT)writeFileSync(process.env.HEX_MATCH_REPORT,JSON.stringify(report,null,2)+'\n');
}
void main().catch(error=>{console.error(error);process.exitCode=1;});
