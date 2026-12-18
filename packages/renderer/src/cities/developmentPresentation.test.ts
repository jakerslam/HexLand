import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {developmentDisplays,developmentDisplaySite} from './developmentPresentation';

test('development displays follow player levels without creating city state',()=>{
 const state=createGame({seed:50123,ruleset:'citiesKnights',players:[{name:'A',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 const nodes=Object.values(state.world.nodes).filter(n=>n.type==='vertex'&&n.buildable).slice(0,3);
 for(const [i,node] of nodes.entries())state.structures[node.id]={id:'s:'+node.id,nodeId:node.id,ownerId:i<2?'p1':'p2',level:2};
 state.citiesKnights!.improvements.p1!.trade=2;
 state.citiesKnights!.improvements.p1!.science=4;
 state.citiesKnights!.improvements.p2!.politics=1;
 const before=structuredClone(state),displays=developmentDisplays(state);
 assert.equal(displays.length,3);
 assert.equal(displays.filter(d=>d.ownerId==='p1').length,2);
 assert.equal(new Set(displays.filter(d=>d.ownerId==='p1').map(d=>d.nodeId)).size,1);
 assert.deepEqual(displays.filter(d=>d.ownerId==='p1').map(d=>[d.track,d.level]),[['trade',2],['science',4]]);
 assert.deepEqual(state,before);
 const home=displays.find(d=>d.ownerId==='p1')!.nodeId;
 delete state.structures[home];
 assert.notEqual(developmentDisplays(state).find(d=>d.ownerId==='p1')!.nodeId,home);
 for(const [id,city] of Object.entries(state.structures))if(city.ownerId==='p1')delete state.structures[id];
 assert.equal(developmentDisplays(state).some(d=>d.ownerId==='p1'),false);
});

test('development construction sites follow the same distinct slots as their models',()=>{
 const state=createGame({seed:18,ruleset:'citiesKnights'});
 const node=Object.values(state.world.nodes).find(n=>n.type==='vertex'&&n.buildable)!;
 state.structures[node.id]={id:'city',nodeId:node.id,ownerId:'p1',level:2};
 state.citiesKnights!.improvements.p1={trade:1,politics:1,science:1};
 const sites=developmentDisplays(state).filter(d=>d.ownerId==='p1').map(d=>developmentDisplaySite(state,d)!);
 assert.equal(sites.length,3);
 for(const site of sites)assert.ok(Math.abs(Math.hypot(site.x-node.x,site.y-node.y)-.49)<1e-8);
 assert.equal(new Set(sites.map(s=>s.x.toFixed(5)+','+s.y.toFixed(5))).size,3);
});
