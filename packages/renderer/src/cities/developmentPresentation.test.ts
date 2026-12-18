import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {developmentDisplays} from './developmentPresentation';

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
