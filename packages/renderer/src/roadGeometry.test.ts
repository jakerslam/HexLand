import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {createRoadGeometry} from './roadGeometry';
import {roadRiverSpans} from './riverChannel';
import {createBridgePresentation} from './riverPresentation';
import {roadSurfaceHeight} from './terrain/terrainPlacement';
import {ROAD_ART} from './visualConfiguration';
import * as THREE from 'three';

test('river-crossing roads form an arched deck no wider than their road footprint',()=>{
 const game=createGame({seed:42}),world=game.world,connection=Object.values(world.connections)[0]!;
 const a=world.nodes[connection.fromNodeId]!,b=world.nodes[connection.toNodeId]!;
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy),nx=-dy/length,ny=dx/length,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
 world.geographicalRivers=[{width:.24,points:[{x:mx-nx*.6,y:my-ny*.6,height:0},{x:mx+nx*.6,y:my+ny*.6,height:-.1}]}];
 const road={id:'test-road',connectionId:connection.id,ownerId:game.players[game.activePlayerIndex]!.id};
 const spans=roadRiverSpans(world,a,b);
 assert.equal(spans.length,1);
 const [lo,hi]=spans[0]!,geometry=createRoadGeometry(world,{[road.id]:road},game.players);
 assert.ok(geometry);
 const positions=geometry.getAttribute('position'),half=ROAD_ART.width/2;
 let archPeak=-Infinity,outermost=0;
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i)-a.x,y=positions.getY(i)-a.y,t=(x*dx+y*dy)/(length*length),lateral=Math.abs(x*nx+y*ny);
  if(t>=lo&&t<=hi&&lateral<=half+.002)archPeak=Math.max(archPeak,positions.getZ(i));
  outermost=Math.max(outermost,lateral);
 }
 const abutment=Math.max(roadSurfaceHeight(world,connection.id,lo),roadSurfaceHeight(world,connection.id,hi))+ROAD_ART.surfaceLift;
 assert.ok(archPeak>abutment+.04,'the bridge rises above both abutments');
 assert.ok(outermost<=half+.027,'the bridge and shoulders stay close to the existing road footprint');
 geometry.dispose();
});

test('all authored seed 42851 bridge sites cross the rendered natural channel',()=>{
 const game=createGame({seed:42851,ruleset:'tradersBarbarians',tradersScenario:'rivers'});
 for(const connectionId of game.rivers!.bridgeSiteIds){
  const edge=game.world.connections[connectionId]!,a=game.world.nodes[edge.fromNodeId]!,b=game.world.nodes[edge.toNodeId]!;
  const spans=roadRiverSpans(game.world,a,b,'natural',game.rivers!.courses);
  assert.equal(spans.length,1,`${connectionId} has one visible wet crossing`);
  assert.ok(spans[0]![0]<.5&&spans[0]![1]>.5,'the channel crosses inside the legal bridge edge');
  const bridge=createBridgePresentation(game.world,connectionId,()=>0,'#398de8');
  assert.equal(bridge.group.children.length,9,'the gameplay bridge deck is built across the canonical edge');
  const bounds=new THREE.Box3().setFromObject(bridge.group),center=bounds.getCenter(new THREE.Vector3());
  assert.ok(Math.hypot(center.x-(a.x+b.x)/2,center.y-(a.y+b.y)/2)<.03,'deck stays centered over the wet crossing');
  bridge.geometries.forEach(geometry=>geometry.dispose());bridge.materials.forEach(material=>material.dispose());
 }
});

test('three-road junctions receive one shared paving hub',()=>{
 const game=createGame({seed:42}),world=game.world,ownerId=game.players[game.activePlayerIndex]!.id;
 const node=Object.values(world.nodes).filter(candidate=>Object.values(world.connections).filter(edge=>edge.fromNodeId===candidate.id||edge.toNodeId===candidate.id).length>=3).sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y))[0]!;
 const touching=Object.values(world.connections).filter(edge=>edge.fromNodeId===node.id||edge.toNodeId===node.id).slice(0,3).map(edge=>({id:`road:${edge.id}`,connectionId:edge.id,ownerId}));
 assert.equal(touching.length,3);
 const canonical=touching.sort((a,b)=>a.connectionId.localeCompare(b.connectionId))[0]!,network=Object.fromEntries(touching.map(road=>[road.id,road]));
 const plain=createRoadGeometry(world,{[canonical.id]:canonical},game.players),joined=createRoadGeometry(world,{[canonical.id]:canonical},game.players,undefined,{}, {},network,true,'cobblestone',false,true);
 assert.ok(plain&&joined);
 assert.ok(joined!.getAttribute('position').count<plain!.getAttribute('position').count,'the shared hub replaces the three overlapping stone runs near the node');
 plain!.dispose();joined!.dispose();
});
