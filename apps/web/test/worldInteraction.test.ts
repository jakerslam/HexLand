import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveWorldAction,type WorldActionDescriptor} from '../src/worldInteraction';

const road:WorldActionDescriptor<{type:string;id:string}>={
 id:'road',targetKind:'connection',confirmation:'immediate',
 commandForTarget:id=>({type:'buildRoad',id})
};
test('immediate world actions map only matching, nonempty targets',()=>{
 assert.deepEqual(resolveWorldAction(road,'connection','edge:1'),{type:'buildRoad',id:'edge:1'});
 assert.equal(resolveWorldAction(road,'node','node:1'),undefined);
 assert.equal(resolveWorldAction(road,'connection',''),undefined);
 assert.equal(resolveWorldAction(undefined,'connection','edge:1'),undefined);
});
test('confirmation-required actions cannot execute through the immediate path',()=>{
 assert.equal(resolveWorldAction({...road,confirmation:'required'},'connection','edge:1'),undefined);
});
