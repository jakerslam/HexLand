import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld,analyzeMaritimeGeography} from '@hexlands/world';
import {shipTransferPath,sampleShipTransfer} from '../src/nautical/shipRouteAnimation';

test('ship transfers follow connected maritime edges and settle at the exact destination',()=>{
 const world=generateWorld(42851,2,{terrainCounts:{forest:5,lake:14},productivityWeights:{5:1}});
 const types=analyzeMaritimeGeography(world).connectionTypes;
 const edges=Object.values(world.connections).filter(e=>types[e.id]==='sea'||types[e.id]==='coast');
 const first=edges[0]!,second=edges.find(e=>e.id!==first.id&&(e.fromNodeId===first.fromNodeId||e.toNodeId===first.fromNodeId||e.fromNodeId===first.toNodeId||e.toNodeId===first.toNodeId))!;
 assert.ok(second);
 const path=shipTransferPath(world,first.id,second.id)!;assert.ok(path);
 const midpoint=(id:string)=>{const edge=world.connections[id]!,a=world.nodes[edge.fromNodeId]!,b=world.nodes[edge.toNodeId]!;return [(a.x+b.x)/2,(a.y+b.y)/2];};
 for(const [t,id] of [[0,first.id],[1,second.id]] as const){const pose=sampleShipTransfer(path,t,.4,1.2),[x,y]=midpoint(id);assert.ok(Math.hypot(pose.position.x-x!,pose.position.y-y!)<1e-8);}
 assert.ok(Math.abs(sampleShipTransfer(path,0,.4,1.2).rotation-.4)<1e-8);
 for(let i=0;i<=100;i++){const pose=sampleShipTransfer(path,i/100,.4,1.2);assert.ok(Number.isFinite(pose.rotation));assert.ok(Math.abs(pose.position.z+.16)<1e-8);}
 assert.equal(shipTransferPath(world,'missing',second.id),null);
});
