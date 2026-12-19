import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGame,type GameEvent} from '@hexlands/engine';
import {constructionSite,createConstructionActivity,constructionPiecePlan} from './constructionActivity';

test('construction pieces follow distinct paving, timber and masonry layouts',()=>{
 const road=Array.from({length:8},(_,i)=>constructionPiecePlan('road',i));
 const bridge=Array.from({length:8},(_,i)=>constructionPiecePlan('bridge',i));
 const village=Array.from({length:8},(_,i)=>constructionPiecePlan('village',i));
 const improvement=Array.from({length:8},(_,i)=>constructionPiecePlan('improvement',i));
 assert.ok(road.every(p=>p.material==='stone'&&p.y<-.25));
 assert.ok(bridge.every(p=>p.material==='wood'&&p.size[1]>p.size[0]));
 assert.ok(village.some(p=>p.material==='wood')&&village[7]!.z>village[0]!.z);
 assert.ok(improvement.some(p=>p.material==='brick'));
});

test('construction resolves roads and structures without changing authoritative state',()=>{
 const state=createGame({seed:42});
 const edge=Object.values(state.world.connections).find(e=>e.buildable)!;
 const node=state.world.nodes[edge.fromNodeId]!;
 state.structures[node.id]={id:'test',nodeId:node.id,ownerId:state.players[0]!.id,level:2};
 const event=(type:GameEvent['type'],targetId:string):GameEvent=>({sequence:1,round:1,type,targetId});
 const before=structuredClone(state);
 const road=constructionSite(state,event('RoadConstructed',edge.id))!;
 assert.equal(road.kind,'road');assert.ok(Number.isFinite(road.z));
 assert.equal(constructionSite(state,event('BridgeConstructed',edge.id))?.kind,'bridge');
 assert.equal(constructionSite(state,event('SettlementUpgraded',node.id))?.kind,'city');
 assert.equal(constructionSite(state,event('CityImproved',node.id),{x:node.x,y:node.y})?.kind,'improvement');
 assert.equal(constructionSite(state,event('TurnEnded',node.id)),undefined);
 assert.deepEqual(state,before);
});

test('construction sites are bounded and retire after their duration',()=>{
 const scene=new THREE.Scene(),activity=createConstructionActivity(scene);
 const config={x:0,y:0,z:0,angle:0,scale:1,kind:'road' as const,duration:1.15};
 for(let i=0;i<8;i++)activity.enqueue({...config,x:i},0);
 assert.equal(scene.children.length,4);
 activity.update(.5);assert.ok(scene.children.every(g=>g.visible));
 activity.update(2);assert.ok(scene.children.every(g=>!g.visible));
 activity.dispose();assert.equal(scene.children.length,0);
});
